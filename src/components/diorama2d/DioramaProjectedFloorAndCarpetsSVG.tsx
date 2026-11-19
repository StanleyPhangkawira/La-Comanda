import React, { useMemo } from 'react';
import { Diorama2DThemeSpec } from './diorama2dThemes';
import {
  buildUnifiedFloorPaths,
  DioramaRoomSize,
  getRoomBounds,
  lerp,
  projectEllipsePathD,
  projectFloor,
  projectPolygonPathD,
  projectQuadPoints,
  projectRoundedRectPathD,
  projectSvgPathD,
} from './dioramaPerspective';

interface DioramaProjectedFloorAndCarpetsSVGProps {
  theme: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  waitingSlotY: readonly number[];
  isFloorUpgraded: boolean;
  isCarpetUpgraded: boolean;
  tallWall?: boolean;
  blackoutBg?: boolean;
}

function makeTransformedQuad(
  pts: Array<[number, number]>,
  cx: number,
  cy: number,
  rotDeg: number,
  roomSize: DioramaRoomSize
): string {
  const rad = (rotDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const worldPts: Array<[number, number]> = pts.map(([x, y]) => [
    cx + x * cos - y * sin,
    cy + x * sin + y * cos,
  ]);
  return projectQuadPoints(worldPts, roomSize);
}

function makeDiamondQuad(
  cx: number,
  cy: number,
  hw: number,
  hh: number,
  roomSize: DioramaRoomSize
): string {
  return projectQuadPoints(
    [
      [cx, cy - hh],
      [cx + hw, cy],
      [cx, cy + hh],
      [cx - hw, cy],
    ],
    roomSize
  );
}

export const DioramaProjectedFloorAndCarpetsSVG: React.FC<
  DioramaProjectedFloorAndCarpetsSVGProps
> = ({
  theme,
  roomSize,
  waitingSlotY,
  isFloorUpgraded,
  isCarpetUpgraded,
  tallWall = true,
  blackoutBg = false,
}) => {
  const { id, kind, worldTheme } = theme;
  const w = worldTheme.worldNumber;
  const bounds = getRoomBounds(roomSize);
  const floorPaths = useMemo(
    () => buildUnifiedFloorPaths(theme.roomShape, roomSize),
    [theme.roomShape, roomSize]
  );

  // Base checker tiles used for W1 Base & Experimental Base/Upgraded (1:1 with DINING_FLOOR_TILES)
  const basePerspectiveTiles = useMemo(() => {
    const cols = roomSize === 'EXPANDED' ? 26 : 22;
    const rows = roomSize === 'EXPANDED' ? 17 : 15;
    const quads: Array<{ points: string; alt: boolean }> = [];
    for (let r = 0; r < rows; r++) {
      const y0 = lerp(bounds.canonTopY, bounds.canonBotY, r / rows);
      const y1 = lerp(bounds.canonTopY, bounds.canonBotY, (r + 1) / rows);
      for (let c = 0; c < cols; c++) {
        const x0 = lerp(bounds.diningLeftX, bounds.diningRightX, c / cols);
        const x1 = lerp(bounds.diningLeftX, bounds.diningRightX, (c + 1) / cols);
        quads.push({
          points: projectQuadPoints(
            [
              [x0, y0],
              [x1, y0],
              [x1, y1],
              [x0, y1],
            ],
            roomSize
          ),
          alt: (r + c) % 2 === 1,
        });
      }
    }
    return quads;
  }, [bounds, roomSize]);

  // Kitchen checker floor tiles
  const kitchenTileQuads = useMemo(() => {
    const cols = 5;
    const rows = roomSize === 'EXPANDED' ? 17 : 15;
    const quads: Array<{ points: string; alt: boolean }> = [];
    for (let r = 0; r < rows; r++) {
      const y0 = lerp(bounds.canonTopY, bounds.canonBotY, r / rows);
      const y1 = lerp(bounds.canonTopY, bounds.canonBotY, (r + 1) / rows);
      for (let c = 0; c < cols; c++) {
        const x0 = lerp(bounds.kitchenLeftX, bounds.kitchenRightX, c / cols);
        const x1 = lerp(bounds.kitchenLeftX, bounds.kitchenRightX, (c + 1) / cols);
        quads.push({
          points: projectQuadPoints(
            [
              [x0, y0],
              [x1, y0],
              [x1, y1],
              [x0, y1],
            ],
            roomSize
          ),
          alt: (r + c) % 2 === 1,
        });
      }
    }
    return quads;
  }, [bounds, roomSize]);

  // Blackout inspection mode: entire floor, kitchen, carpets, shadows, beams become pure #000000
  if (blackoutBg) {
    return (
      <g pointerEvents="none">
        <path d={floorPaths.fullClipD} fill="#000000" />
      </g>
    );
  }

  // Tile coverage region (slightly generous inside dining clip)
  const xStart = Math.floor(bounds.diningLeftX / 40) * 40 - 80;
  const xEnd = bounds.diningRightX + 80;
  const yStartFloor = Math.floor(bounds.canonTopY / 40) * 40 - 40;
  const yEndFloor = bounds.canonBotY + 60;

  const rugCX = roomSize === 'EXPANDED' ? 660 : 670;
  const rugCY = roomSize === 'EXPANDED' ? 425 : 405;

  const renderDiningFloorPattern = () => {
    // EXPERIMENTAL THEMES (w === 0): Bespoke reference-inspired projected floors
    if (w === 0) {
      if (id === 'streetside') {
        const pw = 68;
        const ph = 38;
        const tones = ['#CE966E', '#C38860', '#D7A179', '#BC8159', '#CA9067'];
        const stones: React.ReactNode[] = [];
        let rowIdx = 0;
        for (let y = yStartFloor; y < yEndFloor; y += ph) {
          const offset = rowIdx % 2 === 1 ? pw * 0.48 : 0;
          let colIdx = 0;
          for (let x = xStart - pw; x < xEnd + pw; x += pw) {
            const hash = Math.abs((rowIdx * 17 + colIdx * 31) % tones.length);
            stones.push(
              <path
                key={`st-cob-${rowIdx}-${colIdx}`}
                d={projectRoundedRectPathD(x + offset + 3, y + 3, pw - 6, ph - 6, 9, roomSize)}
                fill={tones[hash]}
              />
            );
            colIdx++;
          }
          rowIdx++;
        }
        return (
          <g>
            <path d={floorPaths.diningClipD} fill="#9C6A4A" />
            {stones}
          </g>
        );
      }

      if (id === 'rooftop') {
        const plankH = 26;
        const plankW = 220;
        const woodTones = ['#C9905C', '#D29A67', '#BF8551', '#CE9561', '#C48A56'];
        const planks: React.ReactNode[] = [];
        let rIdx = 0;
        for (let y = yStartFloor; y < yEndFloor; y += plankH) {
          const stagger = (rIdx % 3) * 72;
          let cIdx = 0;
          for (let x = xStart - plankW; x < xEnd + plankW; x += plankW) {
            const tone = woodTones[(rIdx * 5 + cIdx * 3) % woodTones.length];
            planks.push(
              <polygon
                key={`rt-plk-${rIdx}-${cIdx}`}
                points={projectQuadPoints(
                  [
                    [x + stagger + 1.5, y + 1.2],
                    [x + stagger + plankW - 1.5, y + 1.2],
                    [x + stagger + plankW - 1.5, y + plankH - 1.2],
                    [x + stagger + 1.5, y + plankH - 1.2],
                  ],
                  roomSize
                )}
                fill={tone}
              />
            );
            cIdx++;
          }
          rIdx++;
        }
        return (
          <g>
            <path d={floorPaths.diningClipD} fill="#7B4B2A" />
            {planks}
          </g>
        );
      }

      if (id === 'underwater') {
        const portholeA = projectFloor(roomSize === 'EXPANDED' ? 445 : 418, roomSize === 'EXPANDED' ? 280 : 302, roomSize);
        const portholeB = projectFloor(roomSize === 'EXPANDED' ? 1055 : 990, roomSize === 'EXPANDED' ? 758 : 695, roomSize);
        const wave1 = `M ${bounds.diningLeftX} 290 Q 430 220 670 315 T 1180 285`;
        const wave2 = `M ${bounds.diningLeftX} 610 Q 450 540 720 640 T 1180 615`;
        return (
          <g>
            {basePerspectiveTiles.map((tile, tIdx) => (
              <polygon
                key={`dt-uw-${tIdx}`}
                points={tile.points}
                fill={tile.alt ? worldTheme.floorTileA : worldTheme.floorTileB}
                stroke="#155D75"
                strokeOpacity="0.28"
                strokeWidth="1.2"
              />
            ))}
            {/* Flowing aqua mosaic wave ribbons */}
            <path
              d={projectSvgPathD(wave1, roomSize)}
              fill="none"
              stroke="#7CE8F8"
              strokeOpacity="0.32"
              strokeWidth="22"
              strokeDasharray="10 6"
              strokeLinecap="round"
            />
            <path
              d={projectSvgPathD(wave2, roomSize)}
              fill="none"
              stroke="#5EEAD4"
              strokeOpacity="0.26"
              strokeWidth="18"
              strokeDasharray="9 6"
              strokeLinecap="round"
            />
            {/* Two recessed circular glass floor portholes revealing glowing coral & fish underneath */}
            {[
              { pt: portholeA, rx: 58, ry: 34, key: 'ph-a' },
              { pt: portholeB, rx: 74, ry: 44, key: 'ph-b' },
            ].map(({ pt, rx, ry, key }) => (
              <g key={key} transform={`translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) scale(${pt.scale.toFixed(3)})`}>
                <ellipse cx="0" cy="4" rx={rx + 10} ry={ry + 6} fill="#08324A" fillOpacity="0.48" />
                <ellipse cx="0" cy="0" rx={rx + 9} ry={ry + 6} fill="#3F6E82" stroke="#164257" strokeWidth="2.5" />
                <ellipse cx="0" cy="0" rx={rx} ry={ry} fill="#0E6B8A" />
                <ellipse cx="0" cy="2" rx={rx - 6} ry={ry - 4} fill="#1887A6" />
                {/* Mini submerged reef & fish inside porthole */}
                <path d={`M ${-rx * 0.52} ${ry * 0.4} C ${-rx * 0.6} 0 ${-rx * 0.35} ${-ry * 0.4} ${-rx * 0.2} ${-ry * 0.25} C ${-rx * 0.1} 0 ${-rx * 0.15} ${ry * 0.3} ${-rx * 0.2} ${ry * 0.45} Z`} fill="#FB7185" fillOpacity="0.88" />
                <path d={`M ${rx * 0.15} ${ry * 0.45} C ${rx * 0.22} 0 ${rx * 0.48} ${-ry * 0.3} ${rx * 0.56} ${-ry * 0.1} C ${rx * 0.6} ${ry * 0.15} ${rx * 0.38} ${ry * 0.35} ${rx * 0.3} ${ry * 0.48} Z`} fill="#2DD4BF" fillOpacity="0.88" />
                <ellipse cx={rx * 0.02} cy={-ry * 0.08} rx="9" ry="4.5" fill="#FDE047" />
                <polygon points={`${-9},${-ry * 0.08} ${-15},${-ry * 0.08 - 4} ${-15},${-ry * 0.08 + 4}`} fill="#FB923C" />
                <ellipse cx={-rx * 0.25} cy={-ry * 0.34} rx={rx * 0.38} ry={ry * 0.16} fill="#ECFEFF" fillOpacity="0.28" />
                {/* Rivets around steel porthole bezel */}
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                  const rad = (deg * Math.PI) / 180;
                  return (
                    <circle
                      key={deg}
                      cx={Math.cos(rad) * (rx + 4.5)}
                      cy={Math.sin(rad) * (ry + 3)}
                      r="2.4"
                      fill="#9BD4E5"
                    />
                  );
                })}
              </g>
            ))}
          </g>
        );
      }

      if (id === 'neon') {
        const circuits: Array<Array<[number, number]>> = [
          [[260, 292], [580, 292], [580, 355], [965, 355], [965, 292], [1120, 292]],
          [[260, 565], [520, 565], [520, 622], [875, 622], [875, 565], [1120, 565]],
          [[430, 145], [430, 292]],
          [[825, 145], [825, 355]],
          [[685, 355], [685, 622]],
          [[990, 565], [990, 748]],
          [[315, 565], [315, 748]],
        ];
        return (
          <g>
            {basePerspectiveTiles.map((tile, tIdx) => (
              <polygon
                key={`dt-neon-${tIdx}`}
                points={tile.points}
                fill={tile.alt ? '#1F2036' : '#17182B'}
                stroke="#2B2E4D"
                strokeOpacity="0.45"
                strokeWidth="1.1"
              />
            ))}
            {/* Glowing cyan circuit-board floor traces */}
            {circuits.map((pts, cIdx) => {
              const d = pts
                .map(([cx, cy], pIdx) => {
                  const p = projectFloor(cx, cy, roomSize);
                  return `${pIdx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
                })
                .join(' ');
              const startPt = projectFloor(pts[0][0], pts[0][1], roomSize);
              const endPt = projectFloor(pts[pts.length - 1][0], pts[pts.length - 1][1], roomSize);
              return (
                <g key={`nc-${cIdx}`} pointerEvents="none">
                  <path d={d} fill="none" stroke="#22D3EE" strokeOpacity="0.26" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
                  <path d={d} fill="none" stroke="#67E8F9" strokeOpacity="0.88" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx={startPt.x} cy={startPt.y} r="3.4" fill="#67E8F9" />
                  <circle cx={endPt.x} cy={endPt.y} r="3.4" fill="#EC4899" />
                </g>
              );
            })}
          </g>
        );
      }

      // Futuristic: Metallic spacecraft deck plates with hull seams & cyan conduit traces
      const plateCols = roomSize === 'EXPANDED' ? 11 : 9;
      const plateRows = roomSize === 'EXPANDED' ? 9 : 8;
      const plates: React.ReactNode[] = [];
      for (let r = 0; r < plateRows; r++) {
        const y0 = lerp(bounds.canonTopY, bounds.canonBotY, r / plateRows);
        const y1 = lerp(bounds.canonTopY, bounds.canonBotY, (r + 1) / plateRows);
        for (let c = 0; c < plateCols; c++) {
          const x0 = lerp(bounds.diningLeftX, bounds.diningRightX, c / plateCols);
          const x1 = lerp(bounds.diningLeftX, bounds.diningRightX, (c + 1) / plateCols);
          plates.push(
            <polygon
              key={`sf-pl-${r}-${c}`}
              points={projectQuadPoints([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], roomSize)}
              fill={(r + c) % 2 === 0 ? '#65788F' : '#5A6C82'}
              stroke="#3B4B5E"
              strokeWidth="1.6"
            />
          );
        }
      }
      return (
        <g>
          {plates}
          {/* Subtle cyan tech conduit lines along central aisles */}
          {[
            [[250, 305], [1120, 305]],
            [[250, 585], [1120, 585]],
            [[560, 120], [560, 760]],
            [[880, 120], [880, 760]],
          ].map(([[x0, y0], [x1, y1]], idx) => {
            const a = projectFloor(x0, y0, roomSize);
            const b = projectFloor(x1, y1, roomSize);
            return (
              <line
                key={`sf-ln-${idx}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="#38BDF8"
                strokeOpacity="0.28"
                strokeWidth="2.4"
                strokeDasharray="16 10"
              />
            );
          })}
        </g>
      );
    }

    // WORLD 1: Terracotta Morning Café
    if (w === 1) {
      if (!isFloorUpgraded) {
        return (
          <g>
            {basePerspectiveTiles.map((tile, tIdx) => (
              <polygon
                key={`dt-w1-${tIdx}`}
                points={tile.points}
                fill={tile.alt ? worldTheme.floorTileA : worldTheme.floorTileB}
              />
            ))}
          </g>
        );
      }
      // Exact 76x56 diamond pattern from DiningFloorArtSVG
      const pw = 76;
      const ph = 56;
      const cells: React.ReactNode[] = [];
      for (let y = yStartFloor; y < yEndFloor; y += ph) {
        for (let x = xStart; x < xEnd; x += pw) {
          cells.push(
            <g key={`w1d-${x}-${y}`}>
              <polygon
                points={projectQuadPoints(
                  [
                    [x + 38, y],
                    [x + 76, y + 28],
                    [x + 38, y + 56],
                    [x, y + 28],
                  ],
                  roomSize
                )}
                fill="#EE9A2E"
              />
              <polygon
                points={projectQuadPoints(
                  [
                    [x + 38, y + 6],
                    [x + 68, y + 28],
                    [x + 38, y + 50],
                    [x + 8, y + 28],
                  ],
                  roomSize
                )}
                fill="none"
                stroke="#FFF7D6"
                strokeOpacity="0.28"
                strokeWidth="1.3"
              />
            </g>
          );
        }
      }
      return (
        <g>
          <path d={floorPaths.diningClipD} fill="#FBC04E" />
          {cells}
        </g>
      );
    }

    // WORLD 2: Patio Andaluz Courtyard
    if (w === 2) {
      if (!isFloorUpgraded) {
        const pw = 112;
        const ph = 60;
        const bricks: React.ReactNode[] = [];
        for (let y = yStartFloor; y < yEndFloor; y += ph) {
          for (let x = xStart; x < xEnd; x += pw) {
            bricks.push(
              <g key={`w2b-${x}-${y}`}>
                <path d={projectRoundedRectPathD(x + 2, y + 2, 52, 26, 3, roomSize)} fill="#E59F71" fillOpacity="0.72" />
                <path d={projectRoundedRectPathD(x + 58, y + 2, 52, 26, 3, roomSize)} fill="#ECBC96" fillOpacity="0.88" />
                <path d={projectRoundedRectPathD(x - 26, y + 32, 52, 26, 3, roomSize)} fill="#ECBC96" fillOpacity="0.88" />
                <path d={projectRoundedRectPathD(x + 30, y + 32, 52, 26, 3, roomSize)} fill="#E59F71" fillOpacity="0.65" />
                <path d={projectRoundedRectPathD(x + 86, y + 32, 52, 26, 3, roomSize)} fill="#E59F71" fillOpacity="0.72" />
              </g>
            );
          }
        }
        return (
          <g>
            <path d={floorPaths.diningClipD} fill="#F3DCBE" />
            {bricks}
          </g>
        );
      }
      // Exact 84x68 Azulejo courtyard pattern
      const pw = 84;
      const ph = 68;
      const tiles: React.ReactNode[] = [];
      for (let y = yStartFloor; y < yEndFloor; y += ph) {
        for (let x = xStart; x < xEnd; x += pw) {
          const cx = x + 42;
          const cy = y + 34;
          const p = projectFloor(cx, cy, roomSize);
          tiles.push(
            <g key={`w2u-${x}-${y}`}>
              <polygon
                points={projectQuadPoints(
                  [
                    [x, y],
                    [x + pw, y],
                    [x + pw, y + ph],
                    [x, y + ph],
                  ],
                  roomSize
                )}
                fill="none"
                stroke="#93C5FD"
                strokeOpacity="0.42"
                strokeWidth="1.4"
              />
              <polygon
                points={projectQuadPoints(
                  [
                    [cx - 14, cy - 14],
                    [cx + 14, cy - 14],
                    [cx + 14, cy + 14],
                    [cx - 14, cy + 14],
                  ],
                  roomSize
                )}
                fill="#2563EB"
                fillOpacity="0.45"
              />
              <polygon
                points={makeDiamondQuad(cx, cy, 19.8, 19.8, roomSize)}
                fill="#1D4ED8"
                fillOpacity="0.42"
              />
              <circle cx={p.x} cy={p.y} r={5.4 * p.scale} fill="#FEF3C7" />
              <circle cx={p.x} cy={p.y} r={2.3 * p.scale} fill="#F59E0B" />
            </g>
          );
        }
      }
      return (
        <g>
          <path d={floorPaths.diningClipD} fill="#F6E6D0" />
          {tiles}
        </g>
      );
    }

    // WORLD 3: Madrid Clockwork Brasserie
    if (w === 3) {
      if (!isFloorUpgraded) {
        const pw = 160;
        const ph = 60;
        const planks: React.ReactNode[] = [];
        for (let y = yStartFloor; y < yEndFloor; y += ph) {
          for (let x = xStart; x < xEnd; x += pw) {
            planks.push(
              <g key={`w3b-${x}-${y}`}>
                <polygon points={projectQuadPoints([[x, y + 1], [x + 108, y + 1], [x + 108, y + 28], [x, y + 28]], roomSize)} fill="#C88644" />
                <polygon points={projectQuadPoints([[x + 110, y + 1], [x + 158, y + 1], [x + 158, y + 28], [x + 110, y + 28]], roomSize)} fill="#DDA464" />
                <polygon points={projectQuadPoints([[x, y + 31], [x + 58, y + 31], [x + 58, y + 58], [x, y + 58]], roomSize)} fill="#DDA464" />
                <polygon points={projectQuadPoints([[x + 60, y + 31], [x + 158, y + 31], [x + 158, y + 58], [x + 60, y + 58]], roomSize)} fill="#BF7C3C" />
              </g>
            );
          }
        }
        return (
          <g>
            <path d={floorPaths.diningClipD} fill="#854D27" />
            {planks}
          </g>
        );
      }
      // Exact 84x64 Chevron Herringbone Parquet
      const pw = 84;
      const ph = 64;
      const chevrons: React.ReactNode[] = [];
      for (let y = yStartFloor; y < yEndFloor; y += ph) {
        for (let x = xStart; x < xEnd; x += pw) {
          const stud = projectFloor(x + 42, y + 20, roomSize);
          const seamA = projectFloor(x + 42, y, roomSize);
          const seamB = projectFloor(x + 42, y + ph, roomSize);
          chevrons.push(
            <g key={`w3u-${x}-${y}`}>
              <polygon points={projectQuadPoints([[x, y], [x + 42, y + 20], [x + 42, y + 40], [x, y + 20]], roomSize)} fill="#C27D3A" />
              <polygon points={projectQuadPoints([[x + 42, y + 20], [x + 84, y], [x + 84, y + 20], [x + 42, y + 40]], roomSize)} fill="#E5AF72" />
              <polygon points={projectQuadPoints([[x, y + 32], [x + 42, y + 52], [x + 42, y + 72], [x, y + 52]], roomSize)} fill="#B97535" />
              <polygon points={projectQuadPoints([[x + 42, y + 52], [x + 84, y + 32], [x + 84, y + 52], [x + 42, y + 72]], roomSize)} fill="#DFAA6D" />
              <line x1={seamA.x} y1={seamA.y} x2={seamB.x} y2={seamB.y} stroke="#78350F" strokeOpacity="0.35" strokeWidth="1.4" />
              <circle cx={stud.x} cy={stud.y} r={1.8 * stud.scale} fill="#FCD34D" fillOpacity="0.65" />
            </g>
          );
        }
      }
      return (
        <g>
          <path d={floorPaths.diningClipD} fill="#D99A58" />
          {chevrons}
        </g>
      );
    }

    // WORLD 4: Barcelona Market Velvet
    if (w === 4) {
      if (!isFloorUpgraded) {
        // Exact 76x66 hexagonal honeycomb tiles
        const pw = 76;
        const ph = 66;
        const hexes: React.ReactNode[] = [];
        for (let y = yStartFloor; y < yEndFloor; y += ph) {
          for (let x = xStart; x < xEnd; x += pw) {
            hexes.push(
              <g key={`w4b-${x}-${y}`} stroke="#FFF9FB" strokeOpacity="0.65" strokeWidth="1.6">
                <polygon
                  points={projectQuadPoints(
                    [[x + 19, y + 2], [x + 36, y + 12], [x + 36, y + 30], [x + 19, y + 40], [x + 2, y + 30], [x + 2, y + 12]],
                    roomSize
                  )}
                  fill="#F2B8B5"
                />
                <polygon
                  points={projectQuadPoints(
                    [[x + 57, y + 2], [x + 74, y + 12], [x + 74, y + 30], [x + 57, y + 40], [x + 40, y + 30], [x + 40, y + 12]],
                    roomSize
                  )}
                  fill="#E89B9E"
                  fillOpacity="0.72"
                />
                <polygon
                  points={projectQuadPoints(
                    [[x + 38, y + 35], [x + 55, y + 45], [x + 55, y + 63], [x + 38, y + 73], [x + 21, y + 63], [x + 21, y + 45]],
                    roomSize
                  )}
                  fill="#F7CBC7"
                />
              </g>
            );
          }
        }
        return (
          <g>
            <path d={floorPaths.diningClipD} fill="#FCE4D8" />
            {hexes}
          </g>
        );
      }
      // Exact 72x54 Art Deco Scallop Fans
      const pw = 72;
      const ph = 54;
      const fans: React.ReactNode[] = [];
      for (let y = yStartFloor; y < yEndFloor; y += ph) {
        for (let x = xStart; x < xEnd; x += pw) {
          const dot = projectFloor(x + 36, y + 40, roomSize);
          fans.push(
            <g key={`w4u-${x}-${y}`}>
              <path
                d={projectSvgPathD(`M ${x - 36} ${y + 27} A 36 27 0 0 1 ${x + 36} ${y + 27} Z`, roomSize)}
                fill="#F7CBC7"
                stroke="#FFF9FB"
                strokeWidth="1.8"
              />
              <path
                d={projectSvgPathD(`M ${x + 36} ${y + 27} A 36 27 0 0 1 ${x + 108} ${y + 27} Z`, roomSize)}
                fill="#F7CBC7"
                stroke="#FFF9FB"
                strokeWidth="1.8"
              />
              <path
                d={projectSvgPathD(`M ${x} ${y + 54} A 36 27 0 0 1 ${x + 72} ${y + 54} Z`, roomSize)}
                fill="#F2B8B5"
                stroke="#FFF9FB"
                strokeWidth="1.8"
              />
              <path
                d={projectSvgPathD(`M ${x + 10} ${y + 54} A 26 19 0 0 1 ${x + 62} ${y + 54} Z`, roomSize)}
                fill="#E89B9E"
                fillOpacity="0.55"
              />
              <circle cx={dot.x} cy={dot.y} r={2.5 * dot.scale} fill="#FDE047" fillOpacity="0.72" />
            </g>
          );
        }
      }
      return (
        <g>
          <path d={floorPaths.diningClipD} fill="#FCE4D8" />
          {fans}
        </g>
      );
    }

    // WORLD 5: Coastal Cantina Express
    if (w === 5) {
      if (!isFloorUpgraded) {
        const pw = 120;
        const ph = 140;
        const planks: React.ReactNode[] = [];
        for (let y = yStartFloor; y < yEndFloor; y += ph) {
          for (let x = xStart; x < xEnd; x += pw) {
            const n1 = projectFloor(x + 8, y + 14, roomSize);
            const n2 = projectFloor(x + 32, y + 14, roomSize);
            planks.push(
              <g key={`w5b-${x}-${y}`}>
                <polygon points={projectQuadPoints([[x + 1, y], [x + 39, y], [x + 39, y + 92], [x + 1, y + 92]], roomSize)} fill="#EAD6B4" />
                <polygon points={projectQuadPoints([[x + 41, y], [x + 79, y], [x + 79, y + 58], [x + 41, y + 58]], roomSize)} fill="#D9BF96" />
                <polygon points={projectQuadPoints([[x + 81, y], [x + 119, y], [x + 119, y + 118], [x + 81, y + 118]], roomSize)} fill="#F0DFC2" />
                <polygon points={projectQuadPoints([[x + 1, y + 94], [x + 39, y + 94], [x + 39, y + 140], [x + 1, y + 140]], roomSize)} fill="#DEC49A" />
                <polygon points={projectQuadPoints([[x + 41, y + 60], [x + 79, y + 60], [x + 79, y + 140], [x + 41, y + 140]], roomSize)} fill="#EAD6B4" />
                <circle cx={n1.x} cy={n1.y} r={1.5 * n1.scale} fill="#7C5E3C" fillOpacity="0.45" />
                <circle cx={n2.x} cy={n2.y} r={1.5 * n2.scale} fill="#7C5E3C" fillOpacity="0.45" />
              </g>
            );
          }
        }
        return (
          <g>
            <path d={floorPaths.diningClipD} fill="#9A7D56" fillOpacity="0.65" />
            {planks}
          </g>
        );
      }
      // Exact -14deg Diagonal Coastal Deck Planks
      const pw = 120;
      const ph = 52;
      const diag: React.ReactNode[] = [];
      for (let y = yStartFloor - 220; y < yEndFloor + 260; y += ph) {
        for (let x = xStart - 220; x < xEnd + 220; x += pw) {
          diag.push(
            <g key={`w5u-${x}-${y}`}>
              <polygon
                points={makeTransformedQuad(
                  [[0, 2], [120, 2], [120, 24], [0, 24]],
                  x,
                  y,
                  -14,
                  roomSize
                )}
                fill="#F3E4CA"
                stroke="#9A7D56"
                strokeOpacity="0.48"
                strokeWidth="1.2"
              />
              <polygon
                points={makeTransformedQuad(
                  [[0, 28], [120, 28], [120, 50], [0, 50]],
                  x,
                  y,
                  -14,
                  roomSize
                )}
                fill="#D8BE95"
                stroke="#9A7D56"
                strokeOpacity="0.48"
                strokeWidth="1.2"
              />
            </g>
          );
        }
      }
      return (
        <g>
          <path d={floorPaths.diningClipD} fill="#E5CFAA" />
          {diag}
        </g>
      );
    }

    // WORLD 6: Downtown Studio & Tapas
    if (w === 6) {
      if (!isFloorUpgraded) {
        const pw = 144;
        const ph = 96;
        const lines: React.ReactNode[] = [];
        for (let y = yStartFloor; y < yEndFloor; y += ph) {
          for (let x = xStart; x < xEnd; x += pw) {
            lines.push(
              <polygon
                key={`w6b-${x}-${y}`}
                points={projectQuadPoints([[x, y], [x + pw, y], [x + pw, y + ph], [x, y + ph]], roomSize)}
                fill="none"
                stroke="#A69382"
                strokeOpacity="0.35"
                strokeWidth="1.4"
              />
            );
          }
        }
        return (
          <g>
            <path d={floorPaths.diningClipD} fill="#D5C4B4" />
            {lines}
          </g>
        );
      }
      // Exact 152x100 concrete slabs + brass architectural divider inlays + mineral flecks
      const pw = 152;
      const ph = 100;
      const slabs: React.ReactNode[] = [];
      for (let y = yStartFloor; y < yEndFloor; y += ph) {
        for (let x = xStart; x < xEnd; x += pw) {
          const f1 = projectFloor(x + 24, y + 20, roomSize);
          const f2 = projectFloor(x + 114, y + 28, roomSize);
          const f3 = projectFloor(x + 78, y + 76, roomSize);
          slabs.push(
            <g key={`w6u-${x}-${y}`}>
              <path d={projectRoundedRectPathD(x + 2, y + 2, 72, 46, 2, roomSize)} fill="#E4D5C5" />
              <path d={projectRoundedRectPathD(x + 78, y + 2, 72, 46, 2, roomSize)} fill="#D4C0AE" />
              <path d={projectRoundedRectPathD(x - 34, y + 52, 72, 46, 2, roomSize)} fill="#D4C0AE" />
              <path d={projectRoundedRectPathD(x + 42, y + 52, 72, 46, 2, roomSize)} fill="#E7D8C9" />
              <path d={projectRoundedRectPathD(x + 118, y + 52, 72, 46, 2, roomSize)} fill="#DBC8B6" />
              <polygon
                points={projectQuadPoints([[x, y + 49], [x + pw, y + 49], [x + pw, y + 51], [x, y + 51]], roomSize)}
                fill="#D97706"
                fillOpacity="0.45"
              />
              <circle cx={f1.x} cy={f1.y} r={1.8 * f1.scale} fill="#0F766E" fillOpacity="0.35" />
              <circle cx={f2.x} cy={f2.y} r={2.0 * f2.scale} fill="#3F3F46" fillOpacity="0.28" />
              <circle cx={f3.x} cy={f3.y} r={1.8 * f3.scale} fill="#0F766E" fillOpacity="0.32" />
            </g>
          );
        }
      }
      return (
        <g>
          <path d={floorPaths.diningClipD} fill="#CEB9A6" />
          {slabs}
        </g>
      );
    }

    // WORLD 7: Botanical Invernadero
    if (w === 7) {
      if (!isFloorUpgraded) {
        const pw = 108;
        const ph = 84;
        const stones: React.ReactNode[] = [];
        for (let y = yStartFloor; y < yEndFloor; y += ph) {
          for (let x = xStart; x < xEnd; x += pw) {
            stones.push(
              <g key={`w7b-${x}-${y}`}>
                <path d={projectRoundedRectPathD(x + 2, y + 2, 50, 38, 3, roomSize)} fill="#E7ECD6" />
                <path d={projectRoundedRectPathD(x + 56, y + 2, 50, 38, 3, roomSize)} fill="#DDE4CA" />
                <path d={projectRoundedRectPathD(x - 25, y + 44, 50, 38, 3, roomSize)} fill="#DDE4CA" />
                <path d={projectRoundedRectPathD(x + 29, y + 44, 50, 38, 3, roomSize)} fill="#E7ECD6" />
                <path d={projectRoundedRectPathD(x + 83, y + 44, 50, 38, 3, roomSize)} fill="#DDE4CA" />
              </g>
            );
          }
        }
        return (
          <g>
            <path d={floorPaths.diningClipD} fill="#B5C39A" />
            {stones}
          </g>
        );
      }
      // Exact 136x104 Irregular Flagstones + Moss Tufts & Pebbles
      const pw = 136;
      const ph = 104;
      const flags: React.ReactNode[] = [];
      for (let y = yStartFloor; y < yEndFloor; y += ph) {
        for (let x = xStart; x < xEnd; x += pw) {
          flags.push(
            <g key={`w7u-${x}-${y}`}>
              <polygon points={projectQuadPoints([[x + 5, y + 9], [x + 60, y + 5], [x + 66, y + 47], [x + 8, y + 52]], roomSize)} fill="#F4F5E5" />
              <polygon points={projectQuadPoints([[x + 71, y + 6], [x + 131, y + 12], [x + 126, y + 56], [x + 72, y + 47]], roomSize)} fill="#DDE4CA" />
              <polygon points={projectQuadPoints([[x + 10, y + 58], [x + 80, y + 54], [x + 84, y + 97], [x + 6, y + 94]], roomSize)} fill="#E4E9D4" />
              <polygon points={projectQuadPoints([[x + 90, y + 61], [x + 132, y + 64], [x + 129, y + 99], [x + 91, y + 96]], roomSize)} fill="#F4F5E5" />
              <path d={projectEllipsePathD(x + 68, y + 51, 5.2, 3, roomSize, 12)} fill="#4D7C0F" fillOpacity="0.62" />
              <path d={projectEllipsePathD(x + 86, y + 59, 4.2, 2.4, roomSize, 12)} fill="#65A30D" fillOpacity="0.52" />
            </g>
          );
        }
      }
      return (
        <g>
          <path d={floorPaths.diningClipD} fill="#8FA46D" />
          {flags}
        </g>
      );
    }

    // WORLD 9: Amber Night-Market Plaza
    if (w === 9) {
      if (!isFloorUpgraded) {
        const pw = 84;
        const ph = 64;
        const cobbles: React.ReactNode[] = [];
        for (let y = yStartFloor; y < yEndFloor; y += ph) {
          for (let x = xStart; x < xEnd; x += pw) {
            cobbles.push(
              <g key={`w9b-${x}-${y}`}>
                <path d={projectRoundedRectPathD(x + 2, y + 2, 38, 28, 6, roomSize)} fill="#F2D8B3" />
                <path d={projectRoundedRectPathD(x + 44, y + 2, 38, 28, 6, roomSize)} fill="#C79B63" />
                <path d={projectRoundedRectPathD(x + 20, y + 34, 42, 28, 6, roomSize)} fill="#F2D8B3" />
                <path d={projectRoundedRectPathD(x - 18, y + 34, 34, 28, 6, roomSize)} fill="#C79B63" />
                <path d={projectRoundedRectPathD(x + 66, y + 34, 34, 28, 6, roomSize)} fill="#C79B63" />
              </g>
            );
          }
        }
        return (
          <g>
            <path d={floorPaths.diningClipD} fill="#B5844E" />
            {cobbles}
          </g>
        );
      }
      const pw = 84;
      const ph = 64;
      const lanterns: React.ReactNode[] = [];
      for (let y = yStartFloor; y < yEndFloor; y += ph) {
        for (let x = xStart; x < xEnd; x += pw) {
          const p = projectFloor(x + 42, y + 32, roomSize);
          lanterns.push(
            <g key={`w9u-${x}-${y}`}>
              <polygon
                points={projectQuadPoints([[x + 42, y + 2], [x + 82, y + 32], [x + 42, y + 62], [x + 2, y + 32]], roomSize)}
                fill="#F2D8B3"
              />
              <circle cx={p.x} cy={p.y} r={6.5 * p.scale} fill="#EA580C" fillOpacity="0.24" />
            </g>
          );
        }
      }
      return (
        <g>
          <path d={floorPaths.diningClipD} fill="#A6743D" />
          {lanterns}
        </g>
      );
    }

    // WORLD 10: Sierra Timber Chalet
    if (w === 10) {
      if (!isFloorUpgraded) {
        const pw = 120;
        const ph = 48;
        const timber: React.ReactNode[] = [];
        for (let y = yStartFloor; y < yEndFloor; y += ph) {
          for (let x = xStart; x < xEnd; x += pw) {
            timber.push(
              <g key={`w10b-${x}-${y}`}>
                <path d={projectRoundedRectPathD(x + 1, y + 1, 118, 22, 2, roomSize)} fill="#DFB992" />
                <path d={projectRoundedRectPathD(x + 1, y + 25, 58, 22, 2, roomSize)} fill="#C89D72" />
                <path d={projectRoundedRectPathD(x + 61, y + 25, 58, 22, 2, roomSize)} fill="#DFB992" />
              </g>
            );
          }
        }
        return (
          <g>
            <path d={floorPaths.diningClipD} fill="#9A6C42" />
            {timber}
          </g>
        );
      }
      const pw = 80;
      const ph = 80;
      const parquet: React.ReactNode[] = [];
      for (let y = yStartFloor; y < yEndFloor; y += ph) {
        for (let x = xStart; x < xEnd; x += pw) {
          const l1a = projectFloor(x + 4, y + 20, roomSize);
          const l1b = projectFloor(x + 36, y + 20, roomSize);
          const l2a = projectFloor(x + 44, y + 60, roomSize);
          const l2b = projectFloor(x + 76, y + 60, roomSize);
          parquet.push(
            <g key={`w10u-${x}-${y}`}>
              <polygon points={projectQuadPoints([[x + 2, y + 2], [x + 38, y + 2], [x + 38, y + 38], [x + 2, y + 38]], roomSize)} fill="#DFB992" />
              <polygon points={projectQuadPoints([[x + 42, y + 42], [x + 78, y + 42], [x + 78, y + 78], [x + 42, y + 78]], roomSize)} fill="#DFB992" />
              <line x1={l1a.x} y1={l1a.y} x2={l1b.x} y2={l1b.y} stroke="#785535" strokeOpacity="0.22" strokeWidth="1.3" />
              <line x1={l2a.x} y1={l2a.y} x2={l2b.x} y2={l2b.y} stroke="#785535" strokeOpacity="0.22" strokeWidth="1.3" />
            </g>
          );
        }
      }
      return (
        <g>
          <path d={floorPaths.diningClipD} fill="#B08256" />
          {parquet}
        </g>
      );
    }

    // WORLD 11: San Sebastián Harbor Terrace
    if (w === 11) {
      if (!isFloorUpgraded) {
        const pw = 76;
        const ph = 76;
        const terraz: React.ReactNode[] = [];
        for (let y = yStartFloor; y < yEndFloor; y += ph) {
          for (let x = xStart; x < xEnd; x += pw) {
            terraz.push(
              <g key={`w11b-${x}-${y}`}>
                <path d={projectRoundedRectPathD(x + 2, y + 2, 72, 72, 6, roomSize)} fill="#F1F6FA" />
                <polygon
                  points={projectQuadPoints([[x + 38, y + 14], [x + 62, y + 38], [x + 38, y + 62], [x + 14, y + 38]], roomSize)}
                  fill="#D9E4EC"
                />
              </g>
            );
          }
        }
        return (
          <g>
            <path d={floorPaths.diningClipD} fill="#BCCCD8" />
            {terraz}
          </g>
        );
      }
      const pw = 88;
      const ph = 88;
      const compass: React.ReactNode[] = [];
      for (let y = yStartFloor; y < yEndFloor; y += ph) {
        for (let x = xStart; x < xEnd; x += pw) {
          const p = projectFloor(x + 44, y + 44, roomSize);
          compass.push(
            <g key={`w11u-${x}-${y}`}>
              <polygon
                points={projectQuadPoints([[x + 44, y + 4], [x + 84, y + 44], [x + 44, y + 84], [x + 4, y + 44]], roomSize)}
                fill="#F1F6FA"
                stroke="#93C5FD"
                strokeWidth="1.2"
              />
              <circle cx={p.x} cy={p.y} r={4.2 * p.scale} fill="#3B82F6" fillOpacity="0.25" />
            </g>
          );
        }
      }
      return (
        <g>
          <path d={floorPaths.diningClipD} fill="#D9E4EC" />
          {compass}
        </g>
      );
    }

    // WORLD 8 & WORLD 12: Exact 88x68 Marble Diamonds + 4-pt Star Inlays
    const isW12 = w === 12;
    const pw = 88;
    const ph = 68;
    const bgFill = isW12 ? '#FFF8EB' : '#F7EBD5';
    const diamondFill = isW12 ? '#DAC6A4' : isFloorUpgraded ? '#D4B88C' : '#DBC39B';
    const starColor = isW12 ? '#A21CAF' : '#F59E0B';
    const marble: React.ReactNode[] = [];
    for (let y = yStartFloor; y < yEndFloor; y += ph) {
      for (let x = xStart; x < xEnd; x += pw) {
        const p = projectFloor(x + 44, y + 34, roomSize);
        marble.push(
          <g key={`w812-${x}-${y}`}>
            <polygon
              points={projectQuadPoints(
                isFloorUpgraded
                  ? [[x + 44, y + 2], [x + 86, y + 34], [x + 44, y + 66], [x + 2, y + 34]]
                  : [[x + 44, y], [x + 88, y + 34], [x + 44, y + 68], [x, y + 34]],
                roomSize
              )}
              fill={diamondFill}
              stroke={isFloorUpgraded ? '#FACC15' : 'none'}
              strokeOpacity={isW12 ? 0.55 : 0.48}
              strokeWidth="1.4"
            />
            {isFloorUpgraded ? (
              <g>
                <polygon
                  points={projectQuadPoints(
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
                  )}
                  fill={starColor}
                  fillOpacity={isW12 ? 0.35 : 0.52}
                />
                {!isW12 && <circle cx={p.x} cy={p.y} r={2.2 * p.scale} fill="#FEF08A" />}
              </g>
            ) : isW12 ? (
              <circle cx={p.x} cy={p.y} r={3.6 * p.scale} fill="#C026D3" fillOpacity="0.18" />
            ) : null}
          </g>
        );
      }
    }
    return (
      <g>
        <path d={floorPaths.diningClipD} fill={bgFill} />
        {marble}
      </g>
    );
  };

  // Exact 1:1 Projected Center Rugs matching DiningFloorArtSVG.tsx
  const renderCenterRug = () => {
    if (!isFloorUpgraded) return null;

    // Experimental (w === 0): Tailored center accents (no cluttered indoor rug on outdoor/ocean floors)
    if (w === 0) {
      if (id === 'streetside') {
        return (
          <g pointerEvents="none">
            <path d={projectEllipsePathD(rugCX, rugCY, 150, 96, roomSize)} fill="none" stroke="#E8D2B5" strokeOpacity="0.42" strokeWidth="3.5" strokeDasharray="12 8" />
            <path d={projectEllipsePathD(rugCX, rugCY, 118, 74, roomSize)} fill="#B67C56" fillOpacity="0.28" />
          </g>
        );
      }
      if (id === 'underwater' || id === 'neon') {
        return null;
      }
      if (id === 'rooftop') {
        // Warm woven deck mat in front of bottom stations (inspired by rooftop reference)
        return (
          <g pointerEvents="none">
            <path
              d={projectRoundedRectPathD(rugCX - 140, rugCY + 290, 280, 68, 8, roomSize)}
              fill="#9E4A36"
              fillOpacity="0.92"
              stroke="#EAB308"
              strokeOpacity="0.65"
              strokeWidth="2.4"
            />
            <path
              d={projectRoundedRectPathD(rugCX - 126, rugCY + 300, 252, 48, 5, roomSize)}
              fill="none"
              stroke="#FDE68A"
              strokeOpacity="0.42"
              strokeWidth="1.6"
              strokeDasharray="6 4"
            />
          </g>
        );
      }
      // Futuristic: Subtle orbital star-chart medallion
      return (
        <g pointerEvents="none">
          <path d={projectEllipsePathD(rugCX, rugCY, 165, 108, roomSize)} fill="#25216E" fillOpacity="0.34" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="2.2" />
          <path d={projectEllipsePathD(rugCX, rugCY, 112, 72, roomSize)} fill="none" stroke="#7DD3FC" strokeOpacity="0.38" strokeWidth="1.6" strokeDasharray="8 6" />
        </g>
      );
    }

    // W1: Braided Jute & Terracotta Medallion Rug
    if (w === 1) {
      return (
        <g pointerEvents="none">
          <path d={projectEllipsePathD(rugCX + 6, rugCY + 10, 290, 194, roomSize)} fill="#3B1506" fillOpacity="0.18" />
          <path d={projectEllipsePathD(rugCX, rugCY, 288, 192, roomSize)} fill="#E8D8C0" />
          <path
            d={projectEllipsePathD(rugCX, rugCY, 276, 182, roomSize)}
            fill="none"
            stroke="#B86214"
            strokeOpacity="0.45"
            strokeWidth="3.6"
            strokeDasharray="10 6"
          />
          <path d={projectEllipsePathD(rugCX, rugCY, 254, 166, roomSize)} fill="#8C4853" />
          <path
            d={projectEllipsePathD(rugCX, rugCY, 236, 152, roomSize)}
            fill="none"
            stroke="#FDE68A"
            strokeOpacity="0.45"
            strokeWidth="2.4"
          />
          <path d={projectEllipsePathD(rugCX, rugCY, 92, 60, roomSize)} fill="#7A3E48" />
          <path
            d={projectEllipsePathD(rugCX, rugCY, 82, 52, roomSize)}
            fill="none"
            stroke="#FDE68A"
            strokeOpacity="0.5"
            strokeWidth="2"
            strokeDasharray="6 5"
          />
          <path d={projectEllipsePathD(rugCX, rugCY, 18, 14, roomSize)} fill="#F7BA55" fillOpacity="0.4" />
        </g>
      );
    }

    // W2: Courtyard Recessed Mosaic Center Carpet
    if (w === 2) {
      return (
        <g pointerEvents="none">
          <path d={projectRoundedRectPathD(rugCX - 295, rugCY - 195, 590, 390, 32, roomSize)} fill="#1E3A8A" fillOpacity="0.2" />
          <path d={projectRoundedRectPathD(rugCX - 290, rugCY - 190, 580, 380, 28, roomSize)} fill="#2563EB" />
          <path
            d={projectRoundedRectPathD(rugCX - 274, rugCY - 174, 548, 348, 20, roomSize)}
            fill="#E59F71"
            stroke="#FEF3C7"
            strokeWidth="3.5"
          />
          <path
            d={projectRoundedRectPathD(rugCX - 256, rugCY - 156, 512, 312, 14, roomSize)}
            fill="#F6E6D0"
            fillOpacity="0.72"
          />
          <polygon
            points={projectQuadPoints(
              [[rugCX - 26, rugCY - 26], [rugCX + 26, rugCY - 26], [rugCX + 26, rugCY + 26], [rugCX - 26, rugCY + 26]],
              roomSize
            )}
            fill="#2563EB"
            fillOpacity="0.32"
          />
          <polygon
            points={makeDiamondQuad(rugCX, rugCY, 36.7, 36.7, roomSize)}
            fill="#2563EB"
            fillOpacity="0.32"
          />
        </g>
      );
    }

    // W3: Parisian Octagonal-Corner Crimson & Gold Carpet
    if (w === 3) {
      const oct = (x: number, y: number, c: number): Array<[number, number]> => [
        [rugCX - x + c, rugCY - y],
        [rugCX + x - c, rugCY - y],
        [rugCX + x, rugCY - y + c],
        [rugCX + x, rugCY + y - c],
        [rugCX + x - c, rugCY + y],
        [rugCX - x + c, rugCY + y],
        [rugCX - x, rugCY + y - c],
        [rugCX - x, rugCY - y + c],
      ];
      return (
        <g pointerEvents="none">
          <path
            d={projectPolygonPathD(oct(305, 185, 35).map(([px, py]) => [px + 5, py + 7]), roomSize)}
            fill="#3B1506"
            fillOpacity="0.24"
          />
          <path d={projectPolygonPathD(oct(305, 185, 35), roomSize)} fill="#6B1D2B" />
          <path
            d={projectPolygonPathD(oct(291, 173, 33), roomSize)}
            fill="#991B1B"
            stroke="#FCD34D"
            strokeOpacity="0.6"
            strokeWidth="2.4"
          />
          <path
            d={projectPolygonPathD(oct(273, 157, 31), roomSize)}
            fill="none"
            stroke="#FCD34D"
            strokeOpacity="0.35"
            strokeWidth="1.4"
            strokeDasharray="8 6"
          />
          <path
            d={projectEllipsePathD(rugCX, rugCY, 46, 36, roomSize)}
            fill="#7F1D1D"
            stroke="#FCD34D"
            strokeOpacity="0.45"
            strokeWidth="2"
          />
        </g>
      );
    }

    // W4: Plush Circular Scalloped Orchid-Gold Velvet Rug
    if (w === 4) {
      return (
        <g pointerEvents="none">
          <path d={projectEllipsePathD(rugCX + 6, rugCY + 9, 276, 188, roomSize)} fill="#500724" fillOpacity="0.2" />
          <path d={projectEllipsePathD(rugCX, rugCY, 274, 186, roomSize)} fill="#B45309" />
          <path d={projectEllipsePathD(rugCX, rugCY, 260, 174, roomSize)} fill="#D97706" />
          <path
            d={projectEllipsePathD(rugCX, rugCY, 244, 162, roomSize)}
            fill="none"
            stroke="#FEF9C3"
            strokeOpacity="0.55"
            strokeWidth="3.6"
            strokeDasharray="6 8"
          />
          <path d={projectEllipsePathD(rugCX, rugCY, 188, 122, roomSize)} fill="#9D174D" fillOpacity="0.88" />
          <path
            d={projectEllipsePathD(rugCX, rugCY, 172, 110, roomSize)}
            fill="none"
            stroke="#FDE68A"
            strokeOpacity="0.48"
            strokeWidth="2"
          />
        </g>
      );
    }

    // W5: Grand Woven Coastal Striped Dhurrie Rug
    if (w === 5) {
      return (
        <g pointerEvents="none">
          <path d={projectRoundedRectPathD(rugCX - 276, rugCY - 176, 560, 360, 22, roomSize)} fill="#0F1E2E" fillOpacity="0.18" />
          <path d={projectRoundedRectPathD(rugCX - 280, rugCY - 180, 560, 360, 22, roomSize)} fill="#FFFBEB" />
          <path d={projectRoundedRectPathD(rugCX - 266, rugCY - 166, 532, 332, 16, roomSize)} fill="#0E7490" />
          {[-120, -60, 0, 60, 120].map((sy, idx) => (
            <polygon
              key={idx}
              points={projectQuadPoints(
                [
                  [rugCX - 266, rugCY + sy - 14],
                  [rugCX + 266, rugCY + sy - 14],
                  [rugCX + 266, rugCY + sy + 14],
                  [rugCX - 266, rugCY + sy + 14],
                ],
                roomSize
              )}
              fill={idx % 2 === 0 ? '#E11D48' : '#F3E4CA'}
              fillOpacity={idx % 2 === 0 ? 0.72 : 0.45}
            />
          ))}
          <path d={projectEllipsePathD(rugCX, rugCY, 44, 38, roomSize)} fill="#FFFBEB" fillOpacity="0.88" />
          <polygon
            points={projectQuadPoints(
              [
                [rugCX, rugCY - 30],
                [rugCX + 8, rugCY - 8],
                [rugCX + 30, rugCY],
                [rugCX + 8, rugCY + 8],
                [rugCX, rugCY + 30],
                [rugCX - 8, rugCY + 8],
                [rugCX - 30, rugCY],
                [rugCX - 8, rugCY - 8],
              ],
              roomSize
            )}
            fill="#0E7490"
          />
        </g>
      );
    }

    // W6: Exact Organic Mid-Century Modernist Kidney Studio Carpet
    if (w === 6) {
      const kidneyPath =
        'M -255 -95 C -275 -175 -135 -195 0 -175 C 145 -155 290 -180 285 -65 C 280 50 265 180 120 185 C -25 190 -90 140 -195 160 C -285 178 -235 -15 -255 -95 Z';
      return (
        <g pointerEvents="none">
          <path
            d={projectSvgPathD(kidneyPath, roomSize, { tx: rugCX + 6, ty: rugCY + 8 })}
            fill="#19161D"
            fillOpacity="0.2"
          />
          <path d={projectSvgPathD(kidneyPath, roomSize, { tx: rugCX, ty: rugCY })} fill="#0F766E" />
          <path d={projectEllipsePathD(rugCX - 85, rugCY - 40, 115, 74, roomSize)} fill="#14B8A6" fillOpacity="0.6" />
          <path d={projectEllipsePathD(rugCX + 120, rugCY + 35, 78, 60, roomSize)} fill="#E4D4C3" fillOpacity="0.42" />
          <path d={projectRoundedRectPathD(rugCX - 40, rugCY - 12, 190, 22, 11, roomSize)} fill="#FDE68A" fillOpacity="0.48" />
        </g>
      );
    }

    // W7: Grand Oval Botanical Tapestry Carpet + 4-Petal Lotus
    if (w === 7) {
      return (
        <g pointerEvents="none">
          <path d={projectEllipsePathD(rugCX + 6, rugCY + 9, 294, 196, roomSize)} fill="#132018" fillOpacity="0.2" />
          <path d={projectEllipsePathD(rugCX, rugCY, 292, 194, roomSize)} fill="#881337" />
          <path d={projectEllipsePathD(rugCX, rugCY, 276, 180, roomSize)} fill="#BE185D" />
          <path
            d={projectEllipsePathD(rugCX, rugCY, 258, 166, roomSize)}
            fill="none"
            stroke="#FCE7F3"
            strokeOpacity="0.58"
            strokeWidth="2.8"
            strokeDasharray="12 6"
          />
          <path d={projectEllipsePathD(rugCX, rugCY, 188, 120, roomSize)} fill="#FCE7F3" fillOpacity="0.16" />
          {[
            'M 0 -46 C 20 -24 20 0 0 0 C -20 0 -20 -24 0 -46 Z',
            'M 46 0 C 24 20 0 20 0 0 C 0 -20 24 -20 46 0 Z',
            'M 0 46 C -20 24 -20 0 0 0 C 20 0 20 24 0 46 Z',
            'M -46 0 C -24 -20 0 -20 0 0 C 0 20 -24 20 -46 0 Z',
          ].map((petal, idx) => (
            <path
              key={idx}
              d={projectSvgPathD(petal, roomSize, { tx: rugCX, ty: rugCY })}
              fill="#FBCFE8"
              fillOpacity="0.34"
            />
          ))}
        </g>
      );
    }

    // W9: Amber Night-Market Oval Rug
    if (w === 9) {
      return (
        <g pointerEvents="none">
          <path d={projectEllipsePathD(rugCX + 6, rugCY + 9, 292, 194, roomSize)} fill="#19130D" fillOpacity="0.22" />
          <path d={projectEllipsePathD(rugCX, rugCY, 290, 192, roomSize)} fill="#7C2D12" />
          <path d={projectEllipsePathD(rugCX, rugCY, 272, 178, roomSize)} fill="#C2410C" />
          <path
            d={projectEllipsePathD(rugCX, rugCY, 250, 162, roomSize)}
            fill="none"
            stroke="#FDE68A"
            strokeOpacity="0.58"
            strokeWidth="2.8"
            strokeDasharray="10 6"
          />
          <path d={projectEllipsePathD(rugCX, rugCY, 34, 28, roomSize)} fill="#F59E0B" fillOpacity="0.32" />
        </g>
      );
    }

    // W10: Emerald Timber Chalet Rectangular Rug
    if (w === 10) {
      return (
        <g pointerEvents="none">
          <path d={projectRoundedRectPathD(rugCX - 284, rugCY - 184, 568, 368, 28, roomSize)} fill="#064E3B" />
          <path
            d={projectRoundedRectPathD(rugCX - 268, rugCY - 168, 536, 336, 20, roomSize)}
            fill="#047857"
            stroke="#FEF3C7"
            strokeOpacity="0.6"
            strokeWidth="2.8"
          />
          <path d={projectEllipsePathD(rugCX, rugCY, 88, 56, roomSize)} fill="#10B981" fillOpacity="0.28" />
        </g>
      );
    }

    // W11: Harbor Indigo Oval Rug
    if (w === 11) {
      return (
        <g pointerEvents="none">
          <path d={projectEllipsePathD(rugCX, rugCY, 288, 188, roomSize)} fill="#312E81" />
          <path d={projectEllipsePathD(rugCX, rugCY, 270, 174, roomSize)} fill="#4338CA" />
          <path
            d={projectEllipsePathD(rugCX, rugCY, 250, 158, roomSize)}
            fill="none"
            stroke="#E0E7FF"
            strokeOpacity="0.65"
            strokeWidth="2.8"
            strokeDasharray="12 6"
          />
        </g>
      );
    }

    // W8 & W12: Royal Banquet Crimson/Imperial Rectangular Rug + 4-Pt Star
    const isW12 = w === 12;
    return (
      <g pointerEvents="none">
        <path
          d={projectRoundedRectPathD(rugCX - 296, rugCY - 190, 600, 390, 26, roomSize)}
          fill="#120C1C"
          fillOpacity="0.24"
        />
        <path
          d={projectRoundedRectPathD(rugCX - 300, rugCY - 195, 600, 390, 26, roomSize)}
          fill={isW12 ? '#701A75' : '#7F1D1D'}
        />
        <path
          d={projectRoundedRectPathD(rugCX - 284, rugCY - 179, 568, 358, 18, roomSize)}
          fill={isW12 ? '#A21CAF' : '#B91C1C'}
          stroke={isW12 ? '#FEF08A' : '#FDE047'}
          strokeOpacity={isW12 ? 0.78 : 0.72}
          strokeWidth="3.2"
        />
        {!isW12 && (
          <path
            d={projectRoundedRectPathD(rugCX - 266, rugCY - 161, 532, 322, 12, roomSize)}
            fill="none"
            stroke="#FDE047"
            strokeOpacity="0.4"
            strokeWidth="1.6"
            strokeDasharray="10 6"
          />
        )}
        <polygon
          points={projectQuadPoints(
            [
              [rugCX, rugCY - 54],
              [rugCX + 14, rugCY - 14],
              [rugCX + 54, rugCY],
              [rugCX + 14, rugCY + 14],
              [rugCX, rugCY + 54],
              [rugCX - 14, rugCY + 14],
              [rugCX - 54, rugCY],
              [rugCX - 14, rugCY - 14],
            ],
            roomSize
          )}
          fill={isW12 ? '#FEF08A' : '#FDE047'}
          fillOpacity={isW12 ? 0.4 : 0.34}
        />
      </g>
    );
  };

  // Exact 1:1 Projected Waiting Carpet matching HostCarpetArtSVG.tsx
  const renderProjectedWaitingCarpet = () => {
    const qX = roomSize === 'EXPANDED' ? -24 : 112;
    const txOff = qX - 112;
    const tyOff = roomSize === 'EXPANDED' ? -36 : 0;
    const xform = { tx: txOff, ty: tyOff };

    // Experimental (w === 0): Theme-specific waiting runners (Constellation, Neon VIP, Rooftop Velvet, Underwater Seafoam, Streetside Sidewalk)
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
            {/* Glowing constellation line & starfield */}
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
            {/* Brass velvet-rope stanchion posts along right side of waiting carpet */}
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

      // Streetside: Clean sandstone sidewalk promenade for the waiting queue
      return (
        <g pointerEvents="none">
          <path d={projectRoundedRectPathD(qX - 92, 86 + tyOff, 184, 648, 12, roomSize)} fill="#D6BE9E" stroke="#AD9070" strokeWidth="2.4" />
          <path d={projectRoundedRectPathD(qX - 84, 94 + tyOff, 168, 632, 8, roomSize)} fill="#E2CCB0" fillOpacity="0.7" />
        </g>
      );
    }

    // W1: Exact stadium-pill kilim runner with pinched waist notches & corner tassels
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

    // W2: Exact Scalloped Moorish Arch-Lobe Runner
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

    // W3: Exact Stepped Art-Deco Octagonal Velvet Runner + Brass Stair Rods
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
          {/* Brass Stair-Rod Divider Bars */}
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

    // W4: Exact Linked Petal-Cloud Organic Curvy Velvet Runner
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

    // W6: Exact Asymmetric Chamfered Modernist Bouclé Runner (No Fringe)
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

    // W7: Exact Overlapping Botanical Stepping-Medallion Carpet (Zero Rectangle!)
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

    // W9: Exact Lantern-Arch Terracotta Runner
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

    // W8 & W12: Exact Baroque Royal Gala Scroll Carpet + Brass Corner Stanchion Orbs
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
  };

  // CRITICAL FIX: Only render window sunbeams on themes that actually HAVE windows!
  // Neon (when tallWall is on, it has glowing neon signs, NO windows!), Streetside, and Rooftop have NO windows!
  const hasBackWallWindows =
    theme.layoutMode === 'INDOOR' &&
    (kind === 'WORLD' ||
      id === 'futuristic' ||
      (id !== 'neon' && !tallWall));

  return (
    <g>
      <defs>
        <clipPath id={`dioramaUnifiedFullClip-${id}-${roomSize}`}>
          <path d={floorPaths.fullClipD} />
        </clipPath>
        <clipPath id={`dioramaDiningClip-${id}-${roomSize}`}>
          <path d={floorPaths.diningClipD} />
        </clipPath>
        <clipPath id={`dioramaKitchenClip-${id}-${roomSize}`}>
          <path d={floorPaths.kitchenClipD} />
        </clipPath>
      </defs>

      <g clipPath={`url(#dioramaUnifiedFullClip-${id}-${roomSize})`}>
        {/* Dining Floor Area */}
        <g clipPath={`url(#dioramaDiningClip-${id}-${roomSize})`}>
          <path d={floorPaths.diningClipD} fill={worldTheme.floorBase} />
          {renderDiningFloorPattern()}
          {renderCenterRug()}

          <path d={floorPaths.diningClipD} fill="url(#diningAmbientLight)" pointerEvents="none" />
          {theme.layoutMode === 'INDOOR' && (
            <>
              <polygon
                points={projectQuadPoints(
                  [
                    [bounds.diningLeftX, bounds.canonTopY],
                    [bounds.diningRightX, bounds.canonTopY],
                    [bounds.diningRightX, bounds.canonTopY + 34],
                    [bounds.diningLeftX, bounds.canonTopY + 34],
                  ],
                  roomSize
                )}
                fill="url(#wallTopShadowGrad)"
              />
              <polygon
                points={projectQuadPoints(
                  [
                    [bounds.diningLeftX, bounds.canonTopY],
                    [bounds.diningLeftX + 32, bounds.canonTopY],
                    [bounds.diningLeftX + 32, bounds.canonBotY],
                    [bounds.diningLeftX, bounds.canonBotY],
                  ],
                  roomSize
                )}
                fill="url(#wallLeftShadowGrad)"
              />
              {hasBackWallWindows &&
                [285, 580, 875].map((wx, idx) => (
                  <polygon
                    key={`d-beam-${idx}`}
                    points={projectQuadPoints(
                      [
                        [wx, bounds.canonTopY],
                        [wx + 170, bounds.canonTopY],
                        [wx + 420, 410],
                        [wx + 200, 410],
                      ],
                      roomSize
                    )}
                    fill="url(#windowSunbeamGrad)"
                    pointerEvents="none"
                  />
                ))}
            </>
          )}
        </g>

        {/* Kitchen Floor Area */}
        <g clipPath={`url(#dioramaKitchenClip-${id}-${roomSize})`}>
          <path d={floorPaths.kitchenClipD} fill={worldTheme.kitchenBg} />
          {kitchenTileQuads.map((tile, tIdx) => (
            <polygon
              key={`dkt-${tIdx}`}
              points={tile.points}
              fill={tile.alt ? worldTheme.kitchenTileA : worldTheme.kitchenTileB}
            />
          ))}
        </g>

        {/* Kitchen Divider Curb */}
        <polygon
          points={projectQuadPoints(
            [
              [bounds.kitchenLeftX - 6, bounds.canonTopY],
              [bounds.kitchenLeftX + 3, bounds.canonTopY],
              [bounds.kitchenLeftX + 3, bounds.canonBotY],
              [bounds.kitchenLeftX - 6, bounds.canonBotY],
            ],
            roomSize
          )}
          fill={worldTheme.kitchenBorder}
        />

        {/* Projected Custom Waiting Queue Carpet */}
        {renderProjectedWaitingCarpet()}
      </g>
    </g>
  );
};
