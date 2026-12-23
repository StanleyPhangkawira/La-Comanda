import * as THREE from 'three';
import { BistroColor, TableSlot } from '../../types/game';
import { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import { getSeatOffsetsForCapacity } from '../floor/floorCoords';
import { canonToWorld3D, TABLE_3D_TOP_Y } from './world1CameraMath';
import { World1UnlitMaterialPool } from './world1LightingAndMats';
import {
  buildWorldChair3D,
  buildWorldStylistMakeover3D,
  getWorldTableShapeSpec,
  WorldChairSharedGeos,
} from './world1FurnitureStyles';
import { createFloorOutline, FloorOutlineHandle } from './world1FloorOutline';
import {
  buildSeatDish3D,
  DishSharedResources,
  DishVisualEntry,
} from './world1TableDishes3D';
import {
  buildTableReadyMenu3D,
  ReadyMenuSharedGeos,
} from './world1FoodDecaySprites3D';
import {
  buildTableBaseAndCloth3D,
  TableBodySharedGeos,
} from './world1TableMeshes3D';
import { getTableVisualDims } from '../../engine/worldMechanics';
import {
  getBarGroupId,
  getBarSlotsInGroup,
} from '../../engine/counterBarLogic';
import {
  buildPlushBoothSlot3D,
  buildScenicRimAccent3D,
  buildUnifiedCounterBarStool3D,
  ChairMaterialQuad,
  ChairVisualNode,
} from './worldSpecialSeating3D';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';

export interface TableVisualBundle {
  key: string;
  root: THREE.Group;
  chairNodes: ChairVisualNode[];
  centerpieceGroup: THREE.Group;
  stylistGroup: THREE.Group;
  stylistFlameMeshes: THREE.Mesh[];
  dirtyGroup: THREE.Group;
  dishEntries: DishVisualEntry[];
  readyMenus: THREE.Group[];
  dropOutline: FloorOutlineHandle;
  disposables: THREE.BufferGeometry[];
  localMats: THREE.Material[];
  cachedElevX?: number;
  cachedElevY?: number;
  cachedElevTopo?: unknown;
  cachedElevVal?: number;
  wasOutlineActive?: boolean;
  appliedLockedState?: boolean;
  bounceTimerSec?: number;
  bounceDurationSec?: number;
  bounceAmplitude?: number;
}

export function getTableBundleDesiredKey(
  slot: TableSlot,
  allSlots: TableSlot[],
  isFurnitureUpgraded: boolean
): string {
  const variant = slot.tableVariant ?? 'STANDARD';
  let barKey = '';
  if (variant === 'COUNTER_BAR' && (slot.barSeatIndex ?? 0) === 0) {
    const gid = getBarGroupId(slot);
    const groupSeats = gid ? getBarSlotsInGroup(allSlots, gid).length : 6;
    barKey = `_${gid ?? 'bar_0'}_${groupSeats}`;
  }
  // Exclude `slot.isLocked` from geometry bundle key so unlocking swaps materials in-place
  // in <0.05ms instead of tearing down & rebuilding the entire 3D table mid-frame!
  return `${slot.capacity}_${variant}_${slot.barSeatIndex ?? 0}${barKey}_${slot.isScenic ? 1 : 0}_${isFurnitureUpgraded ? 1 : 0}`;
}

export function buildTableVisualBundle(params: {
  slot: TableSlot;
  allSlots: TableSlot[];
  isFurnitureUpgraded: boolean;
  theme: Diorama2DThemeSpec;
  mats: World1UnlitMaterialPool;
  shadowMat: THREE.MeshBasicMaterial;
  flameGlowMat: THREE.MeshBasicMaterial;
  chairSharedGeos: WorldChairSharedGeos;
  tableBodyGeos: TableBodySharedGeos;
  dishResources: DishSharedResources;
  readyMenuGeos: ReadyMenuSharedGeos;
  getChairMaterials: (color: BistroColor | null, isLocked?: boolean) => ChairMaterialQuad;
  applyChairDecals: (node: ChairVisualNode, color: BistroColor | null, streak: number) => void;
  group: THREE.Group;
}): TableVisualBundle {
  const {
    slot,
    allSlots,
    isFurnitureUpgraded,
    theme,
    mats,
    shadowMat,
    flameGlowMat,
    chairSharedGeos,
    tableBodyGeos,
    dishResources,
    readyMenuGeos,
    getChairMaterials,
    applyChairDecals,
    group,
  } = params;

  const { tw, th } = getTableVisualDims(slot);
  const variant = slot.tableVariant ?? 'STANDARD';
  const disposables: THREE.BufferGeometry[] = [];
  const localMats: THREE.Material[] = [];
  const trackLocal = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackLocalMat = <T extends THREE.Material>(m: T): T => {
    localMats.push(m);
    return m;
  };

  const root = new THREE.Group();
  root.name = `table_3d_${slot.slotIndex}`;

  if (variant !== 'COUNTER_BAR') {
    const shadowW = variant === 'PLUSH_BOOTH' ? tw + 116 : tw + 38;
    const shadowD = th + 32;
    const shadow = new THREE.Mesh(trackLocal(new THREE.PlaneGeometry(shadowW, shadowD)), shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(4, 0.7, 5);
    root.add(shadow);
  }

  if (slot.isScenic) {
    root.add(buildScenicRimAccent3D({ tw, th, mats, trackLocal }));
  }

  const outlineW =
    variant === 'COUNTER_BAR' ? 104 : variant === 'PLUSH_BOOTH' ? tw + 150 : tw + 116;
  const outlineH = variant === 'COUNTER_BAR' ? 106 : th + 48;
  const dropOutline = createFloorOutline({
    width: outlineW,
    height: outlineH,
    radius: variant === 'COUNTER_BAR' ? 20 : 32,
    y: 1.4,
    z: variant === 'COUNTER_BAR' ? -2 : 3,
  });
  trackLocal(dropOutline.geo);
  trackLocalMat(dropOutline.mat);
  root.add(dropOutline.mesh);

  const shapeSpec = getWorldTableShapeSpec(theme, isFurnitureUpgraded, th);
  let centerpieceGroup: THREE.Group;
  let chairNodes: ChairVisualNode[] = [];
  const dishEntries: DishVisualEntry[] = [];
  const readyMenus: THREE.Group[] = [];
  let dirtyOffsetZ = 0;

  if (variant === 'COUNTER_BAR') {
    const gid = getBarGroupId(slot);
    const barSeatCount = gid ? getBarSlotsInGroup(allSlots, gid).length : 6;
    const built = buildUnifiedCounterBarStool3D({
      root,
      slot,
      barSeatCount,
      mats,
      shadowMat,
      getChairMaterials,
      applyChairDecals,
      trackLocal,
    });
    centerpieceGroup = built.centerpieceGroup;
    chairNodes = built.chairNodes;
    dirtyOffsetZ = built.dirtyOffsetZ;
    built.dishAnchors.forEach((anchor, aIdx) => {
      const dishEntry = buildSeatDish3D(
        dishResources,
        trackLocalMat,
        anchor.x,
        anchor.y,
        anchor.z
      );
      root.add(dishEntry.root);
      dishEntries.push(dishEntry);

      const menuProp = buildTableReadyMenu3D({
        geos: readyMenuGeos,
        mats,
        posX: anchor.x,
        posY: anchor.y + 0.3,
        posZ: anchor.z,
        yaw: (aIdx % 2 === 0 ? 1 : -1) * 0.18,
      });
      root.add(menuProp);
      readyMenus.push(menuProp);
    });
  } else if (variant === 'PLUSH_BOOTH') {
    const built = buildPlushBoothSlot3D({
      root,
      slot,
      theme,
      mats,
      shadowMat,
      getChairMaterials,
      applyChairDecals,
      trackLocal,
    });
    centerpieceGroup = built.centerpieceGroup;
    chairNodes = built.chairNodes;
    dirtyOffsetZ = built.dirtyOffsetZ;
    built.dishAnchors.forEach((anchor, aIdx) => {
      const dishEntry = buildSeatDish3D(
        dishResources,
        trackLocalMat,
        anchor.x,
        anchor.y,
        anchor.z
      );
      root.add(dishEntry.root);
      dishEntries.push(dishEntry);

      const menuProp = buildTableReadyMenu3D({
        geos: readyMenuGeos,
        mats,
        posX: anchor.x,
        posY: anchor.y + 0.3,
        posZ: anchor.z,
        yaw: (anchor.x < 0 ? 0.24 : -0.24) + (aIdx % 2 === 0 ? 0.08 : -0.08),
      });
      root.add(menuProp);
      readyMenus.push(menuProp);
    });
  } else {
    const baseBuilt = buildTableBaseAndCloth3D({
      root,
      tw,
      th,
      theme,
      shapeSpec,
      isFurnitureUpgraded,
      isLocked: false,
      mats,
      sharedGeos: tableBodyGeos,
      trackLocal,
    });
    centerpieceGroup = baseBuilt.centerpieceGroup;

    const seats = getSeatOffsetsForCapacity(slot.capacity);
    seats.forEach((seat, sIdx) => {
      const seatColor = slot.seatColors[sIdx] ?? null;
      const seatStreak = slot.seatStreaks?.[sIdx] ?? 0;
      const cMats = getChairMaterials(seatColor, false);
      const dir: -1 | 1 = seat.side === 'left' ? -1 : 1;

      const chairBuilt = buildWorldChair3D({
        dir,
        theme,
        isFurnitureUpgraded,
        mats,
        shadowMat,
        cMats,
        shared: chairSharedGeos,
        trackLocal,
      });
      chairBuilt.group.position.set(seat.x, 0, seat.y);
      root.add(chairBuilt.group);

      const node: ChairVisualNode = {
        seatColor,
        seatStreak,
        cushionTopMesh: chairBuilt.cushionTopMesh,
        cushionFrontMesh: chairBuilt.cushionFrontMesh,
        backRestMesh: chairBuilt.backRestMesh,
        backTopMesh: chairBuilt.backTopMesh,
        armMeshes: chairBuilt.armMeshes,
        streakMesh: chairBuilt.streakMesh,
        suitTopMesh: chairBuilt.suitTopMesh,
        suitSideMesh: chairBuilt.suitSideMesh,
      };
      applyChairDecals(node, seatColor, seatStreak);
      chairNodes.push(node);

      const dishEntry = buildSeatDish3D(
        dishResources,
        trackLocalMat,
        seat.dishX,
        TABLE_3D_TOP_Y + 0.5,
        seat.dishY
      );
      root.add(dishEntry.root);
      dishEntries.push(dishEntry);

      const menuProp = buildTableReadyMenu3D({
        geos: readyMenuGeos,
        mats,
        posX: seat.dishX,
        posY: TABLE_3D_TOP_Y + 0.7,
        posZ: seat.dishY,
        yaw: seat.side === 'left' ? 0.28 : -0.28,
      });
      root.add(menuProp);
      readyMenus.push(menuProp);
    });
  }

  const stylistBuild = buildWorldStylistMakeover3D({
    tw: variant === 'COUNTER_BAR' ? 148 : tw,
    th: variant === 'COUNTER_BAR' ? 42 : th,
    theme,
    shapeSpec,
    mats,
    flameGlowMat,
    trackLocal,
  });
  const stylistGroup = stylistBuild.group;
  if (variant === 'COUNTER_BAR') {
    stylistGroup.position.z = -24;
  }
  stylistGroup.visible = false;
  root.add(stylistGroup);

  // Dead legacy dirty clutter removed (finished food-decay plates represent dirty tables);
  // keep lightweight empty hidden group to preserve bundle interface at 0 geometry/merge cost.
  const dirtyGroup = new THREE.Group();
  dirtyGroup.visible = false;
  void dirtyOffsetZ;
  mergeStaticMeshesByMaterial(centerpieceGroup, trackLocal);

  // Mark dynamic chair cushions/decals, outline, dishes, centerpiece, stylist & dirty groups as noMerge
  // so we can merge static table legs, aprons, wood tabletops, and chair legs into minimal draw calls
  dropOutline.mesh.userData.noMerge = true;
  centerpieceGroup.traverse((o) => {
    o.userData.noMerge = true;
  });
  stylistGroup.traverse((o) => {
    o.userData.noMerge = true;
  });
  dirtyGroup.traverse((o) => {
    o.userData.noMerge = true;
  });
  for (let i = 0; i < dishEntries.length; i++) {
    dishEntries[i].root.traverse((o) => {
      o.userData.noMerge = true;
    });
  }
  for (let i = 0; i < readyMenus.length; i++) {
    readyMenus[i].traverse((o) => {
      o.userData.noMerge = true;
    });
  }
  for (let i = 0; i < chairNodes.length; i++) {
    const cn = chairNodes[i];
    cn.cushionTopMesh.userData.noMerge = true;
    cn.cushionFrontMesh.userData.noMerge = true;
    cn.backRestMesh.userData.noMerge = true;
    cn.backTopMesh.userData.noMerge = true;
    cn.streakMesh.userData.noMerge = true;
    cn.suitTopMesh.userData.noMerge = true;
    cn.suitSideMesh.userData.noMerge = true;
    for (let a = 0; a < cn.armMeshes.length; a++) {
      cn.armMeshes[a].userData.noMerge = true;
    }
  }
  mergeStaticMeshesByMaterial(root, trackLocal);

  const [wx, , wz] = canonToWorld3D(slot.x, slot.y, 0);
  root.position.set(wx, 0, wz);
  group.add(root);

  return {
    key: getTableBundleDesiredKey(slot, allSlots, isFurnitureUpgraded),
    root,
    chairNodes,
    centerpieceGroup,
    stylistGroup,
    stylistFlameMeshes: stylistBuild.flameMeshes,
    dirtyGroup,
    dishEntries,
    readyMenus,
    dropOutline,
    disposables,
    localMats,
  };
}
