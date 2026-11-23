import type { TableCapacity } from '../../types/game';

export interface PerspectiveTileQuad {
  points: string;
  alt: boolean;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function buildPerspectiveFloorTiles(
  topY: number,
  botY: number,
  topLeftX: number,
  topRightX: number,
  botLeftX: number,
  botRightX: number,
  cols: number,
  rows: number
): PerspectiveTileQuad[] {
  const quads: PerspectiveTileQuad[] = [];
  const depthCurve = (t: number) => 0.87 * t + 0.13 * t * t;

  for (let r = 0; r < rows; r++) {
    const v0 = depthCurve(r / rows);
    const v1 = depthCurve((r + 1) / rows);
    const y0 = lerp(topY, botY, v0);
    const y1 = lerp(topY, botY, v1);
    const xl0 = lerp(topLeftX, botLeftX, v0);
    const xr0 = lerp(topRightX, botRightX, v0);
    const xl1 = lerp(topLeftX, botLeftX, v1);
    const xr1 = lerp(topRightX, botRightX, v1);

    for (let c = 0; c < cols; c++) {
      const u0 = c / cols;
      const u1 = (c + 1) / cols;
      const p1x = lerp(xl0, xr0, u0);
      const p2x = lerp(xl0, xr0, u1);
      const p3x = lerp(xl1, xr1, u1);
      const p4x = lerp(xl1, xr1, u0);
      quads.push({
        points: `${p1x.toFixed(1)},${y0.toFixed(1)} ${p2x.toFixed(1)},${y0.toFixed(1)} ${p3x.toFixed(1)},${y1.toFixed(1)} ${p4x.toFixed(1)},${y1.toFixed(1)}`,
        alt: (r + c) % 2 === 1,
      });
    }
  }
  return quads;
}

export const DINING_FLOOR_TILES = buildPerspectiveFloorTiles(
  74,
  798,
  37,
  1142,
  16,
  1155,
  22,
  15
);

export const KITCHEN_FLOOR_TILES = buildPerspectiveFloorTiles(
  74,
  798,
  1148,
  1403,
  1161,
  1424,
  5,
  15
);

export function getSeatOffsetsForCapacity(capacity: TableCapacity): Array<{
  x: number;
  y: number;
  side: 'left' | 'right';
  facing: 'left' | 'right';
  dishX: number;
  dishY: number;
}> {
  if (capacity === 8) {
    return [
      { x: -168, y: 26, side: 'left', facing: 'right', dishX: -168, dishY: -8 },
      { x: -120, y: 26, side: 'left', facing: 'right', dishX: -120, dishY: -8 },
      { x: -72, y: 26, side: 'left', facing: 'right', dishX: -72, dishY: -8 },
      { x: -24, y: 26, side: 'left', facing: 'right', dishX: -24, dishY: -8 },
      { x: 24, y: 26, side: 'right', facing: 'left', dishX: 24, dishY: -8 },
      { x: 72, y: 26, side: 'right', facing: 'left', dishX: 72, dishY: -8 },
      { x: 120, y: 26, side: 'right', facing: 'left', dishX: 120, dishY: -8 },
      { x: 168, y: 26, side: 'right', facing: 'left', dishX: 168, dishY: -8 },
    ];
  }
  if (capacity === 6) {
    return [
      { x: -98, y: -42, side: 'left', facing: 'right', dishX: -35, dishY: -32 },
      { x: 98, y: -42, side: 'right', facing: 'left', dishX: 35, dishY: -32 },
      { x: -98, y: 0, side: 'left', facing: 'right', dishX: -35, dishY: 0 },
      { x: 98, y: 0, side: 'right', facing: 'left', dishX: 35, dishY: 0 },
      { x: -98, y: 42, side: 'left', facing: 'right', dishX: -35, dishY: 32 },
      { x: 98, y: 42, side: 'right', facing: 'left', dishX: 35, dishY: 32 },
    ];
  }
  return capacity === 4
    ? [
        { x: -96, y: -32, side: 'left', facing: 'right', dishX: -34, dishY: -22 },
        { x: 96, y: -32, side: 'right', facing: 'left', dishX: 34, dishY: -22 },
        { x: -96, y: 32, side: 'left', facing: 'right', dishX: -34, dishY: 22 },
        { x: 96, y: 32, side: 'right', facing: 'left', dishX: 34, dishY: 22 },
      ]
    : [
        { x: -88, y: 0, side: 'left', facing: 'right', dishX: -32, dishY: 0 },
        { x: 88, y: 0, side: 'right', facing: 'left', dishX: 32, dishY: 0 },
      ];
}

/**
 * Front-facing waiting party offsets on the Host Stand rug.
 */
export function getWaitingClusterOffsets(count: number): Array<{ dx: number; dy: number }> {
  if (count === 1) return [{ dx: 0, dy: 4 }];
  if (count === 2) {
    return [
      { dx: -26, dy: 4 },
      { dx: 26, dy: 4 },
    ];
  }
  if (count === 3) {
    return [
      { dx: -44, dy: 4 },
      { dx: 0, dy: 4 },
      { dx: 44, dy: 4 },
    ];
  }
  if (count === 4) {
    return [
      { dx: -57, dy: 4 },
      { dx: -19, dy: 4 },
      { dx: 19, dy: 4 },
      { dx: 57, dy: 4 },
    ];
  }
  if (count === 5) {
    return [
      { dx: -68, dy: 4 },
      { dx: -34, dy: 4 },
      { dx: 0, dy: 4 },
      { dx: 34, dy: 4 },
      { dx: 68, dy: 4 },
    ];
  }
  return [
    { dx: -75, dy: 4 },
    { dx: -45, dy: 4 },
    { dx: -15, dy: 4 },
    { dx: 15, dy: 4 },
    { dx: 45, dy: 4 },
    { dx: 75, dy: 4 },
  ];
}
