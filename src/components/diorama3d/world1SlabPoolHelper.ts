import * as THREE from 'three';
import {
  FloorSlab,
  RoomCustomizationExtra,
  RoomStaircase,
  RoomWallPanel,
} from '../../utils/roomCustomizationTypes';
import {
  resolveSmartDeckContext,
  SmartDeckRoomBounds,
} from '../../utils/editor/cozyContextRules';
import {
  floorSlabToElevationZone,
  getSlabBounds,
} from '../../utils/editor/floorSlabModel';
import { canonToWorld3D } from './world1CameraMath';
import {
  buildSmartElevationZoneGroup3D,
  computeSmartDeckGeomKey,
} from './world1DeckMeshBuilder';
import { buildFloorSlabGroup3D } from './world1FreeFloorSlabBuilder';

export interface CustomExtrasPoolStats {
  propRebuilds: number;
  elevRebuilds: number;
  multiFloorRebuilds: number;
}

export interface CustomExtrasSyncOptions {
  floorSlabs?: readonly FloorSlab[];
  defaultFloorSwatchId?: string | null;
  staircases?: readonly RoomStaircase[];
}

export interface PooledEntityEntry {
  group: THREE.Group;
  geomKey: string;
  dispose: () => void;
}

export function pruneInactivePoolEntries(
  parentGroup: THREE.Group,
  pool: Map<string, PooledEntityEntry>,
  activeIds: Set<string>
): void {
  for (const [id, entry] of pool.entries()) {
    if (!activeIds.has(id)) {
      parentGroup.remove(entry.group);
      entry.dispose();
      pool.delete(id);
    }
  }
}

export function computeFloorSlabGeomKey(
  slab: FloorSlab,
  cx: number,
  cy: number,
  usePbr: boolean,
  activeMaterials?: RoomCustomizationExtra['activeMaterials'],
  defaultFloorSwatchId?: string | null,
  staircases?: readonly RoomStaircase[],
  wallPanels?: readonly RoomWallPanel[]
): string {
  const relContour = slab.contour
    .map(([px, py]) => `${Math.round(px - cx)},${Math.round(py - cy)}`)
    .join(';');
  const relHoles = (slab.holes ?? [])
    .map((h) => h.map(([hx, hy]) => `${Math.round(hx - cx)},${Math.round(hy - cy)}`).join(';'))
    .join('/');
  const stairSig = (staircases ?? [])
    .filter((s) => Math.abs(s.topY - slab.elevationY) <= 28)
    .map((s) => `${Math.round(s.x)},${Math.round(s.y)},${Math.round(s.width)},${Math.round(s.run)},${s.rotationY.toFixed(2)}`)
    .join(';');
  const wallSig = (wallPanels ?? [])
    .map((w) => `${Math.round(w.x)},${Math.round(w.y)},${Math.round(w.length)},${w.rotationY.toFixed(2)}`)
    .join(';');
  return [
    'slab',
    slab.kind,
    Math.round(slab.elevationY),
    slab.supportStyle,
    slab.railingMode,
    slab.railingStyleId ?? '',
    slab.hasSteps ? 1 : 0,
    slab.materialStyle ?? '',
    slab.floorMaterialId ?? '',
    slab.fasciaHex ?? '',
    slab.trimHex ?? '',
    activeMaterials?.floor ?? '',
    activeMaterials?.trim ?? '',
    defaultFloorSwatchId ?? '',
    usePbr ? 1 : 0,
    relContour,
    relHoles,
    stairSig,
    wallSig,
  ].join('|');
}

export function updateSlabTopUvOffset(group: THREE.Group, wx: number, wz: number): void {
  const topMat = group.userData.topMat as
    | THREE.MeshBasicMaterial
    | THREE.MeshStandardMaterial
    | undefined;
  const tw = Number(group.userData.tileW ?? 0);
  const th = Number(group.userData.tileH ?? 0);
  const ox = Number(group.userData.uvOriginWx ?? wx);
  const oz = Number(group.userData.uvOriginWz ?? wz);
  if (topMat?.map && tw > 0 && th > 0) {
    topMat.map.offset.set((wx - ox) / tw, -(wz - oz) / th);
  }
}

