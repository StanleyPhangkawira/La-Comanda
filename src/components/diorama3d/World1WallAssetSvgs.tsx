import React from 'react';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { DioramaRoomSize, getRoomBounds, STANDARD_ROOM_BOUNDS } from '../diorama2d/dioramaPerspective';
import { useRoomProjection } from '../diorama2d/perspective/RoomProjectionContext';
import { FloorSharedSvgDefs } from '../floor/FloorSharedSvgDefs';
import { WorldWindowArtSVG } from '../decor/WallBotanicalDecorSVGs';

export const WALL_TILE_STRIP_W = 280;
export const WALL_TILE_STRIP_H = 560;

/**
 * Tileable 280x560 architectural wall strip (wainscoting, dado rail, upper cornice frieze,
 * centered pilaster/seam, and theme accents) with ZERO hardcoded COCINA sign or fixtures.
 */
export const World1SeamlessWallTileSvg: React.FC<{
  theme?: Diorama2DThemeSpec;
}> = ({ theme = getDioramaThemeForWorld(1) }) => {
  const { id, worldTheme } = theme;
  const isNeon = id === 'neon';
  const isFuturistic = id === 'futuristic';
  const isUnderwater = id === 'underwater';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${WALL_TILE_STRIP_W} ${WALL_TILE_STRIP_H}`}
      width="512"
      height="1024"
      preserveAspectRatio="none"
    >
      <rect x="0" y="0" width={WALL_TILE_STRIP_W} height={WALL_TILE_STRIP_H} fill={worldTheme.wallBg} />

      {isNeon && (
        <g>
          <rect x="0" y="276" width={WALL_TILE_STRIP_W} height="6" fill="#EC4899" fillOpacity="0.9" />
          <rect x="0" y="494" width={WALL_TILE_STRIP_W} height="4" fill="#22D3EE" fillOpacity="0.85" />
          <rect x="138" y="288" width="4" height="204" fill="#22D3EE" fillOpacity="0.55" />
        </g>
      )}
      {isFuturistic && (
        <g>
          <rect x="0" y="282" width={WALL_TILE_STRIP_W} height="6" fill="#38BDF8" fillOpacity="0.7" />
          <rect x="137" y="0" width="6" height="500" fill="#334155" fillOpacity="0.45" />
        </g>
      )}
      {isUnderwater && (
        <g>
          <rect x="0" y="284" width={WALL_TILE_STRIP_W} height="5" fill="#67E8F9" fillOpacity="0.55" />
          <rect x="0" y="496" width={WALL_TILE_STRIP_W} height="5" fill="#22D3EE" fillOpacity="0.4" />
        </g>
      )}

      {/* Upper Cornice Frieze */}
      <rect x="0" y="272" width={WALL_TILE_STRIP_W} height="18" fill={worldTheme.wallOuterRim} />
      <rect x="0" y="290" width={WALL_TILE_STRIP_W} height="7" fill="#FFFDF7" fillOpacity="0.22" />

      {/* Centered Pilaster / Architectural Seam */}
      <rect x="130" y="0" width="20" height="498" rx="3" fill={worldTheme.wallOuterRim} fillOpacity="0.2" />

      {/* Wainscoting & Dado Rail */}
      <rect x="0" y="501" width={WALL_TILE_STRIP_W} height="59" fill={worldTheme.wainscoting} />
      <line x1="0" y1="501" x2={WALL_TILE_STRIP_W} y2="501" stroke={worldTheme.wallOuterRim} strokeWidth="4.5" strokeOpacity="0.7" />
      {[46, 140, 234].map((gx) => (
        <line key={gx} x1={gx} y1="507" x2={gx} y2="555" stroke="#0F0812" strokeOpacity="0.16" strokeWidth="2.5" />
      ))}
    </svg>
  );
};

/**
 * Un-warped flat indoor back wall reusing WorldWindowArtSVG, wainscoting, pilasters,
 * porcelain plates, brass sconces, and COCINA range hood arch directly across all indoor themes.
 */
export const World1FlatBackWallSvg: React.FC<{
  theme?: Diorama2DThemeSpec;
  roomSize?: DioramaRoomSize;
  isDecorUpgraded: boolean;
  hide3DReplacedFixtures?: boolean;
}> = ({
  theme = getDioramaThemeForWorld(1),
  roomSize = 'STANDARD',
  isDecorUpgraded,
  hide3DReplacedFixtures = false,
}) => {
  const { id, worldTheme, exterior } = theme;
  const proj = useRoomProjection();
  const b = proj.hasProvider ? proj.getRoomBounds(roomSize) : getRoomBounds(roomSize);
  const wallW = b.canonRightX - b.canonLeftX;
  const isNeon = id === 'neon';
  const isFuturistic = id === 'futuristic';
  const isUnderwater = id === 'underwater';

  const pilasterXs: number[] = [];
  for (let px = Math.ceil((b.canonLeftX + 80) / 280) * 280; px <= b.canonRightX - 80; px += 280) {
    pilasterXs.push(px);
  }
  const futSeamXs: number[] = [];
  for (let px = Math.ceil((b.canonLeftX + 90) / 290) * 290; px <= b.canonRightX - 90; px += 290) {
    futSeamXs.push(px);
  }
  const cocinaArchX = Math.max(
    b.canonLeftX + 180,
    Math.min(b.canonRightX - 140, b.canonRightX - 154)
  );

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`${b.canonLeftX} -484 ${wallW} 560`}
      width="2048"
      height="1024"
      preserveAspectRatio="none"
    >
      <FloorSharedSvgDefs
        variant="DIORAMA"
        skyTop={worldTheme.skyTop}
        skyBottom={worldTheme.skyBottom}
        accentGlow={exterior.accentGlow}
      />

      {/* Main Wall Background */}
      <rect x={b.canonLeftX} y="-484" width={wallW} height="560" fill={worldTheme.wallBg} />

      {/* Extra-theme architectural wall detailing */}
      {isNeon && (
        <g>
          <rect x={b.canonLeftX} y="-208" width={wallW} height="6" fill="#EC4899" fillOpacity="0.9" />
          <rect x={b.canonLeftX} y="10" width={wallW} height="4" fill="#22D3EE" fillOpacity="0.85" />
          {pilasterXs.map((px) => (
            <rect
              key={`neon-strip-${px}`}
              x={px - 2}
              y="-196"
              width="4"
              height="204"
              fill={px % 560 === 0 ? '#22D3EE' : '#EC4899'}
              fillOpacity="0.55"
            />
          ))}
        </g>
      )}
      {isFuturistic && (
        <g>
          <rect x={b.canonLeftX} y="-202" width={wallW} height="6" fill="#38BDF8" fillOpacity="0.7" />
          {futSeamXs.map((px) => (
            <rect
              key={`fut-seam-${px}`}
              x={px - 3}
              y="-484"
              width="6"
              height="500"
              fill="#334155"
              fillOpacity="0.45"
            />
          ))}
        </g>
      )}
      {isUnderwater && (
        <g>
          <rect x={b.canonLeftX} y="-200" width={wallW} height="5" fill="#67E8F9" fillOpacity="0.55" />
          <rect x={b.canonLeftX} y="12" width={wallW} height="5" fill="#22D3EE" fillOpacity="0.4" />
        </g>
      )}

      {/* Wainscoting & Dado Rail */}
      <rect x={b.canonLeftX} y="17" width={wallW} height="59" fill={worldTheme.wainscoting} />
      <line x1={b.canonLeftX} y1="17" x2={b.canonRightX} y2="17" stroke={worldTheme.wallOuterRim} strokeWidth="4.5" strokeOpacity="0.65" />

      {/* Upper Cornice Frieze & Repeating Pilasters */}
      <rect x={b.canonLeftX - 40} y="-212" width={wallW + 80} height="18" rx="4" fill={worldTheme.wallOuterRim} />
      <rect x={b.canonLeftX - 40} y="-194" width={wallW + 80} height="7" rx="2" fill="#FFFDF7" fillOpacity="0.22" />
      {pilasterXs.map((px) => (
        <rect key={`pilaster-${px}`} x={px - 10} y="-484" width="20" height="498" rx="3" fill={worldTheme.wallOuterRim} fillOpacity="0.2" />
      ))}

      {/* Existing 3 Café Windows */}
      {!hide3DReplacedFixtures &&
        [285, 580, 875].map((wx, idx) => (
          <WorldWindowArtSVG
            key={`bw-win-${idx}`}
            wx={wx}
            worldTheme={worldTheme}
            isDecorUpgraded={isDecorUpgraded}
            tall={true}
          />
        ))}

      {/* Decorative Porcelain Wall Plates (Upgraded Decor) */}
      {!hide3DReplacedFixtures &&
        isDecorUpgraded &&
        [172, 1076].map((px, idx) => (
          <g key={`plate-${idx}`} transform={`translate(${px}, -88)`}>
            <circle cx="0" cy="0" r="26" fill="#FFFDF7" />
            <circle
              cx="0"
              cy="0"
              r="19"
              fill="none"
              stroke={worldTheme.awningA}
              strokeWidth="3.4"
            />
            <circle cx="0" cy="0" r="7" fill={worldTheme.awningB} />
          </g>
        ))}

      {/* 4 Warm Brass Wall Sconces */}
      {!hide3DReplacedFixtures &&
        [222, 512, 807, 1098].map((sx, idx) => (
          <g key={`bw-sc-${idx}`} transform={`translate(${sx}, -64) scale(1.18)`}>
            <ellipse cx="0" cy="24" rx="52" ry="40" fill="url(#sconceWarmHalo)" />
            <rect x="-4" y="-8" width="8" height="10" rx="2.5" fill="#B45309" />
            <path d="M -12 4 L 12 4 L 8 -5 L -8 -5 Z" fill="#F7BA55" />
            <circle cx="0" cy="5" r="3.6" fill="#FEF9C3" />
          </g>
        ))}

      {/* COCINA Kitchen Arch & Tiled Backsplash */}
      <g transform={`translate(${cocinaArchX}, -56)`}>
        <rect
          x="-102"
          y="-110"
          width="204"
          height="148"
          rx="10"
          fill={worldTheme.kitchenTileB}
          fillOpacity="0.42"
        />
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
        {!hide3DReplacedFixtures && (
          <>
            <rect x="-28" y="-428" width="56" height="350" rx="4" fill="#64748B" />
            <rect x="-20" y="-428" width="12" height="346" fill="#94A3B8" fillOpacity="0.35" />
            <polygon points="-88,-56 88,-56 54,-88 -54,-88" fill="#94A3B8" />
            <rect x="-90" y="-58" width="180" height="8" rx="3" fill="#CBD5E1" />
            <rect x="-76" y="-50" width="152" height="12" rx="4" fill="#FEF08A" fillOpacity="0.42" />
          </>
        )}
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
        {!hide3DReplacedFixtures && (
          <g transform="translate(114, -54)">
            <rect x="-18" y="-3" width="36" height="6" rx="3" fill="#92400E" />
            <line x1="-9" y1="3" x2="-9" y2="20" stroke="#D97706" strokeWidth="3" />
            <circle cx="-9" cy="27" r="9.5" fill="#D97706" />
            <circle cx="-9" cy="27" r="5" fill="#FBBF24" />
            <line x1="10" y1="3" x2="10" y2="22" stroke="#B45309" strokeWidth="3" />
            <circle cx="10" cy="29" r="7.5" fill="#B45309" />
          </g>
        )}
      </g>

      {/* Subtle Corner Crease Shading */}
      <rect x={b.canonLeftX} y="-484" width="6" height="560" fill="#0F0812" fillOpacity="0.16" />
      <rect
        x={b.canonRightX - 6}
        y="-484"
        width="6"
        height="560"
        fill="#0F0812"
        fillOpacity="0.2"
      />
    </svg>
  );
};

/**
 * Un-warped flat indoor side wall matching DioramaBackWallAndBorderSVG's side-wall details.
 */
export const World1FlatSideWallSvg: React.FC<{
  theme?: Diorama2DThemeSpec;
  roomSize?: DioramaRoomSize;
  side: 'left' | 'right';
  hide3DReplacedFixtures?: boolean;
}> = ({
  theme = getDioramaThemeForWorld(1),
  roomSize = 'STANDARD',
  side,
  hide3DReplacedFixtures = false,
}) => {
  const { worldTheme, exterior } = theme;
  const proj = useRoomProjection();
  const b = proj.hasProvider ? proj.getRoomBounds(roomSize) : getRoomBounds(roomSize);
  const w = Math.max(400, b.canonBotY - b.canonTopY);
  const h = 560;
  const uToX = (u: number) => (side === 'left' ? u * w : (1 - u) * w);
  const grooveXs: number[] = [];
  for (let gx = 180; gx < w - 60; gx += 180) {
    grooveXs.push(side === 'left' ? gx : w - gx);
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${w} ${h}`}
      width="1024"
      height="1024"
      preserveAspectRatio="none"
    >
      <FloorSharedSvgDefs
        variant="DIORAMA"
        skyTop={worldTheme.skyTop}
        skyBottom={worldTheme.skyBottom}
        accentGlow={exterior.accentGlow}
      />

      <rect x="0" y="0" width={w} height={h} fill={worldTheme.wallBg} />
      <rect
        x="0"
        y="0"
        width={w}
        height={h}
        fill="#000000"
        fillOpacity={side === 'left' ? 0.06 : 0.11}
      />

      {/* Upper Cornice Frieze Continuation */}
      <rect x="0" y="272" width={w} height="18" fill={worldTheme.wallOuterRim} />
      <rect x="0" y="290" width={w} height="7" fill="#FFFDF7" fillOpacity="0.18" />

      {/* Wainscoting & Dado Rail */}
      <rect x="0" y="501" width={w} height="59" fill={worldTheme.wainscoting} />
      <line
        x1="0"
        y1="501"
        x2={w}
        y2="501"
        stroke={worldTheme.wallOuterRim}
        strokeWidth="4"
        strokeOpacity="0.75"
      />

      {/* Vertical Wainscot Panel Grooves (fixed 180px spacing) */}
      {grooveXs.map((x, idx) => (
          <line
            key={`grv-${idx}`}
            x1={x}
            y1="507"
            x2={x}
            y2="555"
            stroke="#0F0812"
            strokeOpacity="0.16"
            strokeWidth="2.5"
          />
      ))}

      {/* Two Framed Art Plaques & Warm Brass Sconces (omitted when 3D plaques & sconces are mounted) */}
      {!hide3DReplacedFixtures &&
        [0.3, 0.7].map((uMid, idx) => {
          const x0 = Math.min(uToX(uMid - 0.11), uToX(uMid + 0.11));
          const x1 = Math.max(uToX(uMid - 0.11), uToX(uMid + 0.11));
          const pw = x1 - x0;
          const y0 = 376;
          const ph = 98;
          const scX = uToX(idx === 0 ? 0.5 : 0.12);
          const scY = 420;
          return (
            <g key={`sw-art-${idx}`}>
              <rect x={x0} y={y0} width={pw} height={ph} fill={worldTheme.windowFrame} />
              <rect
                x={x0 + 14}
                y={y0 + 12}
                width={pw - 28}
                height={ph - 24}
                fill={idx === 0 ? worldTheme.awningB : worldTheme.awningA}
                fillOpacity="0.85"
              />
              <g transform={`translate(${scX}, ${scY})`}>
                <ellipse cx="0" cy="14" rx="34" ry="24" fill="url(#sconceWarmHalo)" />
                <path d="M -9 2 L 9 2 L 6 -6 L -6 -6 Z" fill="#F7BA55" />
                <circle cx="0" cy="3" r="3.2" fill="#FEF9C3" />
              </g>
            </g>
          );
        })}
    </svg>
  );
};
