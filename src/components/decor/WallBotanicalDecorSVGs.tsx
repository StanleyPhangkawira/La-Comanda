import React from 'react';
import { WorldThemePalette } from '../../data/worldThemes';

/**
 * World-Specific Back Wall Windows (+ Lv 5+ Upgraded Architectural Details)
 */
export const WorldWindowArtSVG: React.FC<{
  wx: number;
  worldTheme: WorldThemePalette;
  isDecorUpgraded: boolean;
  highlightUpgrade?: boolean;
}> = ({ wx, worldTheme, isDecorUpgraded, highlightUpgrade = false }) => {
  const style = worldTheme.windowStyle;

  if (style === 'porthole') {
    return (
      <g>
        {highlightUpgrade && (
          <rect
            x={wx + 18}
            y="10"
            width="134"
            height="58"
            rx="24"
            fill="#FDE047"
            fillOpacity="0.22"
            stroke="#FDE047"
            strokeWidth="3"
          />
        )}
        {[wx + 48, wx + 122].map((cx, pIdx) => (
          <g key={pIdx}>
            {/* Thick Brass & Oak Maritime Porthole Rim */}
            <circle cx={cx} cy="39" r="24" fill={worldTheme.windowFrame} />
            <circle cx={cx} cy="38" r="22" fill={worldTheme.shutterDark} />
            <circle cx={cx} cy="38" r="17.5" fill="url(#windowSkyGrad)" />
            {/* Sea Horizon + Specular Glass Glint */}
            <path d={`M ${cx - 17} 41 Q ${cx} 38 ${cx + 17} 41 A 17.5 17.5 0 0 1 ${cx - 17} 41 Z`} fill="#0284C7" fillOpacity="0.38" />
            <polygon points={`${cx - 10},24 ${cx - 2},24 ${cx - 12},48 ${cx - 16},44`} fill="#FFFFFF" fillOpacity="0.38" />
            {/* Brass Cross Mullion & Rim Rivets */}
            <rect x={cx - 1.8} y="20.5" width="3.6" height="35" fill={worldTheme.shutterLight} />
            <rect x={cx - 17.5} y="36.2" width="35" height="3.6" fill={worldTheme.shutterLight} />
            {[0, 60, 120, 180, 240, 300].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <circle
                  key={deg}
                  cx={cx + Math.cos(rad) * 20}
                  cy={38 + Math.sin(rad) * 20}
                  r="1.4"
                  fill="#FDE68A"
                />
              );
            })}
          </g>
        ))}
        {/* Lv 5+ Decorative Coastal Rope Swag & Brass Lantern Between Portholes */}
        {isDecorUpgraded && (
          <g>
            <path
              d={`M ${wx + 24} 58 Q ${wx + 85} 68 ${wx + 146} 58`}
              fill="none"
              stroke="#E5CFAA"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <rect x={wx + 80} y="24" width="10" height="16" rx="3" fill="#F59E0B" />
            <rect x={wx + 82} y="27" width="6" height="10" rx="1.5" fill="#FEF08A" />
          </g>
        )}
      </g>
    );
  }

  const rxFrame =
    style === 'arched' || style === 'greenhouse' ? 22 : style === 'loft' ? 3 : 10;
  const rxGlass =
    style === 'arched' || style === 'greenhouse' ? 18 : style === 'loft' ? 2 : 6;

  return (
    <g>
      {highlightUpgrade && (
        <rect
          x={wx - 16}
          y="9"
          width="202"
          height="58"
          rx={rxFrame + 4}
          fill="#FDE047"
          fillOpacity="0.22"
          stroke="#FDE047"
          strokeWidth="3"
        />
      )}
      {/* Carved Wood / Iron Shutters */}
      <rect x={wx - 13} y="18" width="13" height="44" rx="4" fill={worldTheme.shutterDark} />
      <rect x={wx - 13} y="18" width="13" height="36" rx="4" fill={worldTheme.shutterLight} />
      <rect x={wx - 10} y="24" width="7" height="3" rx="1.5" fill={worldTheme.shutterDark} fillOpacity="0.4" />
      <rect x={wx - 10} y="32" width="7" height="3" rx="1.5" fill={worldTheme.shutterDark} fillOpacity="0.4" />

      <rect x={wx + 170} y="18" width="13" height="44" rx="4" fill={worldTheme.shutterDark} />
      <rect x={wx + 170} y="18" width="13" height="36" rx="4" fill={worldTheme.shutterLight} />
      <rect x={wx + 173} y="24" width="7" height="3" rx="1.5" fill={worldTheme.shutterDark} fillOpacity="0.4" />
      <rect x={wx + 173} y="32" width="7" height="3" rx="1.5" fill={worldTheme.shutterDark} fillOpacity="0.4" />

      {/* Outer Frame */}
      <rect x={wx} y="14" width="170" height="48" rx={rxFrame} fill={worldTheme.windowFrame} />
      {/* Sky Glass */}
      <rect x={wx + 6} y="19" width="158" height="34" rx={rxGlass} fill="url(#windowSkyGrad)" />

      {/* World-Specific Glass Interior Detail */}
      {style === 'starry' && (
        <g fill="#FEF08A">
          <circle cx={wx + 28} cy="28" r="1.8" />
          <circle cx={wx + 64} cy="25" r="1.4" />
          <circle cx={wx + 115} cy="31" r="1.9" />
          <circle cx={wx + 146} cy="27" r="1.5" />
          <path d={`M ${wx + 44} 33 A 6 6 0 1 0 ${wx + 52} 41 A 4.8 4.8 0 1 1 ${wx + 44} 33 Z`} fill="#FDE68A" />
        </g>
      )}
      {style === 'stained' && (
        <g fillOpacity="0.52">
          <rect x={wx + 8} y="20" width="34" height="32" fill="#F472B6" />
          <rect x={wx + 128} y="20" width="34" height="32" fill="#C084FC" />
          <circle cx={wx + 85} cy="36" r="13" fill="#FDE047" />
          <circle cx={wx + 85} cy="36" r="6" fill="#FB7185" />
        </g>
      )}
      {style === 'clockwork' && (
        <g stroke="#B45309" strokeWidth="2" fill="none" opacity="0.6">
          <circle cx={wx + 42} cy="36" r="11" />
          <circle cx={wx + 42} cy="36" r="4" />
          <circle cx={wx + 128} cy="36" r="11" />
          <circle cx={wx + 128} cy="36" r="4" />
        </g>
      )}
      {style === 'greenhouse' && (
        <g stroke="#14532D" strokeOpacity="0.45" strokeWidth="1.6" fill="none">
          <path d={`M ${wx + 32} 53 L ${wx + 32} 19 M ${wx + 58} 53 L ${wx + 58} 19 M ${wx + 112} 53 L ${wx + 112} 19 M ${wx + 138} 53 L ${wx + 138} 19`} />
        </g>
      )}

      {/* Sunlit Diagonal Glass Sheen */}
      <polygon
        points={`${wx + 14},22 ${wx + 48},22 ${wx + 32},50 ${wx + 8},50`}
        fill="#FFFFFF"
        fillOpacity="0.32"
      />
      <polygon
        points={`${wx + 56},22 ${wx + 72},22 ${wx + 56},50 ${wx + 40},50`}
        fill="#FFFFFF"
        fillOpacity="0.18"
      />

      {/* Center Mullion & Loft Transom Grid */}
      <rect x={wx + 82} y="19" width="6" height="34" fill={worldTheme.windowFrame} />
      {style === 'loft' && (
        <>
          <rect x={wx + 42} y="19" width="4" height="34" fill={worldTheme.windowFrame} />
          <rect x={wx + 124} y="19" width="4" height="34" fill={worldTheme.windowFrame} />
          <rect x={wx + 6} y="34" width="158" height="4" fill={worldTheme.windowFrame} />
        </>
      )}

      {/* Lv 5+ World-Specific Architectural Window Upgrade */}
      {isDecorUpgraded && (
        <g>
          {/* Decorative Brass Finial / Canopy Rail Above Window */}
          <rect x={wx - 4} y="11" width="178" height="5" rx="2.5" fill={worldTheme.passAccent} />
          {/* World-Distinct Balcony / Arch / Drape Ornament */}
          {style === 'arched' || style === 'café' ? (
            <g stroke={worldTheme.windowFrame} strokeWidth="2" fill="none">
              <line x1={wx + 12} y1="45" x2={wx + 158} y2="45" />
              {[24, 42, 60, 78, 96, 114, 132, 148].map((bx) => (
                <line key={bx} x1={wx + bx} y1="45" x2={wx + bx} y2="54" />
              ))}
            </g>
          ) : style === 'starry' ? (
            <g>
              <path d={`M ${wx + 6} 19 Q ${wx + 45} 31 ${wx + 85} 19 Q ${wx + 125} 31 ${wx + 164} 19 L ${wx + 164} 16 L ${wx + 6} 16 Z`} fill="#7F1D1D" />
              <circle cx={wx + 85} cy="23" r="3.5" fill="#FDE047" />
            </g>
          ) : (
            <g>
              <path d={`M ${wx + 18} 54 Q ${wx + 24} 64 ${wx + 32} 66`} fill="none" stroke={worldTheme.leafMid} strokeWidth="2.4" strokeLinecap="round" />
              <path d={`M ${wx + 152} 54 Q ${wx + 146} 64 ${wx + 138} 66`} fill="none" stroke={worldTheme.leafMid} strokeWidth="2.4" strokeLinecap="round" />
              <circle cx={wx + 32} cy="66" r="2.8" fill={worldTheme.berryA} />
              <circle cx={wx + 138} cy="66" r="2.8" fill={worldTheme.berryB} />
            </g>
          )}
        </g>
      )}

      {/* Detailed Window Flower Box with Blossoms & Leaves */}
      <rect x={wx + 12} y="50" width="146" height="12" rx="4" fill={worldTheme.flowerBoxDark} />
      <rect x={wx + 12} y="48" width="146" height="7" rx="3" fill={worldTheme.flowerBoxLight} />
      {[32, 58, 85, 112, 138].map((fx, fIdx) => (
        <g key={fIdx} transform={`translate(${wx + fx}, 48)`}>
          <path d="M -6 0 Q -8 -7 0 -5 Q 8 -7 6 0 Z" fill={fIdx % 2 === 0 ? worldTheme.leafDark : worldTheme.leafMid} />
          <path d="M -4 -1 Q 0 -9 4 -1 Z" fill={worldTheme.leafLight} />
          <circle cx="0" cy="-5.2" r="2.6" fill={fIdx % 2 === 0 ? worldTheme.berryA : worldTheme.berryB} />
          <circle cx="0" cy="-5.2" r="1" fill="#FFFDF7" />
        </g>
      ))}
    </g>
  );
};

