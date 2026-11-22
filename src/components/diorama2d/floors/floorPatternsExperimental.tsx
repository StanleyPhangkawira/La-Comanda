import React from 'react';
import { lerp } from '../dioramaPerspective';
import { FloorPatternContext, createBoundFloorProjectors } from './floorTileUtils';

export function renderExperimentalDiningFloorPattern(
  ctx: FloorPatternContext
): React.ReactNode {
  const {
    theme,
    roomSize,
    bounds,
    diningClipD,
    baseTilePaths,
    xStart,
    xEnd,
    yStartFloor,
    yEndFloor,
    projEnv,
  } = ctx;
  const { id, worldTheme } = theme;
  const {
    projectFloor,
    projectRoundedRectPathD,
    projectSvgPathD,
    projectQuadPathSubpath,
  } = createBoundFloorProjectors(projEnv);

  if (id === 'streetside') {
    const pw = 68;
    const ph = 38;
    const tones = ['#CE966E', '#C38860', '#D7A179', '#BC8159', '#CA9067'];
    const buckets: string[][] = tones.map(() => []);
    let rowIdx = 0;
    for (let y = yStartFloor; y < yEndFloor; y += ph) {
      const offset = rowIdx % 2 === 1 ? pw * 0.48 : 0;
      let colIdx = 0;
      for (let x = xStart - pw; x < xEnd + pw; x += pw) {
        const hash = Math.abs((rowIdx * 17 + colIdx * 31) % tones.length);
        buckets[hash].push(
          projectRoundedRectPathD(x + offset + 3, y + 3, pw - 6, ph - 6, 9, roomSize)
        );
        colIdx++;
      }
      rowIdx++;
    }
    return (
      <g>
        <path d={diningClipD} fill="#9C6A4A" />
        {tones.map((tone, idx) => (
          <path key={`st-cob-tone-${idx}`} d={buckets[idx].join('')} fill={tone} />
        ))}
      </g>
    );
  }

  if (id === 'rooftop') {
    const plankH = 26;
    const plankW = 220;
    const woodTones = ['#C9905C', '#D29A67', '#BF8551', '#CE9561', '#C48A56'];
    const buckets: string[][] = woodTones.map(() => []);
    let rIdx = 0;
    for (let y = yStartFloor; y < yEndFloor; y += plankH) {
      const stagger = (rIdx % 3) * 72;
      let cIdx = 0;
      for (let x = xStart - plankW; x < xEnd + plankW; x += plankW) {
        const toneIdx = (rIdx * 5 + cIdx * 3) % woodTones.length;
        buckets[toneIdx].push(
          projectQuadPathSubpath(
            [
              [x + stagger + 1.5, y + 1.2],
              [x + stagger + plankW - 1.5, y + 1.2],
              [x + stagger + plankW - 1.5, y + plankH - 1.2],
              [x + stagger + 1.5, y + plankH - 1.2],
            ],
            roomSize
          )
        );
        cIdx++;
      }
      rIdx++;
    }
    return (
      <g>
        <path d={diningClipD} fill="#7B4B2A" />
        {woodTones.map((tone, idx) => (
          <path key={`rt-plk-tone-${idx}`} d={buckets[idx].join('')} fill={tone} />
        ))}
      </g>
    );
  }

  if (id === 'underwater') {
    const midWave = `M ${bounds.diningLeftX} 388 Q 520 356 720 388 T 1180 382`;
    const lowerCurve = `M 250 792 Q 395 660 715 654 T 1150 792`;
    const rugOuterD = projectRoundedRectPathD(430, 622, 560, 158, 32, roomSize);
    const rugInnerD = projectRoundedRectPathD(448, 636, 524, 130, 24, roomSize);
    const centerPt = projectFloor(710, 700, roomSize);
    return (
      <g>
        <path
          d={baseTilePaths.mainD}
          fill={worldTheme.floorTileB}
          stroke="#09364E"
          strokeOpacity="0.34"
          strokeWidth="1.2"
        />
        <path
          d={baseTilePaths.altD}
          fill={worldTheme.floorTileA}
          stroke="#09364E"
          strokeOpacity="0.34"
          strokeWidth="1.2"
        />
        {/* Sweeping lighter-teal architectural floor walkways */}
        <path
          d={projectSvgPathD(midWave, roomSize)}
          fill="none"
          stroke="#2A8CA8"
          strokeOpacity="0.58"
          strokeWidth="36"
          strokeLinecap="round"
        />
        <path
          d={projectSvgPathD(midWave, roomSize)}
          fill="none"
          stroke="#67E8F9"
          strokeOpacity="0.28"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d={projectSvgPathD(lowerCurve, roomSize)}
          fill="none"
          stroke="#247F9C"
          strokeOpacity="0.55"
          strokeWidth="32"
          strokeLinecap="round"
        />
        {/* Ornate lower-center sea-scroll lounge rug */}
        <path
          d={rugOuterD}
          fill="#1B6D8A"
          fillOpacity="0.82"
          stroke="#5AB5CC"
          strokeWidth="4"
          strokeOpacity="0.72"
        />
        <path
          d={rugInnerD}
          fill="#175D78"
          fillOpacity="0.74"
          stroke="#7CE8F8"
          strokeWidth="2"
          strokeDasharray="10 6"
          strokeOpacity="0.45"
        />
        <g
          transform={`translate(${centerPt.x.toFixed(1)}, ${centerPt.y.toFixed(1)}) scale(${centerPt.scale.toFixed(3)})`}
          opacity="0.28"
        >
          <path
            d="M -180 0 Q -90 -36 0 0 T 180 0"
            fill="none"
            stroke="#A5F3FC"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M -140 24 Q -70 -10 0 24 T 140 24"
            fill="none"
            stroke="#5EEAD4"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="0" cy="0" r="22" fill="none" stroke="#A5F3FC" strokeWidth="3" />
        </g>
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
        <path
          d={baseTilePaths.mainD}
          fill="#17182B"
          stroke="#2B2E4D"
          strokeOpacity="0.45"
          strokeWidth="1.1"
        />
        <path
          d={baseTilePaths.altD}
          fill="#1F2036"
          stroke="#2B2E4D"
          strokeOpacity="0.45"
          strokeWidth="1.1"
        />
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
  const evenPlates: string[] = [];
  const oddPlates: string[] = [];
  for (let r = 0; r < plateRows; r++) {
    const y0 = lerp(bounds.canonTopY, bounds.canonBotY, r / plateRows);
    const y1 = lerp(bounds.canonTopY, bounds.canonBotY, (r + 1) / plateRows);
    for (let c = 0; c < plateCols; c++) {
      const x0 = lerp(bounds.diningLeftX, bounds.diningRightX, c / plateCols);
      const x1 = lerp(bounds.diningLeftX, bounds.diningRightX, (c + 1) / plateCols);
      const sub = projectQuadPathSubpath([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], roomSize);
      if ((r + c) % 2 === 0) {
        evenPlates.push(sub);
      } else {
        oddPlates.push(sub);
      }
    }
  }
  return (
    <g>
      <path d={evenPlates.join('')} fill="#65788F" stroke="#3B4B5E" strokeWidth="1.6" />
      <path d={oddPlates.join('')} fill="#5A6C82" stroke="#3B4B5E" strokeWidth="1.6" />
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
