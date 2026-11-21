import React from 'react';
import { WorldThemePalette } from '../../data/worldThemes';

/**
 * World-Specific Architectural Dining Floors (Distinct Base & Lv 7+ Upgraded Designs)
 * Eliminates mandatory uniform checkerboards; introduces hardwood planks, hexes, flagstones,
 * diamond marble, herringbone parquet, terrazzo, and centerpiece dining carpets.
 */
export const DiningFloorArtSVG: React.FC<{
  worldTheme: WorldThemePalette;
  isFloorUpgraded: boolean;
  perspectiveTiles: Array<{ points: string; alt: boolean }>;
  highlightUpgrade?: boolean;
}> = React.memo(({ worldTheme, isFloorUpgraded, perspectiveTiles, highlightUpgrade = false }) => {
  const w = worldTheme.worldNumber;

  const renderBaseOrUpgraded = () => {
    // EXPERIMENTAL THEMES (worldNumber === 0): use exact theme palette tiles & medallion rug
    if (w === 0) {
      return (
        <g>
          {perspectiveTiles.map((tile, tIdx) => (
            <polygon
              key={`dt-exp-${tIdx}`}
              points={tile.points}
              fill={tile.alt ? worldTheme.floorTileA : worldTheme.floorTileB}
            />
          ))}
          {isFloorUpgraded && (
            <g transform="translate(670, 405)" pointerEvents="none">
              <ellipse cx="6" cy="10" rx="284" ry="188" fill="#1A0A14" fillOpacity="0.22" />
              <ellipse cx="0" cy="0" rx="280" ry="186" fill={worldTheme.carpetBorder} />
              <ellipse
                cx="0"
                cy="0"
                rx="266"
                ry="175"
                fill="none"
                stroke={worldTheme.carpetFringe}
                strokeOpacity="0.52"
                strokeWidth="3.5"
                strokeDasharray="10 6"
              />
              <ellipse cx="0" cy="0" rx="246" ry="160" fill={worldTheme.carpetOuter} />
              <ellipse
                cx="0"
                cy="0"
                rx="226"
                ry="145"
                fill="none"
                stroke={worldTheme.carpetFringe}
                strokeOpacity="0.45"
                strokeWidth="2.5"
              />
              <ellipse cx="0" cy="0" rx="92" ry="60" fill={worldTheme.carpetInner} />
              <circle cx="0" cy="0" r="18" fill={worldTheme.passAccent} fillOpacity="0.48" />
            </g>
          )}
        </g>
      );
    }

    // WORLD 1: Terracotta Morning Café
    if (w === 1) {
      if (!isFloorUpgraded) {
        return (
          <g>
            {perspectiveTiles.map((tile, tIdx) => (
              <polygon
                key={`dt-${tIdx}`}
                points={tile.points}
                fill={tile.alt ? worldTheme.floorTileA : worldTheme.floorTileB}
              />
            ))}
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w1-diamond-floor" width="76" height="56" patternUnits="userSpaceOnUse">
              <rect width="76" height="56" fill="#FBC04E" />
              <polygon points="38,0 76,28 38,56 0,28" fill="#EE9A2E" />
              <polygon
                points="38,6 68,28 38,50 8,28"
                fill="none"
                stroke="#FFF7D6"
                strokeOpacity="0.28"
                strokeWidth="1.4"
              />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w1-diamond-floor)" />
          {/* Grand Central Braided Jute & Terracotta Bistro Medallion Rug */}
          <g transform="translate(670, 405)" pointerEvents="none">
            <ellipse cx="6" cy="10" rx="290" ry="194" fill="#3B1506" fillOpacity="0.18" />
            <ellipse cx="0" cy="0" rx="288" ry="192" fill="#E8D8C0" />
            <ellipse
              cx="0"
              cy="0"
              rx="276"
              ry="182"
              fill="none"
              stroke="#B86214"
              strokeOpacity="0.45"
              strokeWidth="4"
              strokeDasharray="10 6"
            />
            <ellipse cx="0" cy="0" rx="254" ry="166" fill="#8C4853" />
            <ellipse
              cx="0"
              cy="0"
              rx="236"
              ry="152"
              fill="none"
              stroke="#FDE68A"
              strokeOpacity="0.45"
              strokeWidth="2.5"
            />
            <ellipse cx="0" cy="0" rx="92" ry="60" fill="#7A3E48" />
            <ellipse
              cx="0"
              cy="0"
              rx="82"
              ry="52"
              fill="none"
              stroke="#FDE68A"
              strokeOpacity="0.5"
              strokeWidth="2"
              strokeDasharray="6 5"
            />
            <circle cx="0" cy="0" r="18" fill="#F7BA55" fillOpacity="0.4" />
          </g>
        </g>
      );
    }

    // WORLD 2: Patio Andaluz Courtyard
    if (w === 2) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w2-sandstone-base" width="112" height="60" patternUnits="userSpaceOnUse">
                <rect width="112" height="60" fill="#F3DCBE" />
                <rect x="2" y="2" width="52" height="26" rx="3" fill="#E59F71" fillOpacity="0.72" />
                <rect x="58" y="2" width="52" height="26" rx="3" fill="#ECBC96" fillOpacity="0.88" />
                <rect x="-26" y="32" width="52" height="26" rx="3" fill="#ECBC96" fillOpacity="0.88" />
                <rect x="30" y="32" width="52" height="26" rx="3" fill="#E59F71" fillOpacity="0.65" />
                <rect x="86" y="32" width="52" height="26" rx="3" fill="#E59F71" fillOpacity="0.72" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w2-sandstone-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w2-azulejo-courtyard" width="84" height="68" patternUnits="userSpaceOnUse">
              <rect width="84" height="68" fill="#F6E6D0" />
              <g transform="translate(42, 34)">
                <rect x="-14" y="-14" width="28" height="28" rx="2" fill="#2563EB" fillOpacity="0.45" />
                <rect
                  x="-14"
                  y="-14"
                  width="28"
                  height="28"
                  rx="2"
                  transform="rotate(45)"
                  fill="#1D4ED8"
                  fillOpacity="0.42"
                />
                <circle cx="0" cy="0" r="6.5" fill="#FEF3C7" />
                <circle cx="0" cy="0" r="2.8" fill="#F59E0B" />
              </g>
              <path d="M 0 0 L 84 0 M 0 0 L 0 68" stroke="#93C5FD" strokeOpacity="0.42" strokeWidth="1.6" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w2-azulejo-courtyard)" />
          {/* Courtyard Recessed Mosaic Center Carpet Frame */}
          <g transform="translate(670, 405)" pointerEvents="none">
            <rect x="-295" y="-195" width="590" height="390" rx="32" fill="#1E3A8A" fillOpacity="0.2" />
            <rect x="-290" y="-190" width="580" height="380" rx="28" fill="#2563EB" />
            <rect
              x="-274"
              y="-174"
              width="548"
              height="348"
              rx="20"
              fill="#E59F71"
              stroke="#FEF3C7"
              strokeWidth="4"
            />
            <rect
              x="-256"
              y="-156"
              width="512"
              height="312"
              rx="14"
              fill="#F6E6D0"
              fillOpacity="0.72"
            />
            <g fill="#2563EB" fillOpacity="0.32">
              <rect x="-26" y="-26" width="52" height="52" />
              <rect x="-26" y="-26" width="52" height="52" transform="rotate(45)" />
            </g>
          </g>
        </g>
      );
    }

    // WORLD 3: Madrid Clockwork Brasserie
    if (w === 3) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w3-oak-planks" width="160" height="60" patternUnits="userSpaceOnUse">
                <rect width="160" height="60" fill="#D59553" />
                <rect x="0" y="1" width="108" height="27" fill="#C88644" />
                <rect x="110" y="1" width="48" height="27" fill="#DDA464" />
                <rect x="0" y="31" width="58" height="27" fill="#DDA464" />
                <rect x="60" y="31" width="98" height="27" fill="#BF7C3C" />
                <line x1="0" y1="29" x2="160" y2="29" stroke="#854D27" strokeOpacity="0.42" strokeWidth="2" />
                <line x1="0" y1="59" x2="160" y2="59" stroke="#854D27" strokeOpacity="0.42" strokeWidth="2" />
                <line x1="109" y1="0" x2="109" y2="29" stroke="#854D27" strokeOpacity="0.42" strokeWidth="2" />
                <line x1="59" y1="29" x2="59" y2="59" stroke="#854D27" strokeOpacity="0.42" strokeWidth="2" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w3-oak-planks)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w3-chevron-parquet" width="84" height="64" patternUnits="userSpaceOnUse">
              <rect width="84" height="64" fill="#D99A58" />
              <polygon points="0,0 42,20 42,40 0,20" fill="#C27D3A" />
              <polygon points="42,20 84,0 84,20 42,40" fill="#E5AF72" />
              <polygon points="0,32 42,52 42,72 0,52" fill="#B97535" />
              <polygon points="42,52 84,32 84,52 42,72" fill="#DFAA6D" />
              <line x1="42" y1="0" x2="42" y2="64" stroke="#78350F" strokeOpacity="0.35" strokeWidth="1.6" />
              <circle cx="42" cy="20" r="1.8" fill="#FCD34D" fillOpacity="0.65" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w3-chevron-parquet)" />
          {/* Grand Parisian Octagonal-Corner Crimson & Gold Bistro Carpet */}
          <g transform="translate(670, 405)" pointerEvents="none">
            <polygon
              points="-270,-185 270,-185 305,-150 305,150 270,185 -270,185 -305,150 -305,-150"
              fill="#3B1506"
              fillOpacity="0.24"
              transform="translate(5, 7)"
            />
            <polygon
              points="-270,-185 270,-185 305,-150 305,150 270,185 -270,185 -305,150 -305,-150"
              fill="#6B1D2B"
            />
            <polygon
              points="-258,-173 258,-173 291,-140 291,140 258,173 -258,173 -291,140 -291,-140"
              fill="#991B1B"
              stroke="#FCD34D"
              strokeOpacity="0.6"
              strokeWidth="2.4"
            />
            <polygon
              points="-242,-157 242,-157 273,-126 273,126 242,157 -242,157 -273,126 -273,-126"
              fill="none"
              stroke="#FCD34D"
              strokeOpacity="0.35"
              strokeWidth="1.4"
              strokeDasharray="8 6"
            />
            <circle cx="0" cy="0" r="46" fill="#7F1D1D" stroke="#FCD34D" strokeOpacity="0.45" strokeWidth="2" />
            <path d="M -30 0 L 30 0 M 0 -30 L 0 30" stroke="#FCD34D" strokeOpacity="0.4" strokeWidth="1.6" />
          </g>
        </g>
      );
    }

    // WORLD 4: Barcelona Market Velvet
    if (w === 4) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w4-hex-base" width="76" height="66" patternUnits="userSpaceOnUse">
                <rect width="76" height="66" fill="#FCE4D8" />
                <polygon
                  points="19,2 36,12 36,30 19,40 2,30 2,12"
                  fill="#F2B8B5"
                  stroke="#FFF9FB"
                  strokeOpacity="0.65"
                  strokeWidth="2"
                />
                <polygon
                  points="57,2 74,12 74,30 57,40 40,30 40,12"
                  fill="#E89B9E"
                  fillOpacity="0.68"
                  stroke="#FFF9FB"
                  strokeOpacity="0.65"
                  strokeWidth="2"
                />
                <polygon
                  points="38,35 55,45 55,63 38,73 21,63 21,45"
                  fill="#F7CBC7"
                  stroke="#FFF9FB"
                  strokeOpacity="0.65"
                  strokeWidth="2"
                />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w4-hex-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w4-scallop-fan" width="72" height="54" patternUnits="userSpaceOnUse">
              <rect width="72" height="54" fill="#FCE4D8" />
              <path d="M 0 54 A 36 27 0 0 1 72 54 Z" fill="#F2B8B5" stroke="#FFF9FB" strokeWidth="2.4" />
              <path d="M 10 54 A 26 19 0 0 1 62 54 Z" fill="#E89B9E" fillOpacity="0.55" />
              <path d="M -36 27 A 36 27 0 0 1 36 27 Z" fill="#F7CBC7" stroke="#FFF9FB" strokeWidth="2.4" />
              <path d="M 36 27 A 36 27 0 0 1 108 27 Z" fill="#F7CBC7" stroke="#FFF9FB" strokeWidth="2.4" />
              <circle cx="36" cy="40" r="2.8" fill="#FDE047" fillOpacity="0.7" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w4-scallop-fan)" />
          {/* Plush Circular Scalloped Orchid-Gold Velvet Center Rug */}
          <g transform="translate(670, 405)" pointerEvents="none">
            <ellipse cx="6" cy="9" rx="276" ry="188" fill="#500724" fillOpacity="0.2" />
            <ellipse cx="0" cy="0" rx="274" ry="186" fill="#B45309" />
            <ellipse cx="0" cy="0" rx="260" ry="174" fill="#D97706" />
            <ellipse
              cx="0"
              cy="0"
              rx="244"
              ry="162"
              fill="none"
              stroke="#FEF9C3"
              strokeOpacity="0.55"
              strokeWidth="4"
              strokeDasharray="6 8"
            />
            <ellipse cx="0" cy="0" rx="188" ry="122" fill="#9D174D" fillOpacity="0.88" />
            <ellipse
              cx="0"
              cy="0"
              rx="172"
              ry="110"
              fill="none"
              stroke="#FDE68A"
              strokeOpacity="0.48"
              strokeWidth="2"
            />
          </g>
        </g>
      );
    }

    // WORLD 5: Coastal Cantina Express
    if (w === 5) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w5-driftwood-base" width="120" height="140" patternUnits="userSpaceOnUse">
                <rect width="120" height="140" fill="#E5CFAA" />
                <rect x="1" y="0" width="38" height="92" fill="#EAD6B4" />
                <rect x="41" y="0" width="38" height="58" fill="#D9BF96" />
                <rect x="81" y="0" width="38" height="118" fill="#F0DFC2" />
                <rect x="1" y="94" width="38" height="46" fill="#DEC49A" />
                <rect x="41" y="60" width="38" height="80" fill="#EAD6B4" />
                <line x1="40" y1="0" x2="40" y2="140" stroke="#9A7D56" strokeOpacity="0.42" strokeWidth="2" />
                <line x1="80" y1="0" x2="80" y2="140" stroke="#9A7D56" strokeOpacity="0.42" strokeWidth="2" />
                <line x1="120" y1="0" x2="120" y2="140" stroke="#9A7D56" strokeOpacity="0.42" strokeWidth="2" />
                <circle cx="8" cy="14" r="1.5" fill="#7C5E3C" fillOpacity="0.45" />
                <circle cx="32" cy="14" r="1.5" fill="#7C5E3C" fillOpacity="0.45" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w5-driftwood-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern
              id="w5-deck-upgrade"
              width="120"
              height="52"
              patternUnits="userSpaceOnUse"
            >
              <rect width="120" height="52" fill="#E5CFAA" />
              <rect x="0" y="2" width="120" height="22" fill="#F3E4CA" />
              <rect x="0" y="28" width="120" height="22" fill="#D8BE95" />
              <line x1="0" y1="26" x2="120" y2="26" stroke="#9A7D56" strokeOpacity="0.52" strokeWidth="1.8" />
              <line x1="56" y1="0" x2="56" y2="26" stroke="#9A7D56" strokeOpacity="0.45" strokeWidth="1.8" />
              <line x1="104" y1="26" x2="104" y2="52" stroke="#9A7D56" strokeOpacity="0.45" strokeWidth="1.8" />
              <circle cx="62" cy="13" r="1.6" fill="#0E7490" fillOpacity="0.45" />
            </pattern>
            <clipPath id="w5-deck-upgrade-clip">
              <rect x="0" y="70" width="1200" height="740" />
            </clipPath>
          </defs>
          <g clipPath="url(#w5-deck-upgrade-clip)">
            <g transform="rotate(-14, 600, 440)">
              <rect x="-320" y="-220" width="1840" height="1320" fill="url(#w5-deck-upgrade)" />
            </g>
          </g>
          {/* Grand Woven Coastal Striped Dhurrie Rug in Center */}
          <g transform="translate(670, 405)" pointerEvents="none">
            <rect x="-276" y="-176" width="560" height="360" rx="22" fill="#0F1E2E" fillOpacity="0.18" />
            <rect x="-280" y="-180" width="560" height="360" rx="22" fill="#FFFBEB" />
            <rect x="-266" y="-166" width="532" height="332" rx="16" fill="#0E7490" />
            {[-120, -60, 0, 60, 120].map((sy, idx) => (
              <rect
                key={idx}
                x="-266"
                y={sy - 14}
                width="532"
                height="28"
                fill={idx % 2 === 0 ? '#E11D48' : '#F3E4CA'}
                fillOpacity={idx % 2 === 0 ? 0.72 : 0.45}
              />
            ))}
            <circle cx="0" cy="0" r="44" fill="#FFFBEB" fillOpacity="0.88" />
            <path d="M 0 -30 L 8 -8 L 30 0 L 8 8 L 0 30 L -8 8 L -30 0 L -8 -8 Z" fill="#0E7490" />
          </g>
        </g>
      );
    }

    // WORLD 6: Downtown Studio & Tapas
    if (w === 6) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w6-concrete-base" width="144" height="96" patternUnits="userSpaceOnUse">
                <rect width="144" height="96" fill="#D5C4B4" />
                <line x1="0" y1="48" x2="144" y2="48" stroke="#A69382" strokeOpacity="0.32" strokeWidth="1.4" />
                <line x1="72" y1="0" x2="72" y2="96" stroke="#A69382" strokeOpacity="0.28" strokeWidth="1.4" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w6-concrete-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w6-concrete-up" width="152" height="100" patternUnits="userSpaceOnUse">
              <rect width="152" height="100" fill="#CEB9A6" />
              <rect x="2" y="2" width="72" height="46" rx="2" fill="#E4D5C5" />
              <rect x="78" y="2" width="72" height="46" rx="2" fill="#D4C0AE" />
              <rect x="-34" y="52" width="72" height="46" rx="2" fill="#D4C0AE" />
              <rect x="42" y="52" width="72" height="46" rx="2" fill="#E7D8C9" />
              <rect x="118" y="52" width="72" height="46" rx="2" fill="#DBC8B6" />
              {/* Elevated Brass Architectural Divider Inlays + Subtle Mineral Flecks */}
              <line x1="0" y1="50" x2="152" y2="50" stroke="#D97706" strokeOpacity="0.48" strokeWidth="1.8" />
              <line x1="76" y1="0" x2="76" y2="50" stroke="#D97706" strokeOpacity="0.38" strokeWidth="1.4" />
              <line x1="40" y1="50" x2="40" y2="100" stroke="#D97706" strokeOpacity="0.38" strokeWidth="1.4" />
              <line x1="116" y1="50" x2="116" y2="100" stroke="#D97706" strokeOpacity="0.38" strokeWidth="1.4" />
              <circle cx="24" cy="20" r="1.8" fill="#0F766E" fillOpacity="0.35" />
              <circle cx="114" cy="28" r="2.1" fill="#3F3F46" fillOpacity="0.28" />
              <circle cx="78" cy="76" r="1.9" fill="#0F766E" fillOpacity="0.32" />
              <circle cx="16" cy="74" r="1.6" fill="#B45309" fillOpacity="0.3" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w6-concrete-up)" />
          {/* Organic Mid-Century Modernist Kidney Studio Carpet */}
          <g transform="translate(670, 405)" pointerEvents="none">
            <path
              d="M -255 -95 C -275 -175 -135 -195 0 -175 C 145 -155 290 -180 285 -65 C 280 50 265 180 120 185 C -25 190 -90 140 -195 160 C -285 178 -235 -15 -255 -95 Z"
              fill="#19161D"
              fillOpacity="0.2"
              transform="translate(6, 8)"
            />
            <path
              d="M -255 -95 C -275 -175 -135 -195 0 -175 C 145 -155 290 -180 285 -65 C 280 50 265 180 120 185 C -25 190 -90 140 -195 160 C -285 178 -235 -15 -255 -95 Z"
              fill="#0F766E"
            />
            <ellipse cx="-85" cy="-40" rx="115" ry="74" fill="#14B8A6" fillOpacity="0.6" />
            <circle cx="120" cy="35" r="78" fill="#E4D4C3" fillOpacity="0.42" />
            <rect x="-40" y="-12" width="190" height="22" rx="11" fill="#FDE68A" fillOpacity="0.48" />
          </g>
        </g>
      );
    }

    // WORLD 7: Botanical Invernadero
    if (w === 7) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w7-limestone-base" width="108" height="84" patternUnits="userSpaceOnUse">
                <rect width="108" height="84" fill="#B5C39A" />
                <rect x="2" y="2" width="50" height="38" rx="3" fill="#E7ECD6" />
                <rect x="56" y="2" width="50" height="38" rx="3" fill="#DDE4CA" />
                <rect x="-25" y="44" width="50" height="38" rx="3" fill="#DDE4CA" />
                <rect x="29" y="44" width="50" height="38" rx="3" fill="#E7ECD6" />
                <rect x="83" y="44" width="50" height="38" rx="3" fill="#DDE4CA" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w7-limestone-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w7-flagstone-up" width="136" height="104" patternUnits="userSpaceOnUse">
              <rect width="136" height="104" fill="#8FA46D" />
              <path d="M 5 9 L 60 5 L 66 47 L 8 52 Z" fill="#F4F5E5" />
              <path d="M 71 6 L 131 12 L 126 56 L 72 47 Z" fill="#DDE4CA" />
              <path d="M 10 58 L 80 54 L 84 97 L 6 94 Z" fill="#E4E9D4" />
              <path d="M 90 61 L 132 64 L 129 99 L 91 96 Z" fill="#F4F5E5" />
              <path d="M 38 6 L 54 6 L 58 26 L 38 26 Z" fill="#E8ECD9" fillOpacity="0.5" />
              {/* Lush Moss Mortar Tufts & Garden Pebbles */}
              <ellipse cx="68" cy="51" rx="5.2" ry="3" fill="#4D7C0F" fillOpacity="0.58" />
              <ellipse cx="86" cy="59" rx="4.2" ry="2.4" fill="#65A30D" fillOpacity="0.48" />
              <circle cx="67" cy="24" r="2.2" fill="#4D7C0F" fillOpacity="0.46" />
              <circle cx="8" cy="55" r="2.4" fill="#65A30D" fillOpacity="0.45" />
              <circle cx="87" cy="84" r="2.1" fill="#A3B18A" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w7-flagstone-up)" />
          {/* Grand Oval Botanical Tapestry Carpet */}
          <g transform="translate(670, 405)" pointerEvents="none">
            <ellipse cx="6" cy="9" rx="294" ry="196" fill="#132018" fillOpacity="0.2" />
            <ellipse cx="0" cy="0" rx="292" ry="194" fill="#881337" />
            <ellipse cx="0" cy="0" rx="276" ry="180" fill="#BE185D" />
            <ellipse
              cx="0"
              cy="0"
              rx="258"
              ry="166"
              fill="none"
              stroke="#FCE7F3"
              strokeOpacity="0.58"
              strokeWidth="3"
              strokeDasharray="12 6"
            />
            <ellipse cx="0" cy="0" rx="188" ry="120" fill="#FCE7F3" fillOpacity="0.16" />
            <g fill="#FBCFE8" fillOpacity="0.34">
              <path d="M 0 -46 C 20 -24 20 0 0 0 C -20 0 -20 -24 0 -46 Z" />
              <path d="M 46 0 C 24 20 0 20 0 0 C 0 -20 24 -20 46 0 Z" />
              <path d="M 0 46 C -20 24 -20 0 0 0 C 20 0 20 24 0 46 Z" />
              <path d="M -46 0 C -24 -20 0 -20 0 0 C 0 20 -24 20 -46 0 Z" />
            </g>
          </g>
        </g>
      );
    }

    // WORLD 9: Amber Night-Market Plaza
    if (w === 9) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w9-cobble-base" width="84" height="64" patternUnits="userSpaceOnUse">
                <rect width="84" height="64" fill="#B5844E" />
                <rect x="2" y="2" width="38" height="28" rx="6" fill="#F2D8B3" />
                <rect x="44" y="2" width="38" height="28" rx="6" fill="#C79B63" />
                <rect x="20" y="34" width="42" height="28" rx="6" fill="#F2D8B3" />
                <rect x="-18" y="34" width="34" height="28" rx="6" fill="#C79B63" />
                <rect x="66" y="34" width="34" height="28" rx="6" fill="#C79B63" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w9-cobble-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w9-lantern-up" width="84" height="64" patternUnits="userSpaceOnUse">
              <rect width="84" height="64" fill="#A6743D" />
              <polygon points="42,2 82,32 42,62 2,32" fill="#F2D8B3" />
              <circle cx="42" cy="32" r="8" fill="#EA580C" fillOpacity="0.24" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w9-lantern-up)" />
          <g transform="translate(670, 405)" pointerEvents="none">
            <ellipse cx="6" cy="9" rx="292" ry="194" fill="#19130D" fillOpacity="0.22" />
            <ellipse cx="0" cy="0" rx="290" ry="192" fill="#7C2D12" />
            <ellipse cx="0" cy="0" rx="272" ry="178" fill="#C2410C" />
            <ellipse cx="0" cy="0" rx="250" ry="162" fill="none" stroke="#FDE68A" strokeOpacity="0.58" strokeWidth="3" strokeDasharray="10 6" />
            <circle cx="0" cy="0" r="34" fill="#F59E0B" fillOpacity="0.32" />
          </g>
        </g>
      );
    }

    // WORLD 10: Sierra Timber Chalet
    if (w === 10) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w10-plank-base" width="120" height="48" patternUnits="userSpaceOnUse">
                <rect width="120" height="48" fill="#9A6C42" />
                <rect x="1" y="1" width="118" height="22" rx="2" fill="#DFB992" />
                <rect x="1" y="25" width="58" height="22" rx="2" fill="#C89D72" />
                <rect x="61" y="25" width="58" height="22" rx="2" fill="#DFB992" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w10-plank-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w10-parquet-up" width="80" height="80" patternUnits="userSpaceOnUse">
              <rect width="80" height="80" fill="#B08256" />
              <rect x="2" y="2" width="36" height="36" fill="#DFB992" />
              <rect x="42" y="42" width="36" height="36" fill="#DFB992" />
              <path d="M 4 20 L 36 20 M 44 60 L 76 60" stroke="#785535" strokeOpacity="0.2" strokeWidth="1.5" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w10-parquet-up)" />
          <g transform="translate(670, 405)" pointerEvents="none">
            <rect x="-284" y="-184" width="568" height="368" rx="28" fill="#064E3B" />
            <rect x="-268" y="-168" width="536" height="336" rx="20" fill="#047857" stroke="#FEF3C7" strokeOpacity="0.6" strokeWidth="3" />
            <ellipse cx="0" cy="0" rx="88" ry="56" fill="#10B981" fillOpacity="0.28" />
          </g>
        </g>
      );
    }

    // WORLD 11: San Sebastián Harbor Terrace
    if (w === 11) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w11-terrazzo-base" width="76" height="76" patternUnits="userSpaceOnUse">
                <rect width="76" height="76" fill="#BCCCD8" />
                <rect x="2" y="2" width="72" height="72" rx="6" fill="#F1F6FA" />
                <polygon points="38,14 62,38 38,62 14,38" fill="#D9E4EC" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w11-terrazzo-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w11-compass-up" width="88" height="88" patternUnits="userSpaceOnUse">
              <rect width="88" height="88" fill="#D9E4EC" />
              <polygon points="44,4 84,44 44,84 4,44" fill="#F1F6FA" stroke="#93C5FD" strokeWidth="1.2" />
              <circle cx="44" cy="44" r="5" fill="#3B82F6" fillOpacity="0.25" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w11-compass-up)" />
          <g transform="translate(670, 405)" pointerEvents="none">
            <ellipse cx="0" cy="0" rx="288" ry="188" fill="#312E81" />
            <ellipse cx="0" cy="0" rx="270" ry="174" fill="#4338CA" />
            <ellipse cx="0" cy="0" rx="250" ry="158" fill="none" stroke="#E0E7FF" strokeOpacity="0.65" strokeWidth="3" strokeDasharray="12 6" />
          </g>
        </g>
      );
    }

    // WORLD 12: Gran Plaza Real Salón (and World 8 fallback)
    if (w === 12) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w12-plaza-base" width="88" height="68" patternUnits="userSpaceOnUse">
                <rect width="88" height="68" fill="#FFF8EB" />
                <polygon points="44,0 88,34 44,68 0,34" fill="#DAC6A4" />
                <circle cx="44" cy="34" r="4" fill="#C026D3" fillOpacity="0.18" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w12-plaza-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w12-imperial-up" width="88" height="68" patternUnits="userSpaceOnUse">
              <rect width="88" height="68" fill="#FFF8EB" />
              <polygon points="44,2 86,34 44,66 2,34" fill="#DAC6A4" stroke="#FACC15" strokeOpacity="0.55" strokeWidth="1.6" />
              <path d="M 44 21 L 47 31 L 57 34 L 47 37 L 44 47 L 41 37 L 31 34 L 41 31 Z" fill="#A21CAF" fillOpacity="0.35" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w12-imperial-up)" />
          <g transform="translate(670, 405)" pointerEvents="none">
            <rect x="-300" y="-195" width="600" height="390" rx="26" fill="#701A75" />
            <rect x="-284" y="-179" width="568" height="358" rx="18" fill="#A21CAF" stroke="#FEF08A" strokeOpacity="0.78" strokeWidth="3.5" />
            <path d="M 0 -54 L 14 -14 L 54 0 L 14 14 L 0 54 L -14 14 L -54 0 L -14 -14 Z" fill="#FEF08A" fillOpacity="0.4" />
          </g>
        </g>
      );
    }

    // WORLD 8: Gran Gala Rooftop Bistro
    if (!isFloorUpgraded) {
      return (
        <g>
          <defs>
            <pattern id="w8-marble-base" width="88" height="68" patternUnits="userSpaceOnUse">
              <rect width="88" height="68" fill="#F7EBD5" />
              <polygon points="44,0 88,34 44,68 0,34" fill="#DBC39B" />
              <path d="M 18 26 L 34 38 M 54 22 L 70 30" stroke="#FFFDF7" strokeOpacity="0.4" strokeWidth="1.2" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w8-marble-base)" />
        </g>
      );
    }

    return (
      <g>
        <defs>
          <pattern id="w8-gala-up" width="88" height="68" patternUnits="userSpaceOnUse">
            <rect width="88" height="68" fill="#F7EBD5" />
            <polygon
              points="44,2 86,34 44,66 2,34"
              fill="#D4B88C"
              stroke="#FACC15"
              strokeOpacity="0.48"
              strokeWidth="1.6"
            />
            <path
              d="M 44 21 L 47 31 L 57 34 L 47 37 L 44 47 L 41 37 L 31 34 L 41 31 Z"
              fill="#F59E0B"
              fillOpacity="0.52"
            />
            <circle cx="44" cy="34" r="2.4" fill="#FEF08A" />
          </pattern>
        </defs>
        <rect x="0" y="70" width="1200" height="740" fill="url(#w8-gala-up)" />
        {/* Grand Royal Gala Crimson & Bullion Banquet Center Carpet */}
        <g transform="translate(670, 405)" pointerEvents="none">
          <rect x="-296" y="-190" width="600" height="390" rx="26" fill="#120C1C" fillOpacity="0.25" />
          <rect x="-300" y="-195" width="600" height="390" rx="26" fill="#7F1D1D" />
          <rect
            x="-284"
            y="-179"
            width="568"
            height="358"
            rx="18"
            fill="#B91C1C"
            stroke="#FDE047"
            strokeOpacity="0.72"
            strokeWidth="3.5"
          />
          <rect
            x="-266"
            y="-161"
            width="532"
            height="322"
            rx="12"
            fill="none"
            stroke="#FDE047"
            strokeOpacity="0.4"
            strokeWidth="1.6"
            strokeDasharray="10 6"
          />
          <path
            d="M 0 -52 L 13 -13 L 52 0 L 13 13 L 0 52 L -13 13 L -52 0 L -13 -13 Z"
            fill="#FDE047"
            fillOpacity="0.34"
          />
        </g>
      </g>
    );
  };

  return (
    <g>
      {renderBaseOrUpgraded()}
      {/* N-1 -> N Starting Diff Golden Perimeter Flash When Floor Upgrades on Lv 7 */}
      {highlightUpgrade && (
        <g pointerEvents="none">
          <polygon
            points="41,78 1138,78 1151,794 20,794"
            fill="#FDE047"
            fillOpacity="0.12"
            stroke="#FDE047"
            strokeWidth="6"
          />
          <ellipse
            cx="670"
            cy="405"
            rx="295"
            ry="198"
            fill="none"
            stroke="#FEF08A"
            strokeWidth="4.5"
            strokeDasharray="14 8"
          />
        </g>
      )}
    </g>
  );
});
DiningFloorArtSVG.displayName = 'DiningFloorArtSVG';
