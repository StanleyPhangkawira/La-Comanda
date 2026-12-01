import React from 'react';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';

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
