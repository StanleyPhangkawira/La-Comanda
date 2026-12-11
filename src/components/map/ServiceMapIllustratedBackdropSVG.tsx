import React from 'react';
import { CUSTOM_WORLD_MAP_PANORAMAS } from '../../utils/customGameAssets';
import {
  ServiceMapWorldBackdropSVG,
  WorldMapSurfaceStyle,
} from './ServiceMapWorldBackdropSVG';

interface ServiceMapIllustratedBackdropSVGProps {
  worldNumber: number;
  svgWidth: number;
  svgHeight: number;
  style: WorldMapSurfaceStyle;
}

/**
 * Renders hand-painted panoramic world backdrops for worlds with custom artwork
 * (currently Worlds 1 & 2), tiling smoothly horizontally across wide scrolling roads
 * with a soft sky/plaza atmospheric glaze, and falling back to the procedural SVG
 * skyline for remaining worlds.
 */
export const ServiceMapIllustratedBackdropSVG: React.FC<
  ServiceMapIllustratedBackdropSVGProps
> = ({ worldNumber, svgWidth, svgHeight, style }) => {
  const panoramaUrl = CUSTOM_WORLD_MAP_PANORAMAS[worldNumber];
  if (!panoramaUrl) {
    return (
      <ServiceMapWorldBackdropSVG
        worldNumber={worldNumber}
        svgWidth={svgWidth}
        svgHeight={svgHeight}
        style={style}
      />
    );
  }

  // Aspect ratio of sliced panoramas is 1200x440 (~2.727). Match full SVG height and tile/mirror smoothly.
  const tileW = Math.round(svgHeight * (1200 / 440));
  const repeatCount = Math.max(1, Math.ceil(svgWidth / tileW) + 1);
  const glazeId = `map-pano-glaze-w${worldNumber}`;

  return (
    <g pointerEvents="none">
      <defs>
        <linearGradient id={glazeId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={style.skyTop} stopOpacity="0.14" />
          <stop offset="44%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="82%" stopColor={style.groundBottom} stopOpacity="0.18" />
          <stop offset="100%" stopColor={style.groundBottom} stopOpacity="0.34" />
        </linearGradient>
      </defs>

      {Array.from({ length: repeatCount }, (_, i) => {
        const x = i * tileW;
        const flip = i % 2 === 1;
        return flip ? (
          <g key={i} transform={`translate(${x + tileW}, 0) scale(-1, 1)`}>
            <image
              href={panoramaUrl}
              x={0}
              y={0}
              width={tileW + 2}
              height={svgHeight}
              preserveAspectRatio="xMidYMid slice"
            />
          </g>
        ) : (
          <image
            key={i}
            href={panoramaUrl}
            x={x}
            y={0}
            width={tileW + 2}
            height={svgHeight}
            preserveAspectRatio="xMidYMid slice"
          />
        );
      })}

      {/* Subtle warm atmospheric glaze so road curves & level nodes stay crisp and readable */}
      <rect x="0" y="0" width={svgWidth} height={svgHeight} fill={`url(#${glazeId})`} />
    </g>
  );
};
