import React from 'react';
import { Diorama2DThemeSpec } from '../diorama2dThemes';
import { DioramaRoomSize, ProjectionOverrides } from '../dioramaPerspective';
import { createBoundFloorProjectors } from './floorTileUtils';

export function renderCenterRugByWorld(
  theme: Diorama2DThemeSpec,
  roomSize: DioramaRoomSize,
  rugCX: number,
  rugCY: number,
  projEnv?: ProjectionOverrides
): React.ReactNode {
  const { id, worldTheme } = theme;
  const w = worldTheme.worldNumber;
  const {
    projectEllipsePathD,
    projectPolygonPathD,
    projectQuadPoints,
    projectRoundedRectPathD,
    projectSvgPathD,
    makeDiamondQuad,
  } = createBoundFloorProjectors(projEnv);

  // Experimental (w === 0): Tailored center accents
  if (w === 0) {
    if (id === 'streetside') {
      return (
        <g pointerEvents="none">
          <path d={projectEllipsePathD(rugCX, rugCY, 150, 96, roomSize)} fill="none" stroke="#E8D2B5" strokeOpacity="0.42" strokeWidth="3.5" strokeDasharray="12 8" />
          <path d={projectEllipsePathD(rugCX, rugCY, 118, 74, roomSize)} fill="#B67C56" fillOpacity="0.28" />
        </g>
      );
    }
    if (id === 'underwater' || id === 'neon') {
      return null;
    }
    if (id === 'rooftop') {
      return (
        <g pointerEvents="none">
          <path
            d={projectRoundedRectPathD(rugCX - 140, rugCY + 290, 280, 68, 8, roomSize)}
            fill="#9E4A36"
            fillOpacity="0.92"
            stroke="#EAB308"
            strokeOpacity="0.65"
            strokeWidth="2.4"
          />
          <path
            d={projectRoundedRectPathD(rugCX - 126, rugCY + 300, 252, 48, 5, roomSize)}
            fill="none"
            stroke="#FDE68A"
            strokeOpacity="0.42"
            strokeWidth="1.6"
            strokeDasharray="6 4"
          />
        </g>
      );
    }
    // Futuristic: Subtle orbital star-chart medallion
    return (
      <g pointerEvents="none">
        <path d={projectEllipsePathD(rugCX, rugCY, 165, 108, roomSize)} fill="#25216E" fillOpacity="0.34" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="2.2" />
        <path d={projectEllipsePathD(rugCX, rugCY, 112, 72, roomSize)} fill="none" stroke="#7DD3FC" strokeOpacity="0.38" strokeWidth="1.6" strokeDasharray="8 6" />
      </g>
    );
  }

  // W1: Braided Jute & Terracotta Medallion Rug
  if (w === 1) {
    return (
      <g pointerEvents="none">
        <path d={projectEllipsePathD(rugCX + 6, rugCY + 10, 290, 194, roomSize)} fill="#3B1506" fillOpacity="0.18" />
        <path d={projectEllipsePathD(rugCX, rugCY, 288, 192, roomSize)} fill="#E8D8C0" />
        <path
          d={projectEllipsePathD(rugCX, rugCY, 276, 182, roomSize)}
          fill="none"
          stroke="#B86214"
          strokeOpacity="0.45"
          strokeWidth="3.6"
          strokeDasharray="10 6"
        />
        <path d={projectEllipsePathD(rugCX, rugCY, 254, 166, roomSize)} fill="#8C4853" />
        <path
          d={projectEllipsePathD(rugCX, rugCY, 236, 152, roomSize)}
          fill="none"
          stroke="#FDE68A"
          strokeOpacity="0.45"
          strokeWidth="2.4"
        />
        <path d={projectEllipsePathD(rugCX, rugCY, 92, 60, roomSize)} fill="#7A3E48" />
        <path
          d={projectEllipsePathD(rugCX, rugCY, 82, 52, roomSize)}
          fill="none"
          stroke="#FDE68A"
          strokeOpacity="0.5"
          strokeWidth="2"
          strokeDasharray="6 5"
        />
        <path d={projectEllipsePathD(rugCX, rugCY, 18, 14, roomSize)} fill="#F7BA55" fillOpacity="0.4" />
      </g>
    );
  }

  // W2: Courtyard Recessed Mosaic Center Carpet
  if (w === 2) {
    return (
      <g pointerEvents="none">
        <path d={projectRoundedRectPathD(rugCX - 295, rugCY - 195, 590, 390, 32, roomSize)} fill="#1E3A8A" fillOpacity="0.2" />
        <path d={projectRoundedRectPathD(rugCX - 290, rugCY - 190, 580, 380, 28, roomSize)} fill="#2563EB" />
        <path
          d={projectRoundedRectPathD(rugCX - 274, rugCY - 174, 548, 348, 20, roomSize)}
          fill="#E59F71"
          stroke="#FEF3C7"
          strokeWidth="3.5"
        />
        <path
          d={projectRoundedRectPathD(rugCX - 256, rugCY - 156, 512, 312, 14, roomSize)}
          fill="#F6E6D0"
          fillOpacity="0.72"
        />
        <polygon
          points={projectQuadPoints(
            [[rugCX - 26, rugCY - 26], [rugCX + 26, rugCY - 26], [rugCX + 26, rugCY + 26], [rugCX - 26, rugCY + 26]],
            roomSize
          )}
          fill="#2563EB"
          fillOpacity="0.32"
        />
        <polygon
          points={makeDiamondQuad(rugCX, rugCY, 36.7, 36.7, roomSize)}
          fill="#2563EB"
          fillOpacity="0.32"
        />
      </g>
    );
  }

  // W3: Parisian Octagonal-Corner Crimson & Gold Carpet
  if (w === 3) {
    const oct = (x: number, y: number, c: number): Array<[number, number]> => [
      [rugCX - x + c, rugCY - y],
      [rugCX + x - c, rugCY - y],
      [rugCX + x, rugCY - y + c],
      [rugCX + x, rugCY + y - c],
      [rugCX + x - c, rugCY + y],
      [rugCX - x + c, rugCY + y],
      [rugCX - x, rugCY + y - c],
      [rugCX - x, rugCY - y + c],
    ];
    return (
      <g pointerEvents="none">
        <path
          d={projectPolygonPathD(oct(305, 185, 35).map(([px, py]) => [px + 5, py + 7]), roomSize)}
          fill="#3B1506"
          fillOpacity="0.24"
        />
        <path d={projectPolygonPathD(oct(305, 185, 35), roomSize)} fill="#6B1D2B" />
        <path
          d={projectPolygonPathD(oct(291, 173, 33), roomSize)}
          fill="#991B1B"
          stroke="#FCD34D"
          strokeOpacity="0.6"
          strokeWidth="2.4"
        />
        <path
          d={projectPolygonPathD(oct(273, 157, 31), roomSize)}
          fill="none"
          stroke="#FCD34D"
          strokeOpacity="0.35"
          strokeWidth="1.4"
          strokeDasharray="8 6"
        />
        <path
          d={projectEllipsePathD(rugCX, rugCY, 46, 36, roomSize)}
          fill="#7F1D1D"
          stroke="#FCD34D"
          strokeOpacity="0.45"
          strokeWidth="2"
        />
      </g>
    );
  }

  // W4: Plush Circular Scalloped Orchid-Gold Velvet Rug
  if (w === 4) {
    return (
      <g pointerEvents="none">
        <path d={projectEllipsePathD(rugCX + 6, rugCY + 9, 276, 188, roomSize)} fill="#500724" fillOpacity="0.2" />
        <path d={projectEllipsePathD(rugCX, rugCY, 274, 186, roomSize)} fill="#B45309" />
        <path d={projectEllipsePathD(rugCX, rugCY, 260, 174, roomSize)} fill="#D97706" />
        <path
          d={projectEllipsePathD(rugCX, rugCY, 244, 162, roomSize)}
          fill="none"
          stroke="#FEF9C3"
          strokeOpacity="0.55"
          strokeWidth="3.6"
          strokeDasharray="6 8"
        />
        <path d={projectEllipsePathD(rugCX, rugCY, 188, 122, roomSize)} fill="#9D174D" fillOpacity="0.88" />
        <path
          d={projectEllipsePathD(rugCX, rugCY, 172, 110, roomSize)}
          fill="none"
          stroke="#FDE68A"
          strokeOpacity="0.48"
          strokeWidth="2"
        />
      </g>
    );
  }

  // W5: Grand Woven Coastal Striped Dhurrie Rug
  if (w === 5) {
    return (
      <g pointerEvents="none">
        <path d={projectRoundedRectPathD(rugCX - 276, rugCY - 176, 560, 360, 22, roomSize)} fill="#0F1E2E" fillOpacity="0.18" />
        <path d={projectRoundedRectPathD(rugCX - 280, rugCY - 180, 560, 360, 22, roomSize)} fill="#FFFBEB" />
        <path d={projectRoundedRectPathD(rugCX - 266, rugCY - 166, 532, 332, 16, roomSize)} fill="#0E7490" />
        {[-120, -60, 0, 60, 120].map((sy, idx) => (
          <polygon
            key={idx}
            points={projectQuadPoints(
              [
                [rugCX - 266, rugCY + sy - 14],
                [rugCX + 266, rugCY + sy - 14],
                [rugCX + 266, rugCY + sy + 14],
                [rugCX - 266, rugCY + sy + 14],
              ],
              roomSize
            )}
            fill={idx % 2 === 0 ? '#E11D48' : '#F3E4CA'}
            fillOpacity={idx % 2 === 0 ? 0.72 : 0.45}
          />
        ))}
        <path d={projectEllipsePathD(rugCX, rugCY, 44, 38, roomSize)} fill="#FFFBEB" fillOpacity="0.88" />
        <polygon
          points={projectQuadPoints(
            [
              [rugCX, rugCY - 30],
              [rugCX + 8, rugCY - 8],
              [rugCX + 30, rugCY],
              [rugCX + 8, rugCY + 8],
              [rugCX, rugCY + 30],
              [rugCX - 8, rugCY + 8],
              [rugCX - 30, rugCY],
              [rugCX - 8, rugCY - 8],
            ],
            roomSize
          )}
          fill="#0E7490"
        />
      </g>
    );
  }

  // W6: Organic Mid-Century Modernist Kidney Studio Carpet
  if (w === 6) {
    const kidneyPath =
      'M -255 -95 C -275 -175 -135 -195 0 -175 C 145 -155 290 -180 285 -65 C 280 50 265 180 120 185 C -25 190 -90 140 -195 160 C -285 178 -235 -15 -255 -95 Z';
    return (
      <g pointerEvents="none">
        <path
          d={projectSvgPathD(kidneyPath, roomSize, { tx: rugCX + 6, ty: rugCY + 8 })}
          fill="#19161D"
          fillOpacity="0.2"
        />
        <path d={projectSvgPathD(kidneyPath, roomSize, { tx: rugCX, ty: rugCY })} fill="#0F766E" />
        <path d={projectEllipsePathD(rugCX - 85, rugCY - 40, 115, 74, roomSize)} fill="#14B8A6" fillOpacity="0.6" />
        <path d={projectEllipsePathD(rugCX + 120, rugCY + 35, 78, 60, roomSize)} fill="#E4D4C3" fillOpacity="0.42" />
        <path d={projectRoundedRectPathD(rugCX - 40, rugCY - 12, 190, 22, 11, roomSize)} fill="#FDE68A" fillOpacity="0.48" />
      </g>
    );
  }

  // W7: Grand Oval Botanical Tapestry Carpet + 4-Petal Lotus
  if (w === 7) {
    return (
      <g pointerEvents="none">
        <path d={projectEllipsePathD(rugCX + 6, rugCY + 9, 294, 196, roomSize)} fill="#132018" fillOpacity="0.2" />
        <path d={projectEllipsePathD(rugCX, rugCY, 292, 194, roomSize)} fill="#881337" />
        <path d={projectEllipsePathD(rugCX, rugCY, 276, 180, roomSize)} fill="#BE185D" />
        <path
          d={projectEllipsePathD(rugCX, rugCY, 258, 166, roomSize)}
          fill="none"
          stroke="#FCE7F3"
          strokeOpacity="0.58"
          strokeWidth="2.8"
          strokeDasharray="12 6"
        />
        <path d={projectEllipsePathD(rugCX, rugCY, 188, 120, roomSize)} fill="#FCE7F3" fillOpacity="0.16" />
        {[
          'M 0 -46 C 20 -24 20 0 0 0 C -20 0 -20 -24 0 -46 Z',
          'M 46 0 C 24 20 0 20 0 0 C 0 -20 24 -20 46 0 Z',
          'M 0 46 C -20 24 -20 0 0 0 C 20 0 20 24 0 46 Z',
          'M -46 0 C -24 -20 0 -20 0 0 C 0 20 -24 20 -46 0 Z',
        ].map((petal, idx) => (
          <path
            key={idx}
            d={projectSvgPathD(petal, roomSize, { tx: rugCX, ty: rugCY })}
            fill="#FBCFE8"
            fillOpacity="0.34"
          />
        ))}
      </g>
    );
  }

  // W9: Amber Night-Market Oval Rug
  if (w === 9) {
    return (
      <g pointerEvents="none">
        <path d={projectEllipsePathD(rugCX + 6, rugCY + 9, 292, 194, roomSize)} fill="#19130D" fillOpacity="0.22" />
        <path d={projectEllipsePathD(rugCX, rugCY, 290, 192, roomSize)} fill="#7C2D12" />
        <path d={projectEllipsePathD(rugCX, rugCY, 272, 178, roomSize)} fill="#C2410C" />
        <path
          d={projectEllipsePathD(rugCX, rugCY, 250, 162, roomSize)}
          fill="none"
          stroke="#FDE68A"
          strokeOpacity="0.58"
          strokeWidth="2.8"
          strokeDasharray="10 6"
        />
        <path d={projectEllipsePathD(rugCX, rugCY, 34, 28, roomSize)} fill="#F59E0B" fillOpacity="0.32" />
      </g>
    );
  }

  // W10: Emerald Timber Chalet Rectangular Rug
  if (w === 10) {
    return (
      <g pointerEvents="none">
        <path d={projectRoundedRectPathD(rugCX - 284, rugCY - 184, 568, 368, 28, roomSize)} fill="#064E3B" />
        <path
          d={projectRoundedRectPathD(rugCX - 268, rugCY - 168, 536, 336, 20, roomSize)}
          fill="#047857"
          stroke="#FEF3C7"
          strokeOpacity="0.6"
          strokeWidth="2.8"
        />
        <path d={projectEllipsePathD(rugCX, rugCY, 88, 56, roomSize)} fill="#10B981" fillOpacity="0.28" />
      </g>
    );
  }

  // W11: Harbor Indigo Oval Rug
  if (w === 11) {
    return (
      <g pointerEvents="none">
        <path d={projectEllipsePathD(rugCX, rugCY, 288, 188, roomSize)} fill="#312E81" />
        <path d={projectEllipsePathD(rugCX, rugCY, 270, 174, roomSize)} fill="#4338CA" />
        <path
          d={projectEllipsePathD(rugCX, rugCY, 250, 158, roomSize)}
          fill="none"
          stroke="#E0E7FF"
          strokeOpacity="0.65"
          strokeWidth="2.8"
          strokeDasharray="12 6"
        />
      </g>
    );
  }

  // W8 & W12: Royal Banquet Crimson/Imperial Rectangular Rug + 4-Pt Star
  const isW12 = w === 12;
  return (
    <g pointerEvents="none">
      <path
        d={projectRoundedRectPathD(rugCX - 296, rugCY - 190, 600, 390, 26, roomSize)}
        fill="#120C1C"
        fillOpacity="0.24"
      />
      <path
        d={projectRoundedRectPathD(rugCX - 300, rugCY - 195, 600, 390, 26, roomSize)}
        fill={isW12 ? '#701A75' : '#7F1D1D'}
      />
      <path
        d={projectRoundedRectPathD(rugCX - 284, rugCY - 179, 568, 358, 18, roomSize)}
        fill={isW12 ? '#A21CAF' : '#B91C1C'}
        stroke={isW12 ? '#FEF08A' : '#FDE047'}
        strokeOpacity={isW12 ? 0.78 : 0.72}
        strokeWidth="3.2"
      />
      {!isW12 && (
        <path
          d={projectRoundedRectPathD(rugCX - 266, rugCY - 161, 532, 322, 12, roomSize)}
          fill="none"
          stroke="#FDE047"
          strokeOpacity="0.4"
          strokeWidth="1.6"
          strokeDasharray="10 6"
        />
      )}
      <polygon
        points={projectQuadPoints(
          [
            [rugCX, rugCY - 54],
            [rugCX + 14, rugCY - 14],
            [rugCX + 54, rugCY],
            [rugCX + 14, rugCY + 14],
            [rugCX, rugCY + 54],
            [rugCX - 14, rugCY + 14],
            [rugCX - 54, rugCY],
            [rugCX - 14, rugCY - 14],
          ],
          roomSize
        )}
        fill={isW12 ? '#FEF08A' : '#FDE047'}
        fillOpacity={isW12 ? 0.4 : 0.34}
      />
    </g>
  );
}
