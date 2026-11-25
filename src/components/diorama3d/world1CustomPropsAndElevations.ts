import * as THREE from 'three';
import {
  RoomCustomizationExtra,
  RoomCustomProp,
  RoomElevationZone,
  RoomWallPanel,
} from '../../utils/roomCustomizationTypes';
import type {
  FloorZoneNode,
  ZonePortal,
} from '../../engine/topology/floorZoneGraphTypes';
import { getCrossWorldMaterialById } from '../../utils/editor/crossWorldMaterials';
import {
  resolveSmartDeckContext,
  SmartDeckRoomBounds,
} from '../../utils/editor/cozyContextRules';
import { canonToWorld3D } from './world1CameraMath';
import { createExperimentalPbrFactory } from './experimental/experimentalPbrMaterials';
import { buildZoneStairsAndRailings3D } from './zoneStairsAndRailings3D';
import {
  buildCustomPropGroup3D,
  computePropGeomKey,
} from './world1CustomPropMeshes';
import {
  buildSmartElevationZoneGroup3D,
  computeSmartDeckGeomKey,
} from './world1DeckMeshBuilder';

export interface CustomExtrasPoolStats {
  propRebuilds: number;
  elevRebuilds: number;
  multiFloorRebuilds: number;
}

export interface World1CustomPropsAndElevationsHandle {
  group: THREE.Group;
  sync: (
    elevationZones: readonly RoomElevationZone[],
    customProps: readonly RoomCustomProp[],
    usePbr: boolean,
    revisionKey?: number,
    floorZones?: readonly FloorZoneNode[],
    zonePortals?: readonly ZonePortal[],
    activeMaterials?: RoomCustomizationExtra['activeMaterials'],
    roomBounds?: SmartDeckRoomBounds | null,
    wallPanels?: readonly RoomWallPanel[]
  ) => void;
  getPoolStats?: () => CustomExtrasPoolStats;
  dispose: () => void;
}

interface PooledEntityEntry {
  group: THREE.Group;
  geomKey: string;
  dispose: () => void;
}

/**
 * Per-ID pooled 3D manager for Room Editor elevation platforms, placeable decorative props,
 * and multi-floor wings/staircases.
 * Dragging/rotating/scaling props or moving decks mutates transforms in-place at 60fps
 * with zero geometry rebuilds and zero GPU buffer thrashing.
 */
