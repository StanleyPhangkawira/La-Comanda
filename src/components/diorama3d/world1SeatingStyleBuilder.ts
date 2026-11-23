import * as THREE from 'three';
import { TableSlot } from '../../types/game';
import { TableSeatingStyle } from '../../utils/roomCustomizationTypes';
import { FloorTopologyContext } from '../../engine/floorTopology';

export interface World1SeatingStyleOverlayHandle {
  group: THREE.Group;
  sync: (
    slots: readonly TableSlot[],
    stylesBySlot: Record<number, TableSeatingStyle> | undefined,
    usePbr: boolean,
    topology?: FloorTopologyContext,
    revision?: number
  ) => void;
  dispose: () => void;
}

/**
 * Legacy Booth & Barista 3D overlay manager (retired — kept as a lightweight no-op handle).
 */
export function createWorld1SeatingStyleOverlay(): World1SeatingStyleOverlayHandle {
  const group = new THREE.Group();
  group.name = 'seating_styles_3d';
  return {
    group,
    sync: () => {},
    dispose: () => {},
  };
}
