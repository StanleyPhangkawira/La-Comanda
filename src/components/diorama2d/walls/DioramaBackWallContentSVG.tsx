import React from 'react';
import { Diorama2DThemeSpec } from '../diorama2dThemes';
import { buildDioramaWallGeometry, DioramaRoomSize } from '../dioramaPerspective';
import { WorldWindowArtSVG } from '../../WorldDecorSVGs';

interface BackWallContentProps {
  theme: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  g: ReturnType<typeof buildDioramaWallGeometry>;
  tallWall: boolean;
  animateMotion: boolean;
  isDecorUpgraded: boolean;
  backWainscotPoints: string;
  backWallTransform: string;
}

export const DioramaBackWallContentSVG: React.FC<BackWallContentProps> = ({
  theme,
  roomSize,
  g,
  tallWall,
  animateMotion,
  isDecorUpgraded,
  backWainscotPoints,
  backWallTransform,
}) => {
  const { id, kind, worldTheme, exterior } = theme;

  const renderBackKitchenArch = () => (
    <g transform="translate(1278, -56)">
      {/* Tall kitchen tiled backsplash panel behind range */}
      <rect x="-102" y="-110" width="204" height="148" rx="10" fill={worldTheme.kitchenTileB} fillOpacity="0.42" />
      {[-76, -38, 0, 38, 76].map((tx) => (
        <line
          key={`k-tile-${tx}`}
          x1={tx}
          y1="-108"
          x2={tx}
          y2="36"
          stroke={worldTheme.kitchenBorder}
          strokeOpacity="0.28"
          strokeWidth="2"
        />
      ))}
      {[-66, -18].map((ty) => (
        <line
          key={`k-tile-h-${ty}`}
          x1="-100"
          y1={ty}
          x2="100"
          y2={ty}
          stroke={worldTheme.kitchenBorder}
          strokeOpacity="0.28"
          strokeWidth="2"
        />
      ))}

      {/* Tall Stainless Range Hood Chimney & Canopy */}
      <rect x="-28" y="-480" width="56" height="402" rx="4" fill="#64748B" />
      <rect x="-20" y="-480" width="12" height="398" fill="#94A3B8" fillOpacity="0.35" />
      <polygon points="-88,-56 88,-56 54,-88 -54,-88" fill="#94A3B8" />
      <rect x="-90" y="-58" width="180" height="8" rx="3" fill="#CBD5E1" />
      {/* Warm under-hood glow */}
      <rect x="-76" y="-50" width="152" height="12" rx="4" fill="#FEF08A" fillOpacity="0.42" />

      {/* Crisp COCINA Awning Pass Header */}
      <rect x="-92" y="-32" width="184" height="72" rx="12" fill={worldTheme.alcoveOuter} />
      <rect x="-84" y="-24" width="168" height="56" rx="8" fill={worldTheme.alcoveInner} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect
          key={i}
          x={-84 + i * 28}
          y="-24"
          width="28"
          height="14"
          rx="3"
          fill={i % 2 === 0 ? worldTheme.awningA : worldTheme.awningB}
        />
      ))}
      <text
        x="0"
        y="16"
        textAnchor="middle"
        fill="#FDE68A"
        fontSize="16"
        fontWeight="900"
        fontFamily="Fredoka, sans-serif"
      >
        COCINA
      </text>

      {/* Hanging Copper Pan & Skillet Accent */}
      <g transform="translate(114, -54)">
        <rect x="-18" y="-3" width="36" height="6" rx="3" fill="#92400E" />
        <line x1="-9" y1="3" x2="-9" y2="20" stroke="#D97706" strokeWidth="3" />
        <circle cx="-9" cy="27" r="9.5" fill="#D97706" />
        <circle cx="-9" cy="27" r="5" fill="#FBBF24" />
        <line x1="10" y1="3" x2="10" y2="22" stroke="#B45309" strokeWidth="3" />
        <circle cx="10" cy="29" r="7.5" fill="#B45309" />
      </g>
    </g>
  );

  if (kind === 'WORLD') {
    return (
      <g clipPath={`url(#dioramaBackWallClip-${id}-${roomSize})`}>
        <polygon points={backWainscotPoints} fill={worldTheme.wainscoting} />
        {/* Dado Rail */}
        <line
          x1={g.backWainscotLeft.x}
          y1={g.backWainscotLeft.y}
          x2={g.backWainscotRight.x}
          y2={g.backWainscotRight.y}
          stroke={worldTheme.wallOuterRim}
          strokeWidth="4.5"
          strokeOpacity="0.65"
        />
        <g transform={backWallTransform}>
          {/* Tall Architectural Pilasters & Upper Cornice Frieze */}
          {tallWall && (
            <g>
              <rect x="-160" y="-212" width="1760" height="18" rx="4" fill={worldTheme.wallOuterRim} />
              <rect x="-160" y="-194" width="1760" height="7" rx="2" fill="#FFFDF7" fillOpacity="0.22" />
              {[145, 438, 728, 1020, 1142].map((px) => (
                <rect
                  key={`pilaster-${px}`}
                  x={px - 10}
                  y="-560"
                  width="20"
                  height="574"
                  rx="3"
                  fill={worldTheme.wallOuterRim}
                  fillOpacity="0.2"
                />
              ))}
            </g>
          )}

          {/* Resized Tall Architectural Windows Matching Screen-Filling Walls */}
          {[285, 580, 875].map((wx, idx) => (
            <g key={`bw-win-${idx}`}>
              <WorldWindowArtSVG
                wx={wx}
                worldTheme={worldTheme}
                isDecorUpgraded={isDecorUpgraded}
                tall={tallWall}
              />
            </g>
          ))}

          {/* Decorative Porcelain Wall Plates */}
          {isDecorUpgraded &&
            [172, 1076].map((px, idx) => (
              <g
                key={`plate-${idx}`}
                transform={`translate(${px}, ${tallWall ? -88 : 16})`}
              >
                <circle cx="0" cy="0" r={tallWall ? 26 : 22} fill="#FFFDF7" />
                <circle
                  cx="0"
                  cy="0"
                  r={tallWall ? 19 : 16}
                  fill="none"
                  stroke={worldTheme.awningA}
                  strokeWidth="3.4"
                />
                <circle cx="0" cy="0" r={tallWall ? 7 : 6} fill={worldTheme.awningB} />
              </g>
            ))}

          {/* Warm Brass Wall Sconces */}
          {[222, 512, 807, 1098].map((sx, idx) => (
            <g
              key={`bw-sc-${idx}`}
              transform={`translate(${sx}, ${tallWall ? -64 : 28}) scale(1.18)`}
            >
              <ellipse cx="0" cy="24" rx="52" ry="40" fill="url(#sconceWarmHalo)" pointerEvents="none" />
              <rect x="-4" y="-8" width="8" height="10" rx="2.5" fill="#B45309" />
              <path d="M -12 4 L 12 4 L 8 -5 L -8 -5 Z" fill="#F7BA55" />
              <circle cx="0" cy="5" r="3.6" fill="#FEF9C3" />
            </g>
          ))}

          {tallWall && renderBackKitchenArch()}
        </g>
      </g>
    );
  }

  // Experimental Indoor themes (underwater, neon, futuristic)
  const expTopY = tallWall ? -340 : -154;
  const expHeight = tallWall ? 372 : 186;
  return (
    <g clipPath={`url(#dioramaBackWallClip-${id}-${roomSize})`}>
      <polygon points={backWainscotPoints} fill={worldTheme.wainscoting} />
      <line
        x1={g.backWainscotLeft.x}
        y1={g.backWainscotLeft.y}
        x2={g.backWainscotRight.x}
        y2={g.backWainscotRight.y}
        stroke={exterior.wallCornice}
        strokeWidth="4"
        strokeOpacity="0.65"
      />
      <g transform={backWallTransform}>
        <rect x="-120" y="34" width="1680" height="8" rx="3" fill={exterior.wallCornice} fillOpacity="0.65" />

        {id === 'underwater' && (
          <g>
            {/* Tall Curved Bronze-Ribbed Panoramic Ocean Observation Dome */}
            <rect x="24" y={expTopY} width="1392" height={expHeight} rx="32" fill="#5D5140" />
            <clipPath id={`dioramaReefGlassClip-${roomSize}`}>
              <rect x="38" y={expTopY + 14} width="1364" height={expHeight - 28} rx="24" />
            </clipPath>
            <g clipPath={`url(#dioramaReefGlassClip-${roomSize})`}>
              <rect x="38" y={expTopY + 12} width="1364" height={expHeight - 20} fill={`url(#dioramaAquariumWater-${id})`} />
              {/* Volumetric Ocean Sunbeams */}
              <polygon points={`150,${expTopY + 12} 330,${expTopY + 12} 470,24 230,24`} fill="#CCFBF1" fillOpacity="0.2" />
              <polygon points={`560,${expTopY + 12} 780,${expTopY + 12} 940,24 660,24`} fill="#CCFBF1" fillOpacity="0.24" />
              <polygon points={`1010,${expTopY + 12} 1180,${expTopY + 12} 1310,24 1090,24`} fill="#CCFBF1" fillOpacity="0.18" />
              {/* Layered Coral Reefs */}
              <path
                d="M 38 26 L 38 -24 Q 170 -76 290 -24 Q 410 12 520 -52 Q 660 -92 790 -30 Q 930 6 1055 -58 Q 1190 -84 1402 -22 L 1402 26 Z"
                fill="#0E5A78"
                fillOpacity="0.72"
              />
              {[120, 315, 535, 765, 985, 1185, 1315].map((cx, idx) => (
                <g key={`tank-coral-${idx}`} transform={`translate(${cx}, 18) scale(1.18)`}>
                  <path
                    d="M -24 14 C -30 -18 -18 -48 -4 -36 C 6 -28 2 -2 0 14 Z"
                    fill={idx % 3 === 0 ? '#FB7185' : idx % 3 === 1 ? '#F59E0B' : '#A78BFA'}
                  />
                  <path
                    d="M 8 14 C 14 -14 34 -34 40 -18 C 44 -4 24 8 18 14 Z"
                    fill={idx % 2 === 0 ? '#2DD4BF' : '#EC4899'}
                  />
                </g>
              ))}
              {/* Tropical Reef Fish */}
              {[
                { x: 245, y: -110, dir: 1, body: '#FB7185', fin: '#FDE047', dur: 11 },
                { x: 640, y: -62, dir: -1, body: '#FDE047', fin: '#FB923C', dur: 14 },
                { x: 960, y: -136, dir: 1, body: '#5EEAD4', fin: '#F472B6', dur: 9.5 },
                { x: 1210, y: -82, dir: -1, body: '#F97316', fin: '#FFFDF7', dur: 12 },
              ].map((fish, fIdx) => (
                <g key={`fish-${fIdx}`} transform={`translate(${fish.x}, ${fish.y}) scale(${fish.dir * 1.15}, 1.15)`}>
                  <g>
                    {animateMotion && (
                      <animateTransform
                        attributeName="transform"
                        type="translate"
                        values="-35 0; 35 -6; -35 0"
                        dur={`${fish.dur}s`}
                        repeatCount="indefinite"
                      />
                    )}
                    <polygon points="-18,0 -30,-9 -30,9" fill={fish.fin} />
                    <ellipse cx="0" cy="0" rx="18" ry="10" fill={fish.body} />
                    <circle cx="10" cy="-2" r="2.2" fill="#0F172A" />
                  </g>
                </g>
              ))}
            </g>
            {/* Bronze Dome Structural Arch Ribs + Circular Brass Portholes */}
            {[420, 995].map((rx, rIdx) => (
              <g key={`dome-rib-${rIdx}`} transform={`translate(${rx}, 0)`}>
                <rect x="-13" y={expTopY - 2} width="26" height={expHeight + 4} rx="6" fill="#6E5D46" stroke="#3F3426" strokeWidth="2.5" />
                <circle cx="0" cy="-118" r="32" fill={`url(#dioramaLampGlow-${id})`} />
                <circle cx="0" cy="-118" r="16" fill="#E0F2FE" stroke="#6E5D46" strokeWidth="3" />
                <circle cx="-4" cy="-122" r="5.5" fill="#FFFFFF" fillOpacity="0.85" />
              </g>
            ))}
            {[245, 1170].map((px, pIdx) => (
              <g key={`dome-ph-${pIdx}`} transform={`translate(${px}, -112)`}>
                <circle cx="0" cy="0" r="44" fill="#6E5D46" stroke="#3F3426" strokeWidth="3.5" />
                <circle cx="0" cy="0" r="32" fill="#22D3EE" fillOpacity="0.82" />
                <circle cx="-8" cy="-8" r="10" fill="#ECFEFF" fillOpacity="0.45" />
              </g>
            ))}
          </g>
        )}

        {id === 'neon' && (
          <g>
            {/* Tall Dark Obsidian Bistro Wall with Architectural Pilasters & Glowing Cyan/Pink Neon Strip Beams */}
            <rect x="-120" y={expTopY - 200} width="1680" height={expHeight + 200} rx="10" fill="#151029" />
            {[335, 710, 1085].map((px) => (
              <rect key={`npil-${px}`} x={px - 18} y={expTopY - 200} width="36" height={expHeight + 200} fill="#241B42" />
            ))}
            {/* Top Cyan & Bottom Magenta Neon Trim Tubes */}
            <rect x="-120" y={tallWall ? -206 : -146} width="1680" height="6" rx="3" fill="#22D3EE" />
            <rect x="-120" y="28" width="1680" height="4.5" rx="2" fill="#EC4899" />

            {/* Left Bay: Glowing Neon Burger + Ramen Bowl */}
            <g transform={`translate(178, ${tallWall ? -92 : -62}) scale(${tallWall ? 1.18 : 1})`}>
              <g transform="translate(-52, 0)">
                <path d="M -26 -8 A 26 20 0 0 1 26 -8 Z" fill="none" stroke="#FDE047" strokeWidth="3.2" />
                <line x1="-28" y1="2" x2="28" y2="2" stroke="#4ADE80" strokeWidth="3.5" strokeLinecap="round" />
                <rect x="-26" y="8" width="52" height="8" rx="4" fill="none" stroke="#FB7185" strokeWidth="3" />
                <rect x="-24" y="18" width="48" height="7" rx="3.5" fill="none" stroke="#FDE047" strokeWidth="2.8" />
              </g>
              <g transform="translate(48, 2)">
                <path d="M -24 0 Q -22 24 0 24 Q 22 24 24 0 Z" fill="none" stroke="#F472B6" strokeWidth="3.2" />
                <line x1="-10" y1="-22" x2="22" y2="-8" stroke="#67E8F9" strokeWidth="2.8" strokeLinecap="round" />
                <line x1="-4" y1="-28" x2="26" y2="-14" stroke="#67E8F9" strokeWidth="2.8" strokeLinecap="round" />
                <path d="M -12 -6 Q -16 -14 -10 -20 M 0 -6 Q -4 -14 2 -20" fill="none" stroke="#FDE047" strokeWidth="2.2" />
              </g>
            </g>

            {/* Second Bay: Glowing Cyan Diamond + Cocktail Glass */}
            <g transform={`translate(520, ${tallWall ? -94 : -64}) scale(${tallWall ? 1.18 : 1})`}>
              <g transform="translate(-48, -2)">
                <polygon points="0,24 -32,-6 -18,-22 18,-22 32,-6" fill="none" stroke="#22D3EE" strokeWidth="3.2" strokeLinejoin="round" />
                <line x1="-32" y1="-6" x2="32" y2="-6" stroke="#22D3EE" strokeWidth="2.2" />
                <polyline points="-18,-22 0,24 18,-22" fill="none" stroke="#67E8F9" strokeWidth="2" />
              </g>
              <g transform="translate(52, 2)">
                <polygon points="-16,-22 16,-22 12,18 -12,18" fill="none" stroke="#67E8F9" strokeWidth="3" />
                <line x1="2" y1="-22" x2="18" y2="-36" stroke="#EC4899" strokeWidth="3" strokeLinecap="round" />
                <line x1="-13" y1="-4" x2="13" y2="-4" stroke="#FDE047" strokeWidth="2.4" />
              </g>
            </g>

            {/* Center Bay: EAT + Framed NEON BISTRO + Curved Cyan Arrow */}
            <g transform={`translate(895, ${tallWall ? -92 : -62}) scale(${tallWall ? 1.16 : 1})`}>
              <text x="-132" y="10" textAnchor="middle" fill="#FDE047" fontSize="28" fontWeight="900" fontFamily="Fredoka, sans-serif">
                EAT
              </text>
              <rect x="-78" y="-38" width="156" height="76" rx="12" fill="#0D0820" stroke="#22D3EE" strokeWidth="3.8" />
              <text x="0" y="-4" textAnchor="middle" fill="#EC4899" fontSize="22" fontWeight="900" fontFamily="Fredoka, sans-serif">
                NEON
              </text>
              <text x="0" y="24" textAnchor="middle" fill="#67E8F9" fontSize="22" fontWeight="900" fontFamily="Fredoka, sans-serif">
                BISTRO
              </text>
              <path d="M 102 -12 Q 134 -12 134 14 M 120 4 L 134 16 L 146 2" fill="none" stroke="#22D3EE" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            </g>

            {/* Right Kitchen Bay: Glowing Vertical Tube Lights + Neon Menu Boards */}
            <g transform={`translate(1256, ${tallWall ? -88 : -62}) scale(${tallWall ? 1.08 : 1})`}>
              <rect x="-120" y="-46" width="240" height="86" rx="12" fill="#0B061C" stroke="#EC4899" strokeWidth="3.2" />
              {[-76, 0, 76].map((mx, mIdx) => (
                <g key={`nmenu-${mIdx}`} transform={`translate(${mx}, -4)`}>
                  <rect x="-32" y="-28" width="64" height="56" rx="6" fill="#171133" stroke={mIdx === 1 ? '#FDE047' : '#22D3EE'} strokeWidth="2.2" />
                  <line x1="-20" y1="-12" x2="20" y2="-12" stroke="#FFFDF7" strokeWidth="2.4" strokeLinecap="round" />
                  <line x1="-20" y1="0" x2="14" y2="0" stroke="#67E8F9" strokeWidth="2" strokeLinecap="round" />
                  <line x1="-20" y1="12" x2="18" y2="12" stroke="#F472B6" strokeWidth="2" strokeLinecap="round" />
                </g>
              ))}
            </g>
          </g>
        )}

        {id === 'futuristic' && (
          <g>
            {/* Tall Brushed Titanium Spaceship Bulkheads + 3 Giant Rounded Space Viewports */}
            <rect x="-120" y={expTopY - 200} width="1680" height={expHeight + 200} rx="12" fill="#5A6B82" />
            {[430, 880, 1185].map((rx) => (
              <rect key={`sf-rib-${rx}`} x={rx - 15} y={expTopY - 200} width="30" height={expHeight + 200} rx="6" fill="#7D8FA6" stroke="#334155" strokeWidth="2.5" />
            ))}
            {/* Three Tall Panoramic Rounded Space Viewports */}
            {[
              { x: 64, w: 344, kind: 'nebula-ship' },
              { x: 454, w: 404, kind: 'ringed-station' },
              { x: 904, w: 262, kind: 'mars-ship' },
            ].map((vp, idx) => {
              const vpY = tallWall ? -224 : -142;
              const vpH = tallWall ? 236 : 154;
              return (
                <g key={`orb-vp-${idx}`}>
                  <rect x={vp.x - 6} y={vpY} width={vp.w + 12} height={vpH} rx="32" fill="#334155" />
                  <clipPath id={`sfVpClip-${idx}-${roomSize}`}>
                    <rect x={vp.x} y={vpY + 6} width={vp.w} height={vpH - 12} rx="26" />
                  </clipPath>
                  <g clipPath={`url(#sfVpClip-${idx}-${roomSize})`}>
                    <rect x={vp.x} y={vpY + 6} width={vp.w} height={vpH - 12} fill="#0B102E" />
                    <ellipse cx={vp.x + vp.w * 0.45} cy={vpY + vpH * 0.5} rx={vp.w * 0.44} ry={vpH * 0.36} fill={idx === 1 ? '#0E7490' : '#7C3AED'} fillOpacity="0.34" />
                    {[0.12, 0.24, 0.38, 0.52, 0.66, 0.78, 0.89].map((fx, si) => (
                      <circle key={si} cx={vp.x + vp.w * fx} cy={vpY + 26 + ((si * 47) % (vpH - 52))} r={si % 2 === 0 ? 2.6 : 1.7} fill="#FFFFFF" fillOpacity="0.9" />
                    ))}
                    {vp.kind === 'nebula-ship' && (
                      <g>
                        <circle cx={vp.x + 82} cy="16" r="96" fill="#1D4ED8" fillOpacity="0.65" />
                        <g transform={`translate(${vp.x + 218}, ${vpY + vpH * 0.46}) rotate(-18) scale(1.22)`}>
                          <polygon points="-24,6 26,0 -18,-10" fill="#94A3B8" />
                          <polygon points="-14,0 14,0 -6,-6" fill="#38BDF8" />
                        </g>
                      </g>
                    )}
                    {vp.kind === 'ringed-station' && (
                      <g>
                        <circle cx={vp.x + 88} cy={vpY + vpH * 0.42} r="58" fill="#64748B" />
                        <ellipse cx={vp.x + 88} cy={vpY + vpH * 0.42} rx="102" ry="20" fill="none" stroke="#BAE6FD" strokeOpacity="0.62" strokeWidth="7" transform={`rotate(-14, ${vp.x + 88}, ${vpY + vpH * 0.42})`} />
                        <g transform={`translate(${vp.x + 286}, ${vpY + vpH * 0.56}) scale(1.18)`}>
                          <ellipse cx="0" cy="0" rx="44" ry="18" fill="none" stroke="#94A3B8" strokeWidth="7" />
                          <rect x="-8" y="-32" width="16" height="64" rx="4" fill="#CBD5E1" />
                          <circle cx="0" cy="0" r="10" fill="#38BDF8" />
                        </g>
                      </g>
                    )}
                    {vp.kind === 'mars-ship' && (
                      <g>
                        <circle cx={vp.x + 206} cy={vpY + vpH * 0.44} r="56" fill="#B45309" />
                        <circle cx={vp.x + 190} cy={vpY + vpH * 0.36} r="18" fill="#D97706" fillOpacity="0.6" />
                        <g transform={`translate(${vp.x + 82}, ${vpY + vpH * 0.54}) rotate(-12) scale(1.18)`}>
                          <polygon points="-22,6 24,0 -16,-10" fill="#CBD5E1" />
                          <circle cx="-20" cy="2" r="4" fill="#38BDF8" />
                        </g>
                      </g>
                    )}
                  </g>
                  <rect x={vp.x} y={vpY + 6} width={vp.w} height={vpH - 12} rx="26" fill="none" stroke="#7DD3FC" strokeOpacity="0.42" strokeWidth="2.8" />
                </g>
              );
            })}

            {/* Warm Dual Orb Pendant Lamps in Upper Left & Right Corners */}
            {[92, 1295].map((lx, idx) => (
              <g key={`sf-orb-${idx}`} transform={`translate(${lx}, ${tallWall ? -188 : -112})`}>
                <line x1="-14" y1="-160" x2="-14" y2="0" stroke="#94A3B8" strokeWidth="2.5" />
                <line x1="16" y1="-160" x2="16" y2="-14" stroke="#94A3B8" strokeWidth="2.5" />
                <circle cx="-14" cy="4" r="26" fill="#FEF08A" fillOpacity="0.28" />
                <circle cx="-14" cy="4" r="15" fill="#FEF3C7" />
                <circle cx="16" cy="-10" r="12" fill="#FDE68A" />
              </g>
            ))}

            {/* Right Kitchen Bulkhead: Glowing Neon Saturn & Rocket Wall Signs */}
            <g transform={`translate(1292, ${tallWall ? -84 : -48}) scale(${tallWall ? 1.12 : 1})`}>
              <rect x="-74" y="-36" width="148" height="68" rx="12" fill="#1E293B" stroke="#38BDF8" strokeWidth="2.8" />
              <g transform="translate(-32, -2)">
                <circle cx="0" cy="0" r="13" fill="none" stroke="#FDE047" strokeWidth="2.6" />
                <ellipse cx="0" cy="0" rx="24" ry="7" fill="none" stroke="#38BDF8" strokeWidth="2.4" transform="rotate(-22)" />
              </g>
              <g transform="translate(34, -2) rotate(22)">
                <path d="M 0 -18 C 8 -8 8 8 4 14 L -4 14 C -8 8 -8 -8 0 -18 Z" fill="none" stroke="#F472B6" strokeWidth="2.6" />
                <circle cx="0" cy="-2" r="3" fill="#67E8F9" />
              </g>
            </g>
          </g>
        )}
      </g>
    </g>
  );
};
