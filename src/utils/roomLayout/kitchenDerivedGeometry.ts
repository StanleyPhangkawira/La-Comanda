import { ObstacleRect } from '../../engine/floorPathfinding';
import {
  CustomRoomLayout,
  getCustomRoomCanonicalExtents,
  KitchenPassSide,
} from '../customRoomCore';

function clampVal(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export interface CustomKitchenDerivedGeometry {
  passLeftX: number;
  passRightX: number;
  passTopY: number;
  passBotY: number;
  passSlotCenterX: number;
  passSlotYs: readonly number[];
  bellX: number;
  bellY: number;
  alcoveX: number;
  alcoveY: number;
  stoveX: number;
  stoveY: number;
  chefStoveX: number;
  chefStoveY: number;
  chefAisleX: number;
  chefPlaceX: number;
  passWalkX: number;
  passWalkY: number;
  kitchenLeftX: number;
  kitchenRightX: number;
  kitchenTopY: number;
  kitchenBotY: number;
  kitchenObstacle: ObstacleRect;
  passSide: KitchenPassSide;
}

export function deriveKitchenGeometry(layout: CustomRoomLayout): CustomKitchenDerivedGeometry {
  const ext = getCustomRoomCanonicalExtents(layout);
  const kx = layout.kitchenZone.x;
  const ky = layout.kitchenZone.y;
  const passSide = layout.kitchenZone.passSide;
  const chefSign = passSide === 'left' ? 1 : -1;

  const passHalfW = 50;
  const passHalfH = 168;
  const passLeftX = Math.round(kx - passHalfW);
  const passRightX = Math.round(kx + passHalfW);
  const passTopY = Math.round(ky - passHalfH);
  const passBotY = Math.round(ky + passHalfH);
  const passSlotYs: readonly number[] = [
    Math.round(ky - 102),
    Math.round(ky - 34),
    Math.round(ky + 34),
    Math.round(ky + 102),
  ];

  const bellX = Math.round(kx);
  const bellY = Math.round(passTopY - 16);

  const alcoveX = Math.round(kx + chefSign * 70);
  const alcoveY = Math.round(passTopY - 96);
  const stoveX = Math.round(kx + chefSign * 144);
  const stoveY = Math.round(passTopY - 64);

  const chefStoveX = Math.round(kx + chefSign * 94);
  const chefStoveY = Math.round(passTopY - 38);
  const chefAisleX = Math.round(kx + chefSign * 102);
  const chefPlaceX = Math.round(kx + chefSign * 74);

  const walkMinX = ext.canonLeftX + 26;
  const walkMaxX = ext.canonRightX - 26;
  const rawPassWalkX = Math.round(kx - chefSign * 82);
  const passWalkX = clampVal(rawPassWalkX, walkMinX + 6, walkMaxX - 6);
  const passWalkY = Math.round(ky);

  const kitchenLeftX = Math.round(
    passSide === 'left' ? kx - 56 : kx - 196
  );
  const kitchenRightX = Math.round(
    passSide === 'left' ? kx + 196 : kx + 56
  );
  const kitchenTopY = Math.max(ext.canonTopY + 4, Math.round(passTopY - 142));
  const kitchenBotY = Math.min(ext.canonBotY - 4, Math.round(passBotY + 18));

  // Obstacle covers the pass counter + chef workspace + stove while keeping passWalkX clear
  const obsLeft = passSide === 'left' ? passLeftX - 8 : Math.min(passLeftX - 8, stoveX - 42);
  const obsRight = passSide === 'left' ? Math.max(passRightX + 8, stoveX + 42) : passRightX + 8;
  const obsTop = Math.min(passTopY - 16, alcoveY - 40);
  const obsBottom = passBotY + 12;

  return {
    passLeftX,
    passRightX,
    passTopY,
    passBotY,
    passSlotCenterX: Math.round(kx),
    passSlotYs,
    bellX,
    bellY,
    alcoveX,
    alcoveY,
    stoveX,
    stoveY,
    chefStoveX,
    chefStoveY,
    chefAisleX,
    chefPlaceX,
    passWalkX,
    passWalkY,
    kitchenLeftX,
    kitchenRightX,
    kitchenTopY,
    kitchenBotY,
    kitchenObstacle: {
      left: obsLeft,
      right: obsRight,
      top: obsTop,
      bottom: obsBottom,
    },
    passSide,
  };
}

export function deriveWaitingSlotYs(layout: CustomRoomLayout): readonly number[] {
  const { topY, spacingY } = layout.waitingZone;
  return Array.from({ length: 6 }, (_, i) => Math.round(topY + i * spacingY));
}

export function deriveWaitingZoneRect(layout: CustomRoomLayout): ObstacleRect {
  const slotYs = deriveWaitingSlotYs(layout);
  const wx = layout.waitingZone.x;
  return {
    left: Math.round(wx - 62),
    right: Math.round(wx + 62),
    top: Math.round(slotYs[0] - 32),
    bottom: Math.round(slotYs[slotYs.length - 1] + 36),
  };
}
