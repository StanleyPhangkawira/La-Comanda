import { FloorRoomSize } from '../../components/floor/floorCoords';
import { CustomRoomLayout, EditableStationId } from '../customRoomCore';

export const STATION_META: Record<
  EditableStationId,
  { label: string; shortLabel: string; halfW: number; halfH: number; blocksWalk: boolean }
> = {
  podium: { label: 'Host Podium', shortLabel: 'Podium', halfW: 36, halfH: 30, blocksWalk: true },
  door: { label: 'Entrance Door', shortLabel: 'Door', halfW: 54, halfH: 22, blocksWalk: false },
  cooler: { label: 'Drink Cooler', shortLabel: 'Cooler', halfW: 54, halfH: 50, blocksWalk: true },
  dessert: { label: 'Dessert Stand', shortLabel: 'Dessert', halfW: 40, halfH: 28, blocksWalk: true },
  tapas: { label: 'Tapas Stand', shortLabel: 'Tapas', halfW: 40, halfH: 28, blocksWalk: true },
  vinyl: { label: 'Acoustic Vinyl', shortLabel: 'Vinyl', halfW: 46, halfH: 20, blocksWalk: true },
  packaging: {
    label: 'Packaging Table',
    shortLabel: 'Packaging',
    halfW: 56,
    halfH: 20,
    blocksWalk: true,
  },
  phone: { label: 'Phone Station', shortLabel: 'Phone', halfW: 46, halfH: 20, blocksWalk: true },
  stylist: { label: 'Bistro Stylist', shortLabel: 'Stylist', halfW: 32, halfH: 32, blocksWalk: false },
  panel: { label: 'Breaker Panel', shortLabel: 'Breaker', halfW: 32, halfH: 36, blocksWalk: false },
};

export const ALL_EDITABLE_STATIONS: readonly EditableStationId[] = [
  'podium',
  'door',
  'cooler',
  'dessert',
  'tapas',
  'vinyl',
  'packaging',
  'phone',
  'stylist',
  'panel',
];

// ============================================================================
// ACTIVE PLAYTEST OVERRIDE REGISTRY
// ============================================================================
// Kept strictly null outside of Playtest custom-room sessions so Campaign,
// Shift, and Inspect modes preserve 100% original geometry & pathfinding.
let activeCustomRoomLayout: CustomRoomLayout | null = null;

export function setActiveCustomRoomLayout(layout: CustomRoomLayout | null): void {
  activeCustomRoomLayout = layout;
}

export function getActiveCustomRoomLayout(): CustomRoomLayout | null {
  return activeCustomRoomLayout;
}

function clampVal(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function snapVal(v: number, step: number): number {
  return step > 1 ? Math.round(v / step) * step : Math.round(v);
}

import { TableCapacity, TableSlot } from '../../types/game';

export function createDefaultCustomRoomLayout(
  roomSize: FloorRoomSize = 'STANDARD'
): CustomRoomLayout {
  if (roomSize === 'EXPANDED') {
    return {
      version: 1,
      roomWidth: 1720,
      roomHeight: 840,
      waitingZone: {
        x: -24,
        topY: 146,
        spacingY: 102,
      },
      kitchenZone: {
        x: 1346,
        y: 410,
        passSide: 'left',
      },
      stations: {
        podium: { x: -24, y: 66 },
        door: { x: -24, y: 822 },
        cooler: { x: 1344, y: 668 },
        dessert: { x: 1328, y: 796 },
        tapas: { x: 1444, y: 796 },
        vinyl: { x: 390, y: 768 },
        packaging: { x: 620, y: 768 },
        phone: { x: 850, y: 768 },
        stylist: { x: 210, y: 812 },
        panel: { x: 1540, y: 720 },
      },
    };
  }

  return {
    version: 1,
    roomWidth: 1416,
    roomHeight: 724,
    waitingZone: {
      x: 114,
      topY: 184,
      spacingY: 96,
    },
    kitchenZone: {
      x: 1204,
      y: 391,
      passSide: 'left',
    },
    stations: {
      podium: { x: 114, y: 112 },
      door: { x: 106, y: 774 },
      cooler: { x: 1204, y: 612 },
      dessert: { x: 1188, y: 742 },
      tapas: { x: 1292, y: 742 },
      vinyl: { x: 438, y: 674 },
      packaging: { x: 605, y: 674 },
      phone: { x: 775, y: 674 },
      stylist: { x: 302, y: 756 },
      panel: { x: 1394, y: 682 },
    },
  };
}