/**
 * Handcrafted Multi-Layered Botanical Planters for all Worlds (+ Lv 5+ Ornate Pots & Extra Blooms)
 */
export const WorldPlanterArtSVG: React.FC<{
  x: number;
  y: number;
  worldTheme: WorldThemePalette;
  isDecorUpgraded: boolean;
  highlightUpgrade?: boolean;
}> = ({ x, y, worldTheme, isDecorUpgraded, highlightUpgrade = false }) => {
  const style = worldTheme.plantStyle;

  return (
    <g transform={`translate(${x}, ${y}) scale(2.44)`} pointerEvents="none">
      {/* Golden Starting-Diff Highlight Aura When Decor Upgrades on Lv 5 */}
      {highlightUpgrade && (
        <ellipse
          cx="0"
          cy="1"
          rx="16.5"
          ry="19"
          fill="#FDE047"
          fillOpacity="0.28"
          stroke="#FDE047"
          strokeWidth="1.6"
        />
      )}
      {/* Directional 45° Warm Cast Shadow */}
      <ellipse
        cx="9"
        cy="21"
        rx="18.5"
        ry="7.6"
        transform="rotate(24 9 21)"
        fill="url(#amberCastShadowGrad)"
      />
      <ellipse cx="2" cy="18" rx="14.5" ry="5.6" fill="url(#softFloorEllipseShadow)" />

      {/* World-Crafted Planter Pot (Bonsai uses shallow ceramic tray; others use sculpted pots) */}
      {style === 'bonsai' ? (
        <g>
          <rect x="-12" y="13" width="4" height="4" rx="1.2" fill={worldTheme.potDark} />
          <rect x="8" y="13" width="4" height="4" rx="1.2" fill={worldTheme.potDark} />
          <path d="M -14 5 L -12 14 Q 0 16.5 12 14 L 14 5 Z" fill={worldTheme.potDark} />
          <rect x="-15" y="2" width="30" height="4.5" rx="2" fill={worldTheme.potRim} />
          <ellipse cx="0" cy="2" rx="12" ry="2.2" fill="#422618" />
          {isDecorUpgraded && (
            <rect x="-10" y="7.5" width="20" height="2" rx="1" fill="#FDE047" fillOpacity="0.65" />
          )}
        </g>
      ) : (
        <g>
          {/* Tapered Pot Body + Vertical Rib Shading */}
          <path d="M -9.2 4 L -7.4 17 Q 0 20.2 7.4 17 L 9.2 4 Z" fill={worldTheme.potDark} />
          <path d="M -5.5 4.5 L -4.4 17.5 L -1 18.2 L -1.5 4.5 Z" fill="#FFFFFF" fillOpacity="0.14" />
          {/* Rim Collar + Soil */}
          <rect x="-10.8" y="0" width="21.6" height="5.5" rx="2.6" fill={worldTheme.potRim} />
          <rect x="-8.5" y="0.9" width="10" height="1.5" rx="0.7" fill="#FFFFFF" fillOpacity="0.28" />
          <ellipse cx="0" cy="0" rx="8.6" ry="2.8" fill="#422618" />
          {/* Lv 5+ Glazed Decorative Ceramic Band + Foot Ring */}
          {isDecorUpgraded && (
            <>
              <path d="M -8.4 9.5 Q 0 11.8 8.4 9.5 L 8.1 12.2 Q 0 14.5 -8.1 12.2 Z" fill={worldTheme.carpetFringe} fillOpacity="0.72" />
              <ellipse cx="0" cy="18.2" rx="7.2" ry="2.2" fill={worldTheme.potRim} />
            </>
          )}
        </g>
      )}

      {/* World 1: Lush Layered Laurel & Rose Shrub */}
      {style === 'bush' && (
        <g>
          <path d="M -4 0 Q -14 -7 -11 -14 Q -4 -11 0 -2 Z" fill={worldTheme.leafDark} />
          <path d="M 4 0 Q 14 -7 11 -14 Q 4 -11 0 -2 Z" fill={worldTheme.leafDark} />
          <path d="M 0 1 C -11 -1 -12 -13 -4 -14 C -2 -18 2 -18 4 -14 C 12 -13 11 -1 0 1 Z" fill={worldTheme.leafMid} />
          <path d="M 0 -2 Q -8 -10 -4 -17 Q 0 -13 0 -2 Z" fill={worldTheme.leafLight} />
          <path d="M 0 -2 Q 8 -10 4 -17 Q 0 -13 0 -2 Z" fill={worldTheme.leafLight} />
          <path d="M -5 -4 Q -9 -9 -6 -12" stroke="#BBF7D0" strokeOpacity="0.45" strokeWidth="0.9" fill="none" />
          {[
            { bx: -5.5, by: -8, c: worldTheme.berryA },
            { bx: 5, by: -10, c: worldTheme.berryB },
            { bx: 0.5, by: -4.5, c: worldTheme.berryA },
          ].map((fl, i) => (
            <g key={i} transform={`translate(${fl.bx}, ${fl.by})`}>
              <circle cx="-1.2" cy="-0.8" r="1.4" fill={fl.c} />
              <circle cx="1.2" cy="-0.8" r="1.4" fill={fl.c} />
              <circle cx="0" cy="1.1" r="1.4" fill={fl.c} />
              <circle cx="0" cy="0" r="0.9" fill="#FFFDF7" />
            </g>
          ))}
          {isDecorUpgraded && (
            <g>
              <path d="M -8 2 Q -12 8 -9 13" fill="none" stroke={worldTheme.leafDark} strokeWidth="1.4" strokeLinecap="round" />
              <path d="M 8 2 Q 12 8 9 13" fill="none" stroke={worldTheme.leafDark} strokeWidth="1.4" strokeLinecap="round" />
              <circle cx="0" cy="-16.5" r="2.1" fill={worldTheme.berryB} />
              <circle cx="0" cy="-16.5" r="0.8" fill="#FFFDF7" />
            </g>
          )}
        </g>
      )}

      {/* World 2: Andaluz Gnarled Olive Tree */}
      {style === 'olive' && (
        <g>
          <path d="M -2.2 1 Q -2.5 -5 0 -9 Q 2.5 -5 2.2 1 Z" fill="#6D4C41" />
          <path d="M 0 -6 L -6 -11 M 0 -7 L 6 -11" stroke="#6D4C41" strokeWidth="2.2" strokeLinecap="round" />
          {[-7, -3.5, 0, 3.5, 7].map((lx, idx) => (
            <g key={idx} transform={`translate(${lx}, ${-12 - (idx % 2 === 1 ? 3 : 0)}) rotate(${lx * 5})`}>
              <path d="M 0 3 Q -3.6 -2 0 -7.5 Q 3.6 -2 0 3 Z" fill={idx % 2 === 0 ? worldTheme.leafDark : worldTheme.leafMid} />
              <path d="M 0 2 Q 1.6 -2 0 -6.5 Q -1.2 -2 0 2 Z" fill={worldTheme.leafLight} fillOpacity="0.65" />
            </g>
          ))}
          <ellipse cx="-4.5" cy="-9" rx="1.5" ry="2" fill={worldTheme.berryA} />
          <ellipse cx="4.8" cy="-10" rx="1.5" ry="2" fill={worldTheme.berryB} />
          {isDecorUpgraded && (
            <>
              <ellipse cx="0" cy="-15" rx="1.6" ry="2" fill={worldTheme.berryA} />
              <path d="M -8 2 Q -10 8 -7 12" fill="none" stroke={worldTheme.leafMid} strokeWidth="1.3" />
            </>
          )}
        </g>
      )}

      {/* World 3: Sculpted Spiral Versailles Topiary */}
      {style === 'topiary' && (
        <g>
          <rect x="-1.6" y="-17" width="3.2" height="18" rx="1.2" fill="#5D3A24" />
          <path d="M -8.5 -3 Q 0 -10 8.5 -3 Q 5 -0.5 -5 -0.5 Z" fill={worldTheme.leafDark} />
          <path d="M -6.8 -8.5 Q 0 -15.5 6.8 -8.5 Q 4 -6 -4 -6 Z" fill={worldTheme.leafMid} />
          <path d="M -4.8 -14 Q 0 -22 4.8 -14 Q 2.5 -11.5 -2.5 -11.5 Z" fill={worldTheme.leafLight} />
          <circle cx="0" cy="-21.5" r="1.8" fill={worldTheme.berryA} />
          {isDecorUpgraded && (
            <g fill={worldTheme.berryB}>
              <circle cx="-4.5" cy="-4" r="1.2" />
              <circle cx="4.2" cy="-9.5" r="1.2" />
              <circle cx="-2.2" cy="-15" r="1.1" />
            </g>
          )}
        </g>
      )}

      {/* World 4: Catalan Branched Citrus Tree with Oranges & Blossoms */}
      {style === 'citrus' && (
        <g>
          <path d="M -2 1 L -1.4 -9 L 1.4 -9 L 2 1 Z" fill="#6D2849" />
          <path d="M 0 -7 L -5.5 -11 M 0 -7 L 5.5 -11" stroke="#6D2849" strokeWidth="2" strokeLinecap="round" />
          <path d="M -9.5 -7 Q -12 -14 -4 -15 Q 0 -20 4 -15 Q 12 -14 9.5 -7 Q 4 -4 -4 -4 Z" fill={worldTheme.leafDark} />
          <path d="M -7 -9 Q -8 -15 0 -17 Q 8 -15 7 -9 Q 2 -6 -2 -6 Z" fill={worldTheme.leafMid} />
          <path d="M -4 -12 Q 0 -17 4 -12 Q 0 -9 -4 -12 Z" fill={worldTheme.leafLight} />
          <circle cx="-4.8" cy="-9.5" r="2.3" fill={worldTheme.berryA} />
          <circle cx="-5.4" cy="-10.2" r="0.7" fill="#FFFDF7" fillOpacity="0.6" />
          <circle cx="4.8" cy="-9.2" r="2.2" fill={worldTheme.berryB} />
          <circle cx="0.2" cy="-14" r="2.1" fill={worldTheme.berryA} />
          {isDecorUpgraded && (
            <g fill="#FFFDF7">
              <circle cx="-1.5" cy="-7.5" r="1.3" />
              <circle cx="3" cy="-13.5" r="1.2" />
              <circle cx="-6" cy="-13" r="1.1" />
            </g>
          )}
        </g>
      )}

      {/* World 5: Coastal Feathered Frond Palm */}
      {style === 'palm' && (
        <g>
          <path d="M -2 1 Q -1 -5 0.5 -11" fill="none" stroke="#854D27" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M 0 -10 Q -10 -15 -14 -5 Q -8 -10 0 -8 Z" fill={worldTheme.leafDark} />
          <path d="M 0 -10 Q 10 -15 14 -5 Q 8 -10 0 -8 Z" fill={worldTheme.leafDark} />
          <path d="M 0 -10 Q -9 -20 -12 -13 Q -6 -14 0 -10 Z" fill={worldTheme.leafMid} />
          <path d="M 0 -10 Q 9 -20 12 -13 Q 6 -14 0 -10 Z" fill={worldTheme.leafMid} />
          <path d="M 0 -10 Q -4 -22 0 -22 Q 4 -22 0 -10 Z" fill={worldTheme.leafLight} />
          <circle cx="-1.8" cy="-8.5" r="1.8" fill="#5D3A24" />
          <circle cx="1.8" cy="-8.5" r="1.8" fill="#78350F" />
          {isDecorUpgraded && (
            <>
              <circle cx="0" cy="-6.8" r="1.8" fill="#854D27" />
              <circle cx="-4" cy="-13.5" r="1.4" fill={worldTheme.berryA} />
              <circle cx="4.5" cy="-13" r="1.4" fill={worldTheme.berryB} />
            </>
          )}
        </g>
      )}

      {/* World 6: Split-Leaf Fenestrated Monstera */}
      {style === 'monstera' && (
        <g>
          <path d="M 0 1 Q -4 -5 -6 -10 M 0 1 Q 4 -5 6 -10 M 0 1 L 0 -14" stroke={worldTheme.leafDark} strokeWidth="1.8" strokeLinecap="round" fill="none" />
          <path d="M -6 -5 C -12 -7 -13 -13 -6 -15 C -2 -13 -1 -7 -6 -5 Z" fill={worldTheme.leafDark} />
          <line x1="-10.5" y1="-10.5" x2="-7" y2="-10" stroke={worldTheme.potRim} strokeWidth="1.1" />
          <path d="M 6 -5 C 12 -7 13 -13 6 -15 C 2 -13 1 -7 6 -5 Z" fill={worldTheme.leafMid} />
          <line x1="10.5" y1="-10.5" x2="7" y2="-10" stroke={worldTheme.potRim} strokeWidth="1.1" />
          <path d="M 0 -7 C -8 -10 -8 -19 0 -21 C 8 -19 8 -10 0 -7 Z" fill={worldTheme.leafLight} />
          <line x1="0" y1="-8.5" x2="0" y2="-19" stroke="#DCFCE7" strokeWidth="1.1" strokeLinecap="round" />
          <line x1="-5" y1="-14" x2="-1.5" y2="-13" stroke={worldTheme.leafDark} strokeWidth="1.2" strokeLinecap="round" />
          <line x1="5" y1="-14" x2="1.5" y2="-13" stroke={worldTheme.leafDark} strokeWidth="1.2" strokeLinecap="round" />
          {isDecorUpgraded && (
            <>
              <circle cx="0" cy="-11" r="1.8" fill={worldTheme.berryA} />
              <circle cx="-5.5" cy="-12" r="1.4" fill={worldTheme.berryB} />
            </>
          )}
        </g>
      )}

      {/* World 7: Botanical Hibiscus with Trumpet Blossoms */}
      {style === 'hibiscus' && (
        <g>
          <path d="M -5 0 Q -12 -8 -8 -15 Q -2 -10 0 -1 Z" fill={worldTheme.leafDark} />
          <path d="M 5 0 Q 12 -8 8 -15 Q 2 -10 0 -1 Z" fill={worldTheme.leafMid} />
          <path d="M 0 -1 Q -6 -13 0 -19 Q 6 -13 0 -1 Z" fill={worldTheme.leafLight} />
          {[
            { fx: -5.5, fy: -11.5, c: worldTheme.berryA },
            { fx: 5.5, fy: -10.5, c: worldTheme.berryB },
            ...(isDecorUpgraded ? [{ fx: 0, fy: -17, c: worldTheme.berryA }] : []),
          ].map((fl, i) => (
            <g key={i} transform={`translate(${fl.fx}, ${fl.fy})`}>
              <circle cx="-2" cy="-1.5" r="2.1" fill={fl.c} />
              <circle cx="2" cy="-1.5" r="2.1" fill={fl.c} />
              <circle cx="-2.2" cy="1.4" r="2" fill={fl.c} />
              <circle cx="2.2" cy="1.4" r="2" fill={fl.c} />
              <circle cx="0" cy="2.3" r="2" fill={fl.c} />
              <circle cx="0" cy="0" r="1.3" fill="#9F1239" />
              <line x1="0" y1="0" x2="2.2" y2="-2.4" stroke="#FDE047" strokeWidth="1.1" strokeLinecap="round" />
              <circle cx="2.4" cy="-2.6" r="0.8" fill="#FEF08A" />
            </g>
          ))}
        </g>
      )}

      {/* World 8: Gala Sculpted Cloud Bonsai */}
      {style === 'bonsai' && (
        <g>
          <path
            d="M -2 3 C -5 -3 5 -7 1.5 -14"
            fill="none"
            stroke="#5D3A24"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path d="M -2 -4 L -8 -7 M 1 -8 L 7.5 -10" stroke="#5D3A24" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M -13 -6 Q -13 -11 -7 -11 Q -1 -11 -2 -6 Z" fill={worldTheme.leafDark} />
          <path d="M 1 -9 Q 2 -14 8 -14 Q 13 -14 12 -9 Z" fill={worldTheme.leafMid} />
          <path d="M -6 -13 Q -5 -19 2 -19 Q 8 -19 7 -13 Z" fill={worldTheme.leafLight} />
          <path d="M -3 -15.5 Q 1.5 -18.5 5 -15.5" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="1" fill="none" />
          <circle cx="-8" cy="-8.5" r="1.5" fill={worldTheme.berryA} />
          <circle cx="8" cy="-11.5" r="1.5" fill={worldTheme.berryB} />
          {isDecorUpgraded && (
            <>
              <circle cx="1.5" cy="-16.5" r="1.7" fill={worldTheme.berryA} />
              <circle cx="-3" cy="-15" r="1.2" fill="#FEF08A" />
            </>
          )}
        </g>
      )}
    </g>
  );
};
