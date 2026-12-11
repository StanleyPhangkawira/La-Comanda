import * as THREE from 'three';
import { CookingTicket } from '../../types/game';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
import { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import { FloorTopologyContext, getFloorElevationAt } from '../../engine/floorTopology';
import { canonToWorld3D, PASS_3D_DECK_Y } from './world1CameraMath';
import { createRoundedBlockGeo, World1SolidMaterial, World1UnlitMaterialPool } from './world1LightingAndMats';
import { createFloorOutline, FloorOutlineHandle } from './world1FloorOutline';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';

interface PassTrayNode {
  wellGroup: THREE.Group;
  trayGroup: THREE.Group;
  lockedCover: THREE.Group;
  rimMesh: THREE.Mesh;
  glowMesh: THREE.Mesh;
  slotOutline: FloorOutlineHandle;
}

export interface World1PassCounterParams {
  group: THREE.Group;
  mats: World1UnlitMaterialPool;
  coords: ReturnType<typeof getDioramaStationCoords>;
  passShadowMat: World1SolidMaterial;
  passOuterMat: World1SolidMaterial;
  passInnerMat: World1SolidMaterial;
  passAccentMat: World1SolidMaterial;
  creamMat: World1SolidMaterial;
  goldMat: World1SolidMaterial;
  shadowMat: THREE.MeshBasicMaterial;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
}

export interface World1PassCounterSyncParams {
  liveCoords: ReturnType<typeof getDioramaStationCoords>;
  topology?: FloorTopologyContext;
  passSlots: Array<CookingTicket | null>;
  unlockedPassSlots: number;
  selectedTrayId: string | null;
  dt: number;
  elapsedSec: number;
}

export interface World1PassCounterHandle {
  passGrp: THREE.Group;
  bellGrp: THREE.Group;
  sync: (params: World1PassCounterSyncParams) => void;
  dispose: () => void;
}

/**
 * Builds and dynamically sizes the 3D Pass Counter slab, Brass Bell, and Tray Wells
 * from the actual live slot count and coordinates so zero wells ever float or overhang.
 */
export function buildWorld1PassCounter({
  group,
  mats,
  coords,
  passShadowMat,
  passOuterMat,
  passInnerMat,
  passAccentMat,
  creamMat,
  goldMat,
  shadowMat,
  trackGeo,
}: World1PassCounterParams): World1PassCounterHandle {
  const passGrp = new THREE.Group();
  passGrp.name = 'pass_counter_3d';
  group.add(passGrp);

  let slabGeos: THREE.BufferGeometry[] = [];
  const rebuildSlab = (passW: number, passD: number) => {
    while (passGrp.children.length > 0) passGrp.remove(passGrp.children[0]);
    for (const g of slabGeos) g.dispose();
    slabGeos = [];
    const trackSlab = <T extends THREE.BufferGeometry>(g: T): T => {
      slabGeos.push(g);
      return g;
    };

    const floorShadow = new THREE.Mesh(
      trackSlab(new THREE.PlaneGeometry(passW + 34, passD + 34)),
      shadowMat
    );
    floorShadow.rotation.x = -Math.PI / 2;
    floorShadow.position.set(6, 0.8, 6);
    passGrp.add(floorShadow);

    passGrp.add(new THREE.Mesh(trackSlab(createRoundedBlockGeo(passW, 20.5, passD, 14)), passShadowMat));
    const passTop = new THREE.Mesh(
      trackSlab(createRoundedBlockGeo(passW - 2, 5.5, passD - 2, 14)),
      passOuterMat
    );
    passTop.position.y = 20.5;
    passGrp.add(passTop);

    const passInner = new THREE.Mesh(
      trackSlab(createRoundedBlockGeo(passW - 14, 1.8, passD - 18, 10)),
      passInnerMat
    );
    passInner.position.y = PASS_3D_DECK_Y - 0.8;
    passGrp.add(passInner);

    const passAccent = new THREE.Mesh(
      trackSlab(createRoundedBlockGeo(passW - 28, 2.2, 10, 4)),
      passAccentMat
    );
    passAccent.position.set(0, PASS_3D_DECK_Y + 0.5, -passD * 0.5 + 18);
    passGrp.add(passAccent);

    mergeStaticMeshesByMaterial(passGrp, trackSlab);
    passGrp.userData.editorKey = 'station:pass';
  };

  // Golden Brass Order Bell
  const [bellWx, , bellWz] = canonToWorld3D(coords.bellX, coords.bellY, 0);
  const bellGrp = new THREE.Group();
  bellGrp.position.set(bellWx, PASS_3D_DECK_Y + 2, bellWz);
  bellGrp.add(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(14, 15, 4, 16)), mats.getSolid('#8D4B28'))
  );
  const bellDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(11.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    goldMat
  );
  bellDome.position.y = 1.6;
  bellGrp.add(bellDome);
  const bellBtn = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.6, 8, 6)), creamMat);
  bellBtn.position.y = 13;
  bellGrp.add(bellBtn);
  group.add(bellGrp);

  // Shared Tray Well & Cloche Geometries
  const wellOuterGeo = trackGeo(createRoundedBlockGeo(82, 4.5, 54, 10));
  const wellInnerGeo = trackGeo(createRoundedBlockGeo(68, 2, 40, 7));
  const trayBaseGeo = trackGeo(new THREE.CylinderGeometry(23, 21, 3.6, 18));
  const clocheGeo = trackGeo(
    new THREE.SphereGeometry(16.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)
  );
  const clocheKnobGeo = trackGeo(new THREE.SphereGeometry(3.2, 8, 6));
  const trayGlowGeo = trackGeo(new THREE.PlaneGeometry(76, 56));
  const silverBaseMat = mats.getSolid('#F8FAFC');
  const clocheMat = mats.getSolid('#CBD5E1');
  const trayGlowMat = mats.getAdditive('#FDE047', 0.34, mats.warmGlowTex);
  const lockedBoardGeo = trackGeo(createRoundedBlockGeo(72, 4.2, 46, 8));
  const lockedBoardMat = mats.getSolid('#9A6B4C');
  const lockedLockMat = mats.getSolid('#FACC15');

  const passTrayNodes: PassTrayNode[] = [];

  const createPassTrayNode = (idx: number): PassTrayNode => {
    const wellGrp = new THREE.Group();
    wellGrp.name = `pass_slot_3d_${idx}`;
    wellGrp.add(new THREE.Mesh(wellOuterGeo, passOuterMat));
    const wInner = new THREE.Mesh(wellInnerGeo, passShadowMat);
    wInner.position.y = 3.5;
    wellGrp.add(wInner);

    const trayGroup = new THREE.Group();
    trayGroup.position.y = 6;
    const glowMesh = new THREE.Mesh(trayGlowGeo, trayGlowMat);
    glowMesh.rotation.x = -Math.PI / 2;
    glowMesh.position.y = 0.5;
    trayGroup.add(glowMesh);

    const rimMesh = new THREE.Mesh(trayBaseGeo, mats.getSolid('#2E856E'));
    rimMesh.scale.set(1.06, 0.75, 1.06);
    trayGroup.add(rimMesh);

    const platter = new THREE.Mesh(trayBaseGeo, silverBaseMat);
    platter.position.y = 2.2;
    trayGroup.add(platter);

    const dome = new THREE.Mesh(clocheGeo, clocheMat);
    dome.position.y = 4;
    trayGroup.add(dome);

    const knob = new THREE.Mesh(clocheKnobGeo, goldMat);
    knob.position.y = 20.5;
    trayGroup.add(knob);

    const slotOutline = createFloorOutline({
      width: 78,
      height: 64,
      radius: 14,
      fillHex: '#FDE047',
      strokeHex: '#FFFBEB',
      y: 5.8,
      animDurationSec: 0.16,
    });
    slotOutline.mesh.name = `pass_slot_outline_3d_${idx}`;
    wellGrp.add(slotOutline.mesh);

    trayGroup.visible = false;
    wellGrp.add(trayGroup);

    const lockedCover = new THREE.Group();
    const board = new THREE.Mesh(lockedBoardGeo, lockedBoardMat);
    board.position.y = 6.2;
    lockedCover.add(board);
    const lockPin = new THREE.Mesh(clocheKnobGeo, lockedLockMat);
    lockPin.position.y = 9.5;
    lockedCover.add(lockPin);
    lockedCover.visible = false;
    wellGrp.add(lockedCover);

    group.add(wellGrp);
    return { wellGroup: wellGrp, trayGroup, lockedCover, rimMesh, glowMesh, slotOutline };
  };

  for (let idx = 0; idx < coords.passSlotYs.length; idx++) {
    passTrayNodes.push(createPassTrayNode(idx));
  }

  let builtLayoutKey = '';
  let lastSyncedCoords: ReturnType<typeof getDioramaStationCoords> | null = null;
  let lastSyncedTopology: FloorTopologyContext | undefined = undefined;
  let lastSyncedSlotCount = -1;
  const cachedSlotYs: number[] = [];
  const nodeOutlineActive: boolean[] = [];

  const computePassExtents = (c: ReturnType<typeof getDioramaStationCoords>, slotCount: number) => {
    const slotYs = c.passSlotYs.slice(0, slotCount);
    const minSlotY = slotYs.length > 0 ? Math.min(...slotYs) : c.passTopY + 52;
    const maxSlotY = slotYs.length > 0 ? Math.max(...slotYs) : c.passBotY - 52;
    const topY = Math.min(c.passTopY, minSlotY - 46);
    const botY = Math.max(c.passBotY, maxSlotY + 46);
    const passW = Math.max(96, c.passRightX - c.passLeftX);
    const passD = Math.max(120, botY - topY);
    const pCx = (c.passLeftX + c.passRightX) * 0.5;
    const pCy = (topY + botY) * 0.5;
    return { passW, passD, pCx, pCy };
  };

  const initialExt = computePassExtents(coords, coords.passSlotYs.length);
  rebuildSlab(initialExt.passW, initialExt.passD);
  builtLayoutKey = `${initialExt.passW}|${initialExt.passD}|${coords.passSlotYs.length}`;

  const setPos = (
    grp: THREE.Group,
    cx: number,
    cy: number,
    topology: FloorTopologyContext | undefined,
    yOffset = 0
  ) => {
    const elev = topology ? getFloorElevationAt(cx, cy, topology) : 0;
    const [wx, , wz] = canonToWorld3D(cx, cy, 0);
    grp.position.set(wx, elev + yOffset, wz);
  };

  const sync = ({
    liveCoords,
    topology,
    passSlots,
    unlockedPassSlots,
    selectedTrayId,
    dt,
    elapsedSec,
  }: World1PassCounterSyncParams) => {
    const slotCount = Math.max(liveCoords.passSlotYs.length, passSlots.length);
    while (passTrayNodes.length < slotCount) {
      passTrayNodes.push(createPassTrayNode(passTrayNodes.length));
      nodeOutlineActive.push(false);
    }

    const layoutChanged =
      liveCoords !== lastSyncedCoords ||
      topology !== lastSyncedTopology ||
      slotCount !== lastSyncedSlotCount;

    if (layoutChanged) {
      lastSyncedCoords = liveCoords;
      lastSyncedTopology = topology;
      lastSyncedSlotCount = slotCount;

      cachedSlotYs.length = slotCount;
      let minSlotY = Infinity;
      let maxSlotY = -Infinity;
      for (let idx = 0; idx < slotCount; idx++) {
        const sy = liveCoords.passSlotYs[idx] ?? liveCoords.passTopY + 52 + idx * 72;
        cachedSlotYs[idx] = sy;
        if (sy < minSlotY) minSlotY = sy;
        if (sy > maxSlotY) maxSlotY = sy;
      }
      const topY = Math.min(liveCoords.passTopY, minSlotY - 46);
      const botY = Math.max(liveCoords.passBotY, maxSlotY + 46);
      const passW = Math.max(96, liveCoords.passRightX - liveCoords.passLeftX);
      const passD = Math.max(120, botY - topY);
      const pCx = (liveCoords.passLeftX + liveCoords.passRightX) * 0.5;
      const pCy = (topY + botY) * 0.5;

      const layoutKey = `${passW}|${passD}|${slotCount}`;
      if (layoutKey !== builtLayoutKey) {
        builtLayoutKey = layoutKey;
        rebuildSlab(passW, passD);
      }

      setPos(passGrp, pCx, pCy, topology);
      setPos(bellGrp, liveCoords.bellX, liveCoords.bellY, topology, PASS_3D_DECK_Y + 2);
      for (let idx = 0; idx < passTrayNodes.length; idx++) {
        const node = passTrayNodes[idx];
        const activeSlot = idx < slotCount;
        node.wellGroup.visible = activeSlot;
        if (activeSlot) {
          setPos(node.wellGroup, liveCoords.passSlotCenterX, cachedSlotYs[idx], topology, PASS_3D_DECK_Y);
        }
      }
    }

    for (let idx = 0; idx < slotCount; idx++) {
      const node = passTrayNodes[idx];
      const isLockedSlot = idx >= unlockedPassSlots;
      node.lockedCover.visible = isLockedSlot;
      const ticket = isLockedSlot ? null : passSlots[idx] ?? null;
      node.trayGroup.visible = ticket !== null;

      if (ticket) {
        const isTakeout = ticket.targetType === 'PACKAGING' || ticket.tableNumber === 0;
        const isSelected = selectedTrayId === ticket.id;
        const rimHex = isTakeout
          ? '#0F766E'
          : BISTRO_COLOR_THEMES[ticket.colorId]?.clothHex ?? '#2E856E';
        node.rimMesh.material = mats.getSolid(rimHex);
        node.trayGroup.position.y = isSelected
          ? 9.5 + Math.sin(elapsedSec * 7 + idx) * 2.0
          : 6 + Math.sin(elapsedSec * 4 + idx) * 1.4;
        nodeOutlineActive[idx] = true;
        node.slotOutline.update({
          active: true,
          dt,
          elapsedSec,
          solid: isSelected,
          fillHex: isSelected ? '#FDE047' : rimHex,
          strokeHex: isSelected ? '#FFFBEB' : '#FDE047',
          fillOpacity: isSelected ? 0.28 : 0.16,
          strokeWidth: isSelected ? 5.8 : 4.6,
        });
      } else if (nodeOutlineActive[idx] || node.slotOutline.mesh.visible) {
        node.slotOutline.update({
          active: false,
          dt,
          elapsedSec,
        });
        if (!node.slotOutline.mesh.visible) {
          nodeOutlineActive[idx] = false;
        }
      }
    }
  };

  const dispose = () => {
    for (const g of slabGeos) g.dispose();
    slabGeos = [];
    passTrayNodes.forEach((node) => {
      node.slotOutline.geo.dispose();
      node.slotOutline.mat.dispose();
    });
  };

  return { passGrp, bellGrp, sync, dispose };
}