export function syncPooledFloorSlabs(params: {
  group: THREE.Group;
  elevPool: Map<string, PooledEntityEntry>;
  stats: CustomExtrasPoolStats;
  slabs: readonly FloorSlab[];
  usePbr: boolean;
  activeMaterials?: RoomCustomizationExtra['activeMaterials'];
  roomBounds?: SmartDeckRoomBounds | null;
  wallPanels?: readonly RoomWallPanel[];
  defaultFloorSwatchId?: string | null;
  staircases?: readonly RoomStaircase[];
}): void {
  const {
    group,
    elevPool,
    stats,
    slabs,
    usePbr,
    activeMaterials,
    roomBounds,
    wallPanels,
    defaultFloorSwatchId,
    staircases,
  } = params;
  const activeIds = new Set<string>();
  const groundSlabs = slabs.filter((s) => s.kind === 'GROUND');
  const primaryGroundId = (
    groundSlabs.find((s) => s.id === 'ground_main') ?? groundSlabs[0]
  )?.id;

  const nonPrimary = slabs.filter((s) => s.id !== primaryGroundId);
  const platformZones = nonPrimary
    .filter((s) => s.kind === 'PLATFORM' || s.kind === 'SUNKEN')
    .map(floorSlabToElevationZone);

  for (const slab of nonPrimary) {
    activeIds.add(slab.id);
    const b = getSlabBounds(slab);
    const [wx, , wz] = canonToWorld3D(b.centerX, b.centerY, 0);

    const useSmartDeck =
      (slab.kind === 'PLATFORM' || slab.kind === 'SUNKEN') &&
      slab.contour.length <= 4 &&
      (!slab.holes || slab.holes.length === 0) &&
      !slab.fasciaHex &&
      !slab.trimHex &&
      !slab.railingStyleId;

    if (useSmartDeck) {
      const ez = floorSlabToElevationZone(slab);
      const smartCtx = resolveSmartDeckContext(ez, platformZones, roomBounds, wallPanels);
      const geomKey = `smart|${computeSmartDeckGeomKey(
        ez,
        usePbr,
        activeMaterials,
        smartCtx,
        defaultFloorSwatchId
      )}`;
      const existing = elevPool.get(slab.id);
      if (existing && existing.geomKey === geomKey) {
        existing.group.position.set(wx, 0, wz);
        existing.group.userData.storyElevY = slab.elevationY;
        continue;
      }
      if (existing) {
        group.remove(existing.group);
        existing.dispose();
      }
      const built = buildSmartElevationZoneGroup3D(
        ez,
        usePbr,
        activeMaterials,
        smartCtx,
        defaultFloorSwatchId
      );
      built.group.userData.storyElevY = slab.elevationY;
      group.add(built.group);
      elevPool.set(slab.id, { group: built.group, geomKey, dispose: built.dispose });
      stats.elevRebuilds += 1;
    } else {
      const geomKey = computeFloorSlabGeomKey(
        slab,
        b.centerX,
        b.centerY,
        usePbr,
        activeMaterials,
        defaultFloorSwatchId,
        staircases,
        wallPanels
      );
      const existing = elevPool.get(slab.id);
      if (existing && existing.geomKey === geomKey) {
        existing.group.position.set(wx, 0, wz);
        existing.group.userData.storyElevY = slab.elevationY;
        updateSlabTopUvOffset(existing.group, wx, wz);
        continue;
      }
      if (existing) {
        group.remove(existing.group);
        existing.dispose();
      }
      const built = buildFloorSlabGroup3D(slab, {
        usePbr,
        activeMaterials,
        defaultFloorSwatchId,
        staircases,
        wallPanels,
      });
      built.group.userData.storyElevY = slab.elevationY;
      group.add(built.group);
      elevPool.set(slab.id, { group: built.group, geomKey, dispose: built.dispose });
      stats.elevRebuilds += 1;
    }
  }

  pruneInactivePoolEntries(group, elevPool, activeIds);
}