export function createWorld1CustomPropsAndElevations(): World1CustomPropsAndElevationsHandle {
  const group = new THREE.Group();
  group.name = 'room_editor_custom_extras_3d';

  const elevPool = new Map<string, PooledEntityEntry>();
  const propPool = new Map<string, PooledEntityEntry>();
  let multiFloorGroup: THREE.Group | null = null;
  let multiFloorCleanup: (() => void) | null = null;
  let lastMultiFloorSig = '';

  let lastFastSig = '';
  const stats: CustomExtrasPoolStats = {
    propRebuilds: 0,
    elevRebuilds: 0,
    multiFloorRebuilds: 0,
  };

  const syncElevationPool = (
    zones: readonly RoomElevationZone[],
    usePbr: boolean,
    activeMaterials?: RoomCustomizationExtra['activeMaterials'],
    roomBounds?: SmartDeckRoomBounds | null,
    wallPanels?: readonly RoomWallPanel[]
  ) => {
    const activeIds = new Set<string>();
    for (const z of zones) {
      activeIds.add(z.id);
      const smartCtx = resolveSmartDeckContext(z, zones, roomBounds, wallPanels);
      const geomKey = computeSmartDeckGeomKey(z, usePbr, activeMaterials, smartCtx);
      const existing = elevPool.get(z.id);
      if (existing && existing.geomKey === geomKey) {
        const [wx, , wz] = canonToWorld3D(z.x, z.y, 0);
        existing.group.position.set(wx, 0, wz);
        continue;
      }
      if (existing) {
        group.remove(existing.group);
        existing.dispose();
      }
      const built = buildSmartElevationZoneGroup3D(z, usePbr, activeMaterials, smartCtx);
      group.add(built.group);
      elevPool.set(z.id, { group: built.group, geomKey, dispose: built.dispose });
      stats.elevRebuilds += 1;
    }

    for (const [id, entry] of elevPool.entries()) {
      if (!activeIds.has(id)) {
        group.remove(entry.group);
        entry.dispose();
        elevPool.delete(id);
      }
    }
  };

  const syncPropPool = (props: readonly RoomCustomProp[], usePbr: boolean) => {
    const activeIds = new Set<string>();
    for (const p of props) {
      activeIds.add(p.id);
      const geomKey = computePropGeomKey(p, usePbr);
      const existing = propPool.get(p.id);
      if (existing && existing.geomKey === geomKey) {
        const [wx, , wz] = canonToWorld3D(p.x, p.y, 0);
        const baseY = p.surfaceElevationY ?? 0;
        existing.group.position.set(wx, baseY, wz);
        existing.group.rotation.y = p.rotation;
        existing.group.scale.setScalar(p.scale);
        existing.group.userData.baseY = baseY;
        existing.group.userData.baseScale = p.scale;
        continue;
      }
      if (existing) {
        group.remove(existing.group);
        existing.dispose();
      }
      const built = buildCustomPropGroup3D(p, usePbr);
      group.add(built.group);
      propPool.set(p.id, { group: built.group, geomKey, dispose: built.dispose });
      stats.propRebuilds += 1;
    }

    for (const [id, entry] of propPool.entries()) {
      if (!activeIds.has(id)) {
        group.remove(entry.group);
        entry.dispose();
        propPool.delete(id);
      }
    }
  };

  const syncMultiFloor = (
    floorZones: readonly FloorZoneNode[],
    zonePortals: readonly ZonePortal[],
    usePbr: boolean,
    activeMaterials?: RoomCustomizationExtra['activeMaterials']
  ) => {
    const sig =
      floorZones.length === 0 && zonePortals.length === 0
        ? 'EMPTY'
        : `${usePbr ? 1 : 0}|${activeMaterials?.floor ?? ''}|${activeMaterials?.wall ?? ''}|${activeMaterials?.trim ?? ''}|${JSON.stringify({ fz: floorZones, zp: zonePortals })}`;
    if (sig === lastMultiFloorSig) return;
    lastMultiFloorSig = sig;

    if (multiFloorGroup) {
      group.remove(multiFloorGroup);
      multiFloorGroup = null;
    }
    multiFloorCleanup?.();
    multiFloorCleanup = null;

    if (floorZones.length === 0 && zonePortals.length === 0) return;

    const f = createExperimentalPbrFactory();
    const floorSw = getCrossWorldMaterialById(activeMaterials?.floor);
    const wallSw = getCrossWorldMaterialById(activeMaterials?.wall);
    const trimSw = getCrossWorldMaterialById(activeMaterials?.trim);
    multiFloorGroup = buildZoneStairsAndRailings3D({
      f,
      zones: floorZones,
      portals: zonePortals,
      usePbr,
      resolveColors: (zone) => {
        const zFloor = getCrossWorldMaterialById(zone?.floorMaterialId) ?? floorSw;
        const zWall = getCrossWorldMaterialById(zone?.wallMaterialId) ?? wallSw;
        return {
          floor: zFloor?.primaryHex,
          trim: zWall?.secondaryHex ?? trimSw?.secondaryHex,
          rail: trimSw?.primaryHex ?? zFloor?.trimHex,
          stair: zFloor?.secondaryHex ?? trimSw?.primaryHex,
        };
      },
    });
    group.add(multiFloorGroup);
    multiFloorCleanup = () => f.dispose();
    stats.multiFloorRebuilds += 1;
  };

  const sync: World1CustomPropsAndElevationsHandle['sync'] = (
    zones,
    props,
    usePbr,
    revisionKey,
    floorZones = [],
    zonePortals = [],
    activeMaterials,
    roomBounds,
    wallPanels
  ) => {
    const matKey = `${activeMaterials?.floor ?? ''}|${activeMaterials?.wall ?? ''}|${activeMaterials?.trim ?? ''}`;
    const boundsKey = roomBounds
      ? `${Math.round(roomBounds.leftX)}:${Math.round(roomBounds.rightX)}:${Math.round(roomBounds.topY)}:${Math.round(roomBounds.botY)}`
      : '';
    if (revisionKey !== undefined) {
      const fastSig = `${revisionKey}|${zones.length}|${props.length}|${floorZones.length}|${zonePortals.length}|${wallPanels?.length ?? 0}|${matKey}|${boundsKey}|${usePbr ? 1 : 0}`;
      if (fastSig === lastFastSig) return;
      lastFastSig = fastSig;
    }

    syncElevationPool(zones, usePbr, activeMaterials, roomBounds, wallPanels);
    syncPropPool(props, usePbr);
    syncMultiFloor(floorZones, zonePortals, usePbr, activeMaterials);
  };

  const dispose = () => {
    for (const entry of elevPool.values()) {
      group.remove(entry.group);
      entry.dispose();
    }
    elevPool.clear();
    for (const entry of propPool.values()) {
      group.remove(entry.group);
      entry.dispose();
    }
    propPool.clear();
    if (multiFloorGroup) {
      group.remove(multiFloorGroup);
      multiFloorGroup = null;
    }
    multiFloorCleanup?.();
    multiFloorCleanup = null;
    lastMultiFloorSig = '';
    lastFastSig = '';
    group.clear();
  };

  return {
    group,
    sync,
    getPoolStats: () => ({ ...stats }),
    dispose,
  };
}
