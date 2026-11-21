import React from 'react';
import { Diorama2DThemeSpec } from '../diorama2dThemes';
import { buildDioramaWallGeometry } from '../dioramaPerspective';

interface WorldAndIndoorPanoramaProps {
  theme: Diorama2DThemeSpec;
  g: ReturnType<typeof buildDioramaWallGeometry>;
  horizonY: number;
  backWallSpan: number;
  exteriorBorder: boolean;
}

export const DioramaWorldAndIndoorPanoramaSVG: React.FC<WorldAndIndoorPanoramaProps> = ({
  theme,
  g,
  horizonY,
  backWallSpan,
  exteriorBorder,
}) => {
  const { id, kind, layoutMode, worldTheme, exterior } = theme;

  if (id === 'underwater') {
    return (
      <g>
        {/* Bright Sunlit Turquoise Ocean + Volumetric Sunbeams + Reef Silhouette + Manta Ray & Sea Turtle */}
        <polygon points="-580,-900 -240,-900 120,920 -360,920" fill="#CCFBF1" fillOpacity="0.14" />
        <polygon points="240,-900 680,-900 940,920 460,920" fill="#CCFBF1" fillOpacity="0.18" />
        <polygon points="1020,-900 1380,-900 1720,920 1300,920" fill="#CCFBF1" fillOpacity="0.13" />
        <path
          d="M -1600 180 Q -800 50 -200 160 Q 450 220 1100 110 Q 1750 40 3000 180 L 3000 1600 L -1600 1600 Z"
          fill="#0B4F6C"
          fillOpacity="0.65"
        />
        {/* Gliding Manta Ray in Upper Right Ocean */}
        <g transform="translate(1285, -80) scale(1.25)" opacity="0.68">
          <path d="M -38 6 Q -6 -22 36 -8 Q 6 6 -8 18 Q -24 10 -38 6 Z" fill="#0F4C69" />
          <line x1="-10" y1="14" x2="-34" y2="34" stroke="#0F4C69" strokeWidth="2.5" strokeLinecap="round" />
        </g>
        {/* Graceful Sea Turtle Swimming Past Right Glass Dome */}
        <g transform="translate(1520, 220) scale(1.15)" opacity="0.86">
          <ellipse cx="0" cy="0" rx="28" ry="18" fill="#15803D" stroke="#064E3B" strokeWidth="2.5" />
          <ellipse cx="-26" cy="-4" rx="11" ry="8" fill="#4ADE80" />
          <path d="M -8 -16 Q -18 -34 6 -24 Z" fill="#22C55E" />
          <path d="M -8 16 Q -18 34 6 24 Z" fill="#22C55E" />
          <path d="M 18 -10 Q 32 -16 28 -4 Z" fill="#22C55E" />
        </g>
        {[
          [-230, 520, '#FB7185'],
          [-135, 735, '#2DD4BF'],
          [1665, 505, '#F59E0B'],
          [1585, 745, '#EC4899'],
        ].map(([cx, cy, col], i) => (
          <g key={`ext-coral-${i}`} transform={`translate(${cx}, ${cy}) scale(1.55)`}>
            <path d="M -20 30 C -28 0 -18 -36 -4 -26 C 6 -16 4 10 2 30 Z" fill={String(col)} />
            <path d="M 8 30 C 16 4 36 -18 42 -2 C 48 12 26 24 18 30 Z" fill="#14B8A6" />
          </g>
        ))}
      </g>
    );
  }

  if (id === 'neon') {
    return (
      <g>
        {/* Deep Midnight Obsidian Surround + Neon Edge Glow */}
        <rect x="-1800" y="-1300" width="5040" height="3400" fill="#090714" />
        <ellipse cx="-140" cy="560" rx="190" ry="300" fill="#EC4899" fillOpacity="0.16" />
        <ellipse cx="1580" cy="560" rx="190" ry="300" fill="#22D3EE" fillOpacity="0.16" />
        <ellipse cx="720" cy="-90" rx="580" ry="180" fill="#A855F7" fillOpacity="0.14" />
      </g>
    );
  }

  if (id === 'futuristic') {
    return (
      <g>
        {/* Deep Cosmic Starfield & Nebula Surrounding Orbital Dining Bay */}
        <rect x="-1800" y="-1300" width="5040" height="3400" fill="#080C1F" />
        <ellipse cx="320" cy="-120" rx="520" ry="260" fill="#6D28D9" fillOpacity="0.22" />
        <ellipse cx="1120" cy="-80" rx="480" ry="240" fill="#0284C7" fillOpacity="0.2" />
        <ellipse cx="720" cy="1280" rx="2100" ry="860" fill="#1E293B" fillOpacity="0.48" />
      </g>
    );
  }

  if (kind === 'WORLD') {
    return (
      <g>
        {/* Open-Air Outdoor World Scenery for W2 Courtyard, W5 Coastal, W8 Gala Rooftop, W9 Night-Market, W11 Harbor */}
        {layoutMode === 'OPEN_AIR' ? (
          <g>
            {/* Sky & Horizon Ocean/City/Courtyard Panorama */}
            {(theme.worldNumber === 5 || theme.worldNumber === 11) && (
              <g>
                {/* Sunlit Coastal / Harbor Ocean Horizon */}
                <rect
                  x="-1800"
                  y={horizonY - 120}
                  width="5040"
                  height="220"
                  fill={theme.worldNumber === 11 ? '#0369A1' : '#0EA5E9'}
                  fillOpacity="0.72"
                />
                {[-400, -80, 260, 620, 980, 1340, 1680].map((wx, idx) => (
                  <line
                    key={`sea-w-${idx}`}
                    x1={wx}
                    y1={horizonY - 62 + (idx % 3) * 24}
                    x2={wx + 120}
                    y2={horizonY - 62 + (idx % 3) * 24}
                    stroke="#E0F2FE"
                    strokeOpacity="0.45"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                ))}
                {/* Distant Sailboats */}
                {[260, 960].map((sx, idx) => (
                  <g key={`boat-${idx}`} transform={`translate(${sx}, ${horizonY - 76})`}>
                    <polygon points="0,-42 0,0 24,0" fill="#FFFDF7" />
                    <polygon points="-3,-32 -3,0 -18,0" fill="#E0F2FE" />
                    <polygon points="-24,0 28,0 20,10 -16,10" fill={theme.worldNumber === 11 ? '#1E3A8A' : '#EA580C'} />
                  </g>
                ))}
              </g>
            )}
            {(theme.worldNumber === 8 || theme.worldNumber === 9) && (
              <g>
                {/* Starry Evening / Night-Market Skyline Silhouettes */}
                {Array.from({ length: 18 }, (_, bIdx) => {
                  const bx = -760 + bIdx * 168;
                  const bh = 120 + ((bIdx * 47) % 130);
                  return (
                    <rect
                      key={`w-night-b-${bIdx}`}
                      x={bx}
                      y={horizonY - bh}
                      width="148"
                      height={bh + 120}
                      rx="6"
                      fill={worldTheme.wallBg}
                      fillOpacity="0.72"
                    />
                  );
                })}
              </g>
            )}
            {theme.worldNumber === 2 && (
              <g>
                {/* Andalusian Courtyard Sunlit Arched Stucco Cloister Backdrop */}
                {[-440, -180, 80, 340, 600, 860, 1120, 1380, 1640].map((ax, idx) => (
                  <g key={`w2-arch-${idx}`} transform={`translate(${ax}, ${horizonY - 115})`} opacity="0.65">
                    <path d="M -95 130 L -95 10 Q 0 -75 95 10 L 95 130 Z" fill="#F6E6D0" stroke="#D9A782" strokeWidth="4" />
                    <path d="M -62 130 L -62 28 Q 0 -30 62 28 L 62 130 Z" fill="#7DD3FC" fillOpacity="0.45" />
                  </g>
                ))}
              </g>
            )}

            {/* Open-Air Low Perimeter Balustrade & Festoon Lanterns (NO Enclosed Walls!) */}
            <g>
              <rect
                x={g.floorBackLeft.x - 16}
                y={g.floorBackLeft.y - 44}
                width={backWallSpan + 32}
                height="44"
                rx="5"
                fill={worldTheme.wallBg}
                fillOpacity="0.88"
              />
              <rect
                x={g.floorBackLeft.x - 20}
                y={g.floorBackLeft.y - 50}
                width={backWallSpan + 40}
                height="10"
                rx="4"
                fill={worldTheme.wallOuterRim}
              />
              {Array.from({ length: 12 }, (_, pIdx) => {
                const px = g.floorBackLeft.x + (backWallSpan * pIdx) / 11;
                return (
                  <rect
                    key={`w-bal-${pIdx}`}
                    x={px - 4}
                    y={g.floorBackLeft.y - 46}
                    width="8"
                    height="46"
                    rx="2"
                    fill={worldTheme.wainscoting}
                  />
                );
              })}
              {/* Warm Draped Lanterns / String Bulbs Across Open-Air World */}
              {[0, 0.5, 1].map((frac, pIdx) => {
                const px = g.floorBackLeft.x + backWallSpan * frac;
                return (
                  <rect
                    key={`w-pole-${pIdx}`}
                    x={px - 5}
                    y={g.floorBackLeft.y - 168}
                    width="10"
                    height="170"
                    rx="3"
                    fill={worldTheme.doorWood}
                  />
                );
              })}
              {[
                [0, 0.5],
                [0.5, 1],
              ].map(([fA, fB], sIdx) => {
                const x1 = g.floorBackLeft.x + backWallSpan * fA;
                const x2 = g.floorBackLeft.x + backWallSpan * fB;
                const midX = (x1 + x2) / 2;
                const yTop = g.floorBackLeft.y - 160;
                return (
                  <g key={`w-str-${sIdx}`}>
                    <path d={`M ${x1} ${yTop} Q ${midX} ${yTop + 44} ${x2} ${yTop}`} fill="none" stroke={worldTheme.doorWood} strokeWidth="2.8" />
                    {[0.2, 0.4, 0.6, 0.8].map((t, bi) => {
                      const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * midX + t * t * x2;
                      const by = (1 - t) * (1 - t) * yTop + 2 * (1 - t) * t * (yTop + 44) + t * t * yTop;
                      return (
                        <g key={bi} transform={`translate(${bx.toFixed(1)}, ${(by + 7).toFixed(1)})`}>
                          <circle cx="0" cy="0" r="16" fill={`url(#dioramaLampGlow-${id})`} />
                          <circle cx="0" cy="0" r={theme.worldNumber === 9 ? 8 : 5.5} fill={theme.worldNumber === 9 ? '#F59E0B' : '#FEF08A'} />
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </g>
          </g>
        ) : (
          <g>
            {/* Full-Bleed European Neighborhood Plaza, Cobbles & Flanking Garden Walls for Indoor W1-W12 */}
            <g fill={exterior.panoramaBuildingB} fillOpacity="0.32">
              {[-640, -390, -140, 120, 1280, 1520, 1770].map((bx, i) => (
                <rect
                  key={`w-bg-b-${i}`}
                  x={bx}
                  y={horizonY - 210 - ((i * 29) % 85)}
                  width="210"
                  height="230"
                  rx="8"
                />
              ))}
            </g>
            <polygon
              points={`-320,120 1760,120 2120,1180 -680,1180`}
              fill={exterior.outerGroundB}
              fillOpacity="0.45"
            />
          </g>
        )}
        {exteriorBorder && (
          <>
            <g transform="translate(-165, 560)">
              <rect x="-34" y="0" width="68" height="86" rx="16" fill={worldTheme.potDark} />
              <circle cx="0" cy="24" r="28" fill={worldTheme.leafDark} />
              <circle cx="0" cy="14" r="19" fill={worldTheme.leafMid} />
            </g>
            <g transform="translate(1605, 560)">
              <rect x="-34" y="0" width="68" height="86" rx="16" fill={worldTheme.potDark} />
              <circle cx="0" cy="24" r="28" fill={worldTheme.leafDark} />
              <circle cx="0" cy="14" r="19" fill={worldTheme.leafMid} />
            </g>
          </>
        )}
      </g>
    );
  }

  return null;
};
