import React from 'react';
import {
  lerp,
  projectFloor,
  projectRoundedRectPathD,
  projectSvgPathD,
} from '../dioramaPerspective';
import { FloorPatternContext, projectQuadPathSubpath } from './floorTileUtils';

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
  } = ctx;
  const { id, worldTheme } = theme;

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
    const portholeA = projectFloor(
      roomSize === 'EXPANDED' ? 445 : 418,
      roomSize === 'EXPANDED' ? 280 : 302,
      roomSize
    );
    const portholeB = projectFloor(
      roomSize === 'EXPANDED' ? 1055 : 990,
      roomSize === 'EXPANDED' ? 758 : 695,
      roomSize
    );
    const wave1 = `M ${bounds.diningLeftX} 290 Q 430 220 670 315 T 1180 285`;
    const wave2 = `M ${bounds.diningLeftX} 610 Q 450 540 720 640 T 1180 615`;
    return (
      <g>
        <path
          d={baseTilePaths.mainD}
          fill={worldTheme.floorTileB}
          stroke="#155D75"
          strokeOpacity="0.28"
          strokeWidth="1.2"
        />
        <path
          d={baseTilePaths.altD}
          fill={worldTheme.floorTileA}
          stroke="#155D75"
          strokeOpacity="0.28"
          strokeWidth="1.2"
        />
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
        {[
          { pt: portholeA, rx: 58, ry: 34, key: 'ph-a' },
          { pt: portholeB, rx: 74, ry: 44, key: 'ph-b' },
        ].map(({ pt, rx, ry, key }) => (
          <g
            key={key}
            transform={`translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) scale(${pt.scale.toFixed(3)})`}
          >
            <ellipse cx="0" cy="4" rx={rx + 10} ry={ry + 6} fill="#08324A" fillOpacity="0.48" />
            <ellipse cx="0" cy="0" rx={rx + 9} ry={ry + 6} fill="#3F6E82" stroke="#164257" strokeWidth="2.5" />
            <ellipse cx="0" cy="0" rx={rx} ry={ry} fill="#0E6B8A" />
            <ellipse cx="0" cy="2" rx={rx - 6} ry={ry - 4} fill="#1887A6" />
            <path
              d={`M ${-rx * 0.52} ${ry * 0.4} C ${-rx * 0.6} 0 ${-rx * 0.35} ${-ry * 0.4} ${-rx * 0.2} ${-ry * 0.25} C ${-rx * 0.1} 0 ${-rx * 0.15} ${ry * 0.3} ${-rx * 0.2} ${ry * 0.45} Z`}
              fill="#FB7185"
              fillOpacity="0.88"
            />
            <path
              d={`M ${rx * 0.15} ${ry * 0.45} C ${rx * 0.22} 0 ${rx * 0.48} ${-ry * 0.3} ${rx * 0.56} ${-ry * 0.1} C ${rx * 0.6} ${ry * 0.15} ${rx * 0.38} ${ry * 0.35} ${rx * 0.3} ${ry * 0.48} Z`}
              fill="#2DD4BF"
              fillOpacity="0.88"
            />
            <ellipse cx={rx * 0.02} cy={-ry * 0.08} rx="9" ry="4.5" fill="#FDE047" />
            <polygon
              points={`${-9},${-ry * 0.08} ${-15},${-ry * 0.08 - 4} ${-15},${-ry * 0.08 + 4}`}
              fill="#FB923C"
            />
            <ellipse cx={-rx * 0.25} cy={-ry * 0.34} rx={rx * 0.38} ry={ry * 0.16} fill="#ECFEFF" fillOpacity="0.28" />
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
