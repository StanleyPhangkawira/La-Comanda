import React from 'react';
import { WorldThemePalette } from '../../data/worldThemes';

/**
 * World-Specific Host Carpets — Custom Non-Rectangular Shapes, Textures & Lv 3+ Upgrades!
 * Shapes stay neatly in x: 10..214, y: 82..736 so bottom entrance door stays unobstructed.
 */
export const HostCarpetArtSVG: React.FC<{
  worldTheme: WorldThemePalette;
  isCarpetUpgraded: boolean;
  highlightUpgrade?: boolean;
}> = React.memo(({ worldTheme, isCarpetUpgraded, highlightUpgrade = false }) => {
  const w = worldTheme.worldNumber;
  const slotCenters = [184, 280, 376, 472, 568, 664];

  // Pick custom silhouette path per world (border path + inner path)
  const renderCarpetByWorld = () => {
    // WORLD 1 & Experimental Themes: Rounded Stadium-Pill Kilim Runner with Pinched Waist Notches & Corner Tassels
    if (w === 1 || w === 0) {
      const outerPath =
        'M 64 88 L 160 88 Q 204 88 206 132 L 204 242 Q 192 256 204 270 L 202 370 Q 190 384 202 398 L 200 498 Q 188 512 200 526 L 198 688 Q 196 728 154 728 L 58 728 Q 16 728 16 688 L 20 526 Q 32 512 20 498 L 22 398 Q 34 384 22 370 L 24 270 Q 36 256 24 242 L 22 132 Q 24 88 64 88 Z';
      return (
        <g>
          <defs>
            <clipPath id="carpetClip-1">
              <path d={outerPath} />
            </clipPath>
          </defs>
          <path d={outerPath} fill="#2B1106" fillOpacity="0.22" transform="translate(4, 5)" />
          <path d={outerPath} fill={worldTheme.carpetBorder} />
          <g clipPath="url(#carpetClip-1)">
            <rect x="26" y="96" width="172" height="624" rx="34" fill={worldTheme.carpetOuter} />
            <rect x="34" y="104" width="156" height="608" rx="28" fill={worldTheme.carpetInner} />
            {/* Woven herringbone weft stripes */}
            {Array.from({ length: 34 }, (_, i) => (
              <line
                key={i}
                x1="28"
                y1={108 + i * 18}
                x2="196"
                y2={116 + i * 18}
                stroke="#FFFDF7"
                strokeOpacity="0.06"
                strokeWidth="2"
              />
            ))}
            {isCarpetUpgraded && (
              <g>
                <rect
                  x="40"
                  y="110"
                  width="144"
                  height="596"
                  rx="24"
                  fill="none"
                  stroke="#FDE68A"
                  strokeOpacity="0.48"
                  strokeWidth="2.8"
                  strokeDasharray="10 5"
                />
                {slotCenters.map((cy, i) => (
                  <g key={i} transform={`translate(112, ${cy})`}>
                    <polygon points="0,-24 28,0 0,24 -28,0" fill="#F7BA55" fillOpacity="0.22" />
                    <polygon points="0,-12 14,0 0,12 -14,0" fill="#FDE68A" fillOpacity="0.28" />
                  </g>
                ))}
              </g>
            )}
          </g>
          {/* Braided Corner Tassels */}
          {[
            { tx: 34, ty: 94 },
            { tx: 192, ty: 94 },
            { tx: 28, ty: 722 },
            { tx: 186, ty: 722 },
          ].map((t, idx) => (
            <g key={idx} transform={`translate(${t.tx}, ${t.ty})`}>
              <circle cx="0" cy="0" r="5" fill={worldTheme.carpetFringe} />
              <circle cx="0" cy="0" r="2.2" fill={worldTheme.carpetBorder} />
            </g>
          ))}
          {highlightUpgrade && (
            <path d={outerPath} fill="none" stroke="#FDE047" strokeWidth="5" />
          )}
        </g>
      );
    }

    // WORLD 2: Scalloped Moorish Arch-Lobe Runner
    if (w === 2) {
      const lobePath =
        'M 112 80 Q 170 86 196 122 Q 214 164 202 204 Q 214 252 198 292 Q 214 342 198 386 Q 214 436 198 480 Q 214 530 198 574 Q 210 624 192 674 Q 168 722 112 730 Q 56 722 32 674 Q 14 624 26 574 Q 10 530 26 480 Q 10 436 26 386 Q 10 342 26 292 Q 10 252 22 204 Q 10 164 28 122 Q 54 86 112 80 Z';
      return (
        <g>
          <defs>
            <clipPath id="carpetClip-2">
              <path d={lobePath} />
            </clipPath>
          </defs>
          <path d={lobePath} fill="#0F172A" fillOpacity="0.24" transform="translate(4, 5)" />
          <path d={lobePath} fill={worldTheme.carpetBorder} />
          <g clipPath="url(#carpetClip-2)">
            <path d={lobePath} transform="translate(112, 405) scale(0.92, 0.96) translate(-112, -405)" fill={worldTheme.carpetOuter} />
            <path d={lobePath} transform="translate(112, 405) scale(0.84, 0.92) translate(-112, -405)" fill={worldTheme.carpetInner} />
            {isCarpetUpgraded && (
              <g>
                <path
                  d={lobePath}
                  transform="translate(112, 405) scale(0.86, 0.93) translate(-112, -405)"
                  fill="none"
                  stroke="#FEF3C7"
                  strokeOpacity="0.58"
                  strokeWidth="3"
                />
                {slotCenters.map((cy, i) => (
                  <g key={i} transform={`translate(112, ${cy})`} fill="#FEF3C7" fillOpacity="0.26">
                    <rect x="-15" y="-15" width="30" height="30" />
                    <rect x="-15" y="-15" width="30" height="30" transform="rotate(45)" />
                    <circle cx="0" cy="0" r="6" fill="#F59E0B" fillOpacity="0.45" />
                  </g>
                ))}
              </g>
            )}
          </g>
          {highlightUpgrade && (
            <path d={lobePath} fill="none" stroke="#FDE047" strokeWidth="5" />
          )}
        </g>
      );
    }

    // WORLD 3: Stepped Art-Deco Octagonal Velvet Runner + Brass Stair Rods
    if (w === 3) {
      const octPath =
        'M 48 86 L 176 86 L 204 114 L 204 236 L 194 246 L 194 268 L 204 278 L 204 366 L 194 376 L 194 398 L 204 408 L 204 496 L 194 506 L 194 528 L 204 538 L 200 698 L 172 728 L 44 728 L 16 698 L 18 538 L 28 528 L 28 506 L 18 496 L 18 408 L 28 398 L 28 376 L 18 366 L 18 278 L 28 268 L 28 246 L 18 236 L 20 114 Z';
      return (
        <g>
          <defs>
            <clipPath id="carpetClip-3">
              <path d={octPath} />
            </clipPath>
          </defs>
          <path d={octPath} fill="#140A05" fillOpacity="0.26" transform="translate(4, 5)" />
          <path d={octPath} fill={worldTheme.carpetBorder} />
          <g clipPath="url(#carpetClip-3)">
            <rect x="25" y="94" width="174" height="626" fill={worldTheme.carpetOuter} />
            <rect x="33" y="102" width="158" height="610" fill={worldTheme.carpetInner} />
            {/* Plush Velvet Sheen Vertical Bands */}
            <rect x="52" y="100" width="22" height="616" fill="#FFFFFF" fillOpacity="0.06" />
            <rect x="148" y="100" width="18" height="616" fill="#000000" fillOpacity="0.08" />
            {isCarpetUpgraded && (
              <g>
                <rect
                  x="39"
                  y="108"
                  width="146"
                  height="598"
                  fill="none"
                  stroke="#FCD34D"
                  strokeOpacity="0.54"
                  strokeWidth="2.4"
                />
                {slotCenters.map((cy, i) => (
                  <g key={i} transform={`translate(112, ${cy})`} stroke="#FCD34D" strokeOpacity="0.38" fill="none">
                    <circle cx="0" cy="0" r="18" strokeWidth="1.8" />
                    <path d="M -18 0 L 18 0 M 0 -18 L 0 18 M -13 -13 L 13 13 M -13 13 L 13 -13" strokeWidth="1.2" />
                  </g>
                ))}
              </g>
            )}
          </g>
          {/* Gleaming Brass Stair-Rod Divider Bars */}
          {[232, 328, 424, 520, 616].map((ry) => (
            <g key={ry} transform={`translate(112, ${ry})`}>
              <rect x="-86" y="-2.5" width="172" height="5" rx="2.5" fill="#B45309" />
              <rect x="-86" y="-3.5" width="172" height="3.6" rx="1.8" fill="#FDE047" />
              <circle cx="-86" cy="-1.5" r="4" fill="#FCD34D" />
              <circle cx="86" cy="-1.5" r="4" fill="#FCD34D" />
            </g>
          ))}
          {highlightUpgrade && (
            <path d={octPath} fill="none" stroke="#FDE047" strokeWidth="5" />
          )}
        </g>
      );
    }

    // WORLD 4: Linked Petal-Cloud Organic Curvy Velvet Runner
    if (w === 4) {
      const cloudPath =
        'M 112 84 C 175 84 206 112 204 166 C 202 214 186 238 186 258 C 186 278 206 300 204 334 C 202 368 186 382 186 398 C 186 414 206 436 204 470 C 202 504 186 518 186 534 C 186 550 206 574 202 622 C 198 686 172 728 112 728 C 52 728 24 686 20 622 C 16 574 36 550 36 534 C 36 518 20 504 18 470 C 16 436 36 414 36 398 C 36 382 20 368 18 334 C 16 300 36 278 36 258 C 36 238 20 214 18 166 C 16 112 49 84 112 84 Z';
      return (
        <g>
          <defs>
            <clipPath id="carpetClip-4">
              <path d={cloudPath} />
            </clipPath>
          </defs>
          <path d={cloudPath} fill="#271226" fillOpacity="0.24" transform="translate(4, 5)" />
          <path d={cloudPath} fill={worldTheme.carpetBorder} />
          <g clipPath="url(#carpetClip-4)">
            <path d={cloudPath} transform="translate(112, 406) scale(0.92, 0.96) translate(-112, -406)" fill={worldTheme.carpetOuter} />
            <path d={cloudPath} transform="translate(112, 406) scale(0.84, 0.92) translate(-112, -406)" fill={worldTheme.carpetInner} />
            {isCarpetUpgraded && (
              <g>
                <path
                  d={cloudPath}
                  transform="translate(112, 406) scale(0.85, 0.93) translate(-112, -406)"
                  fill="none"
                  stroke="#FEF9C3"
                  strokeOpacity="0.52"
                  strokeWidth="2.8"
                  strokeDasharray="6 6"
                />
                {slotCenters.map((cy, i) => (
                  <g key={i} transform={`translate(112, ${cy})`} fill="#FFF9FB" fillOpacity="0.28">
                    <circle cx="0" cy="-10" r="7" />
                    <circle cx="10" cy="0" r="7" />
                    <circle cx="0" cy="10" r="7" />
                    <circle cx="-10" cy="0" r="7" />
                    <circle cx="0" cy="0" r="4.5" fill="#FDE047" fillOpacity="0.52" />
                  </g>
                ))}
              </g>
            )}
          </g>
          {highlightUpgrade && (
            <path d={cloudPath} fill="none" stroke="#FDE047" strokeWidth="5" />
          )}
        </g>
      );
    }

    // WORLD 5: Coiled Hemp-Rope Oval Coastal Mat
    if (w === 5) {
      return (
        <g>
          <defs>
            <clipPath id="carpetClip-5">
              <rect x="22" y="92" width="180" height="630" rx="88" />
            </clipPath>
          </defs>
          {/* Soft Shadow */}
          <rect x="20" y="90" width="192" height="644" rx="94" fill="#0F1E2E" fillOpacity="0.22" />
          {/* Coiled Rope Outer Rim */}
          <rect x="14" y="84" width="196" height="646" rx="96" fill="#D5BA90" />
          <rect
            x="17"
            y="87"
            width="190"
            height="640"
            rx="93"
            fill="none"
            stroke="#9A7D56"
            strokeWidth="6"
            strokeDasharray="9 5"
          />
          <g clipPath="url(#carpetClip-5)">
            <rect x="22" y="92" width="180" height="630" rx="88" fill={worldTheme.carpetOuter} />
            <rect x="30" y="100" width="164" height="614" rx="80" fill={worldTheme.carpetInner} />
            {/* Horizontal Woven Reed-Mat Ribs */}
            {Array.from({ length: 42 }, (_, i) => (
              <line
                key={i}
                x1="24"
                y1={104 + i * 15}
                x2="200"
                y2={104 + i * 15}
                stroke="#FFFBEB"
                strokeOpacity="0.08"
                strokeWidth="2"
              />
            ))}
            {isCarpetUpgraded && (
              <g>
                {slotCenters.map((cy, i) => (
                  <g key={i} transform={`translate(112, ${cy})`}>
                    <rect x="-82" y="-12" width="164" height="6" fill="#FFFBEB" fillOpacity="0.32" />
                    <rect x="-82" y="6" width="164" height="6" fill="#FFFBEB" fillOpacity="0.32" />
                    <path
                      d="M -38 0 Q -18 -9 0 0 T 38 0"
                      fill="none"
                      stroke="#FFFBEB"
                      strokeOpacity="0.45"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                  </g>
                ))}
              </g>
            )}
          </g>
          {highlightUpgrade && (
            <rect
              x="14"
              y="84"
              width="196"
              height="646"
              rx="96"
              fill="none"
              stroke="#FDE047"
              strokeWidth="5"
            />
          )}
        </g>
      );
    }

    // WORLD 6: Asymmetric Chamfered Modernist Bouclé Runner (No Fringe!)
    if (w === 6) {
      const modPath = 'M 24 88 L 166 88 L 204 126 L 204 726 L 56 726 L 18 688 L 18 94 Z';
      return (
        <g>
          <defs>
            <clipPath id="carpetClip-6">
              <path d={modPath} />
            </clipPath>
          </defs>
          <path d={modPath} fill="#19161D" fillOpacity="0.24" transform="translate(4, 5)" />
          <path d={modPath} fill={worldTheme.carpetBorder} />
          <g clipPath="url(#carpetClip-6)">
            <rect x="18" y="88" width="186" height="638" fill={worldTheme.carpetOuter} />
            <rect x="26" y="96" width="152" height="622" fill={worldTheme.carpetInner} />
            {/* Bold Modernist Architectural Side Racing Stripe */}
            <rect x="178" y="88" width="16" height="638" fill="#99F6E4" fillOpacity="0.48" />
            {/* Diagonal Bouclé Twill Texture */}
            {Array.from({ length: 28 }, (_, i) => (
              <line
                key={i}
                x1="18"
                y1={100 + i * 24}
                x2="204"
                y2={70 + i * 24}
                stroke="#FFFFFF"
                strokeOpacity="0.06"
                strokeWidth="3"
              />
            ))}
            {isCarpetUpgraded && (
              <g>
                {slotCenters.map((cy, i) => (
                  <g key={i} transform={`translate(106, ${cy})`}>
                    <circle cx="-18" cy="0" r="14" fill="#FDE68A" fillOpacity="0.24" />
                    <rect x="4" y="-8" width="44" height="16" rx="8" fill="#115E59" fillOpacity="0.45" />
                  </g>
                ))}
              </g>
            )}
          </g>
          {highlightUpgrade && (
            <path d={modPath} fill="none" stroke="#FDE047" strokeWidth="5" />
          )}
        </g>
      );
    }

    // WORLD 7: Overlapping Botanical Stepping-Medallion Carpet (Zero Rectangle!)
    if (w === 7) {
      const discs = [118, 184, 280, 376, 472, 568, 664];
      return (
        <g>
          {/* Soft Drop Shadow Under All Overlapping Discs */}
          <g fill="#132018" fillOpacity="0.22" transform="translate(4, 5)">
            <rect x="86" y="114" width="56" height="556" rx="28" />
            {discs.map((cy, i) => (
              <ellipse key={`sh-${i}`} cx="112" cy={cy} rx={i === 0 ? 74 : 90} ry={i === 0 ? 40 : 48} />
            ))}
          </g>
          {/* Outer Rose-Moss Border Layer */}
          <g fill={worldTheme.carpetBorder}>
            <rect x="88" y="114" width="48" height="554" rx="24" />
            {discs.map((cy, i) => (
              <ellipse key={`bd-${i}`} cx="112" cy={cy} rx={i === 0 ? 74 : 90} ry={i === 0 ? 40 : 48} />
            ))}
          </g>
          {/* Plush Outer & Inner Tufted Discs */}
          <g fill={worldTheme.carpetOuter}>
            <rect x="94" y="120" width="36" height="542" rx="18" />
            {discs.map((cy, i) => (
              <ellipse key={`out-${i}`} cx="112" cy={cy} rx={i === 0 ? 66 : 82} ry={i === 0 ? 34 : 42} />
            ))}
          </g>
          <g fill={worldTheme.carpetInner}>
            {discs.map((cy, i) => (
              <ellipse key={`in-${i}`} cx="112" cy={cy} rx={i === 0 ? 56 : 72} ry={i === 0 ? 27 : 35} />
            ))}
          </g>
          {isCarpetUpgraded && (
            <g pointerEvents="none">
              {discs.map((cy, i) => (
                <g key={`mot-${i}`} transform={`translate(112, ${cy})`}>
                  <ellipse
                    cx="0"
                    cy="0"
                    rx={i === 0 ? 50 : 66}
                    ry={i === 0 ? 23 : 31}
                    fill="none"
                    stroke="#FCE7F3"
                    strokeOpacity="0.54"
                    strokeWidth="2.2"
                    strokeDasharray="7 5"
                  />
                  {i >= 1 && (
                    <g fill="#FCE7F3" fillOpacity="0.28">
                      <path d="M 0 -14 C 6 -7 6 0 0 0 C -6 0 -6 -7 0 -14 Z" />
                      <path d="M 14 0 C 7 6 0 6 0 0 C 0 -6 7 -6 14 0 Z" />
                      <path d="M 0 14 C -6 7 -6 0 0 0 C 6 0 6 7 0 14 Z" />
                      <path d="M -14 0 C -7 -6 0 -6 0 0 C 0 6 -7 6 -14 0 Z" />
                    </g>
                  )}
                </g>
              ))}
            </g>
          )}
          {highlightUpgrade && (
            <g fill="none" stroke="#FDE047" strokeWidth="4.5">
              {discs.map((cy, i) => (
                <ellipse key={`hl-${i}`} cx="112" cy={cy} rx={i === 0 ? 74 : 90} ry={i === 0 ? 40 : 48} />
              ))}
            </g>
          )}
        </g>
      );
    }

    // WORLD 9: Lantern-Arch Terracotta Runner
    if (w === 9) {
      const w9Path =
        'M 36 86 L 188 86 Q 208 130 198 190 Q 210 260 198 330 Q 210 405 198 480 Q 210 555 198 625 Q 208 690 186 728 L 38 728 Q 16 690 26 625 Q 14 555 26 480 Q 14 405 26 330 Q 14 260 26 190 Q 16 130 36 86 Z';
      return (
        <g>
          <path d={w9Path} fill="#19130D" fillOpacity="0.24" transform="translate(4, 5)" />
          <path d={w9Path} fill={worldTheme.carpetBorder} />
          <path d={w9Path} transform="translate(112, 407) scale(0.92, 0.97) translate(-112, -407)" fill={worldTheme.carpetOuter} />
          <path d={w9Path} transform="translate(112, 407) scale(0.84, 0.94) translate(-112, -407)" fill={worldTheme.carpetInner} />
          {isCarpetUpgraded && slotCenters.map((cy, i) => (
            <circle key={i} cx="112" cy={cy} r="14" fill="none" stroke="#FDE68A" strokeOpacity="0.55" strokeWidth="2.4" />
          ))}
          {highlightUpgrade && <path d={w9Path} fill="none" stroke="#FDE047" strokeWidth="5" />}
        </g>
      );
    }

    // WORLD 10: Sierra Pine Chevron Runner
    if (w === 10) {
      return (
        <g>
          <rect x="20" y="88" width="184" height="638" rx="18" fill="#121B1A" fillOpacity="0.24" transform="translate(4, 5)" />
          <rect x="20" y="88" width="184" height="638" rx="18" fill={worldTheme.carpetBorder} />
          <rect x="28" y="96" width="168" height="622" rx="14" fill={worldTheme.carpetOuter} />
          <rect x="36" y="104" width="152" height="606" rx="10" fill={worldTheme.carpetInner} />
          {isCarpetUpgraded && slotCenters.map((cy, i) => (
            <polygon key={i} points={`112,${cy - 18} 136,${cy} 112,${cy + 18} 88,${cy}`} fill="#FEF3C7" fillOpacity="0.26" />
          ))}
          {highlightUpgrade && <rect x="20" y="88" width="184" height="638" rx="18" fill="none" stroke="#FDE047" strokeWidth="5" />}
        </g>
      );
    }

    // WORLD 11: Harbor Wave Runner
    if (w === 11) {
      return (
        <g>
          <rect x="20" y="88" width="184" height="638" rx="88" fill="#0D1726" fillOpacity="0.24" transform="translate(4, 5)" />
          <rect x="20" y="88" width="184" height="638" rx="88" fill={worldTheme.carpetBorder} />
          <rect x="28" y="96" width="168" height="622" rx="80" fill={worldTheme.carpetOuter} />
          <rect x="36" y="104" width="152" height="606" rx="72" fill={worldTheme.carpetInner} />
          {isCarpetUpgraded && slotCenters.map((cy, i) => (
            <path key={i} d={`M 54 ${cy} Q 83 ${cy - 10} 112 ${cy} T 170 ${cy}`} fill="none" stroke="#E0E7FF" strokeOpacity="0.55" strokeWidth="2.8" />
          ))}
          {highlightUpgrade && <rect x="20" y="88" width="184" height="638" rx="88" fill="none" stroke="#FDE047" strokeWidth="5" />}
        </g>
      );
    }

    // WORLD 8 & 12: Baroque Royal Gala Scroll Carpet with Gold Corner Finials
    const galaPath =
      'M 12 82 Q 112 96 212 82 Q 198 124 202 220 L 200 598 Q 198 692 210 732 Q 112 716 12 732 Q 24 692 24 598 L 24 220 Q 26 124 12 82 Z';
    return (
      <g>
        <defs>
          <clipPath id="carpetClip-8">
            <path d={galaPath} />
          </clipPath>
        </defs>
        <path d={galaPath} fill="#120C1C" fillOpacity="0.26" transform="translate(4, 5)" />
        <path d={galaPath} fill={worldTheme.carpetBorder} />
        <g clipPath="url(#carpetClip-8)">
          <path d={galaPath} transform="translate(112, 407) scale(0.92, 0.97) translate(-112, -407)" fill={worldTheme.carpetOuter} />
          <path d={galaPath} transform="translate(112, 407) scale(0.84, 0.94) translate(-112, -407)" fill={worldTheme.carpetInner} />
          {/* Royal Silk Diagonal Sheen */}
          <rect x="48" y="90" width="28" height="634" fill="#FFFFFF" fillOpacity="0.06" />
          <rect x="148" y="90" width="20" height="634" fill="#000000" fillOpacity="0.08" />
          {isCarpetUpgraded && (
            <g>
              <path
                d={galaPath}
                transform="translate(112, 407) scale(0.85, 0.945) translate(-112, -407)"
                fill="none"
                stroke="#FDE047"
                strokeOpacity="0.68"
                strokeWidth="3"
              />
              {slotCenters.map((cy, i) => (
                <g key={i} transform={`translate(112, ${cy})`} fill="#FDE047" fillOpacity="0.38">
                  <path d="M 0 -18 L 4.5 -4.5 L 18 0 L 4.5 4.5 L 0 18 L -4.5 4.5 L -18 0 L -4.5 -4.5 Z" />
                  <circle cx="0" cy="0" r="3.5" fill="#FFFBEB" fillOpacity="0.65" />
                </g>
              ))}
            </g>
          )}
        </g>
        {/* Brass Gala Corner Stanchion Orbs */}
        {[
          { gx: 14, gy: 84 },
          { gx: 210, gy: 84 },
          { gx: 14, gy: 730 },
          { gx: 208, gy: 730 },
        ].map((gPt, idx) => (
          <g key={idx} transform={`translate(${gPt.gx}, ${gPt.gy})`}>
            <circle cx="0" cy="0" r="6" fill="#B45309" />
            <circle cx="-0.6" cy="-0.8" r="5" fill="#FACC15" />
          </g>
        ))}
        {highlightUpgrade && (
          <path d={galaPath} fill="none" stroke="#FDE047" strokeWidth="5" />
        )}
      </g>
    );
  };

  return <g pointerEvents="none">{renderCarpetByWorld()}</g>;
});
HostCarpetArtSVG.displayName = 'HostCarpetArtSVG';
