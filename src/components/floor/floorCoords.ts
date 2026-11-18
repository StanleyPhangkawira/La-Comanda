import {
  CookingTicket,
  CustomerParty,
  SeatedCustomer,
  TableCapacity,
  TableSlot,
} from '../../types/game';

export type DrinkTarget =
  | { kind: 'WAITING'; partyId: string }
  | { kind: 'TABLE'; slotIndex: number };

export type DragState =
  | {
      type: 'PARTY';
      party: CustomerParty;
      svgX: number;
      svgY: number;
      hoveredTableIdx: number | null;
      spinAnchorX: number | null;
      previewSlots: Array<SeatedCustomer | null> | null;
    }
  | {
      type: 'DRINK';
      svgX: number;
      svgY: number;
    }
  | {
      type: 'DESSERT';
      svgX: number;
      svgY: number;
    }
  | {
      type: 'TAPAS';
      svgX: number;
      svgY: number;
    }
  | {
      type: 'STYLIST';
      svgX: number;
      svgY: number;
    }
  | {
      type: 'TRAY';
      ticket: CookingTicket;
      svgX: number;
      svgY: number;
    };

export type DropHitTarget =
  | { kind: 'PACKAGING' }
  | { kind: 'TABLE'; slot: TableSlot }
  | { kind: 'WAITING'; party: CustomerParty }
  | null;

export const FLOOR_COORDS = {
  VIEWBOX_W: 1440,
  VIEWBOX_H: 820,
  WAITING_X: 114,
  WAITING_SLOT_Y: [184, 280, 376, 472, 568, 664] as const,
  PASS_WALK_X: 1124,
  PASS_WALK_Y: 390,
  CHEF_X: 1296,
  CHEF_Y: 178,
  COOLER_X: 1204,
  COOLER_Y: 612,
  COOLER_WALK_X: 1124,
  COOLER_WALK_Y: 612,
  DESSERT_X: 1188,
  DESSERT_Y: 742,
  DESSERT_WALK_X: 1124,
  DESSERT_WALK_Y: 742,
  TAPAS_X: 1292,
  TAPAS_Y: 742,
  TAPAS_WALK_X: 1124,
  TAPAS_WALK_Y: 742,
  PODIUM_X: 114,
  PODIUM_Y: 112,
  PODIUM_WALK_X: 204,
  PODIUM_WALK_Y: 124,
  PANEL_X: 1394,
  PANEL_Y: 682,
  PANEL_WALK_X: 1336,
  PANEL_WALK_Y: 682,
  VINYL_X: 438,
  VINYL_Y: 674,
  VINYL_WALK_X: 438,
  VINYL_WALK_Y: 626,
  PACKAGING_X: 605,
  PACKAGING_Y: 674,
  PACKAGING_WALK_X: 605,
  PACKAGING_WALK_Y: 626,
  PHONE_X: 775,
  PHONE_Y: 674,
  PHONE_WALK_X: 775,
  PHONE_WALK_Y: 626,
  STYLIST_X: 302,
  STYLIST_Y: 756,
};

export function getFloorPodiumAndQueueCoords(isMobile: boolean) {
  if (!isMobile) {
    return {
      podiumX: FLOOR_COORDS.PODIUM_X,
      podiumY: FLOOR_COORDS.PODIUM_Y,
      podiumWalkX: FLOOR_COORDS.PODIUM_WALK_X,
      podiumWalkY: FLOOR_COORDS.PODIUM_WALK_Y,
      waitingSlotY: FLOOR_COORDS.WAITING_SLOT_Y as readonly number[],
    };
  }
  return {
    podiumX: FLOOR_COORDS.PODIUM_X,
    podiumY: 160,
    podiumWalkX: FLOOR_COORDS.PODIUM_WALK_X,
    podiumWalkY: 164,
    waitingSlotY: [236, 320, 404, 488, 572, 656] as readonly number[],
  };
}

export const PASS_SLOT_Y = [264, 332, 400, 468];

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
  if (capacity === 6) {
    return [
      { x: -112, y: -42, side: 'left', facing: 'right', dishX: -35, dishY: -32 },
      { x: 112, y: -42, side: 'right', facing: 'left', dishX: 35, dishY: -32 },
      { x: -112, y: 0, side: 'left', facing: 'right', dishX: -35, dishY: 0 },
      { x: 112, y: 0, side: 'right', facing: 'left', dishX: 35, dishY: 0 },
      { x: -112, y: 42, side: 'left', facing: 'right', dishX: -35, dishY: 32 },
      { x: 112, y: 42, side: 'right', facing: 'left', dishX: 35, dishY: 32 },
    ];
  }
  return capacity === 4
    ? [
        { x: -110, y: -32, side: 'left', facing: 'right', dishX: -34, dishY: -22 },
        { x: 110, y: -32, side: 'right', facing: 'left', dishX: 34, dishY: -22 },
        { x: -110, y: 32, side: 'left', facing: 'right', dishX: -34, dishY: 22 },
        { x: 110, y: 32, side: 'right', facing: 'left', dishX: 34, dishY: 22 },
      ]
    : [
        { x: -102, y: 0, side: 'left', facing: 'right', dishX: -32, dishY: 0 },
        { x: 102, y: 0, side: 'right', facing: 'left', dishX: 32, dishY: 0 },
      ];
}

/**
 * Front-facing waiting party offsets on the Host Stand rug
 */
export function getWaitingClusterOffsets(count: number): Array<{ dx: number; dy: number }> {
  if (count === 1) return [{ dx: 0, dy: 4 }];
  if (count === 2) {
    return [
      { dx: -20, dy: 4 },
      { dx: 20, dy: 4 },
    ];
  }
  if (count === 3) {
    return [
      { dx: -34, dy: 4 },
      { dx: 0, dy: 4 },
      { dx: 34, dy: 4 },
    ];
  }
  if (count === 4) {
    return [
      { dx: -48, dy: 4 },
      { dx: -16, dy: 4 },
      { dx: 16, dy: 4 },
      { dx: 48, dy: 4 },
    ];
  }
  if (count === 5) {
    return [
      { dx: -60, dy: 4 },
      { dx: -30, dy: 4 },
      { dx: 0, dy: 4 },
      { dx: 30, dy: 4 },
      { dx: 60, dy: 4 },
    ];
  }
  return [
    { dx: -70, dy: 4 },
    { dx: -42, dy: 4 },
    { dx: -14, dy: 4 },
    { dx: 14, dy: 4 },
    { dx: 42, dy: 4 },
    { dx: 70, dy: 4 },
  ];
}
