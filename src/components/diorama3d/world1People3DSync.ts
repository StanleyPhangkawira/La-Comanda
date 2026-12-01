import * as THREE from 'three';
import {
  ChefWorkerState,
  CustomerParty,
  ServerWorkerState,
  TableSlot,
} from '../../types/game';
import { getWaitingClusterOffsets } from '../floor/floorCoords';
import { getSeatOffsetsForTableSlot } from '../../engine/worldMechanics';
import { isCounterBarCompanion } from '../../engine/counterBarLogic';
import { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import {
  FloorTopologyContext,
  getFloorElevationAt,
  resolveTableSurfaceElevationY,
} from '../../engine/floorTopology';
import { canonToWorld3D, CHAIR_3D_SEAT_Y } from './world1CameraMath';
import { createRoundedBlockGeo, World1UnlitMaterialPool } from './world1LightingAndMats';
import {
  createPeople3DSharedAssets,
  directionToYaw,
  PersonRig,
} from './world1People3DRigs';

export interface World1PeopleSyncState {
  visible: boolean;
  roomSize?: DioramaRoomSize;
  topology?: FloorTopologyContext;
  slots: TableSlot[];
  waitingQueue: CustomerParty[];
  waitingSlotY: readonly number[];
  server: ServerWorkerState;
  chef?: ChefWorkerState;
  stylistAvailable: boolean;
  showAllStations: boolean;
  elapsedSec: number;
}

export interface World1People3DHandle {
  group: THREE.Group;
  sync: (state: World1PeopleSyncState) => void;
  dispose: () => void;
}

/**
 * Exact-style unlit 3D chibi voxel-rounded people manager for toggleable `People: 3D` mode.
 * Mirrors VoxelCustomerSVG, ServerWorkerSVG, ChefWorkerSVG, and BistroStylistSVG proportions,
 * hairstyles, expressions, and exact palette hexes with MeshBasicMaterial + NoToneMapping.
 */
export function buildWorld1People3D(mats: World1UnlitMaterialPool): World1People3DHandle {
  const coords = getDioramaStationCoords('STANDARD');
  const group = new THREE.Group();
  group.name = 'world_people_3d';
  group.visible = false;

  const sharedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    sharedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };

  const {
    shadowGeo,
    legGeo,
    torsoGeo,
    armGeo,
    headGeo,
    hairCapGeo,
    bunGeo,
    trayGeo,
    clocheGeo,
    whiteMat,
    shoeMat,
    silverMat,
    goldMat,
    shadowMat,
    addFaceFeatures,
    buildCustomerRig,
  } = createPeople3DSharedAssets(mats, trackGeo, trackMat);

  // =========================================================================
  // SERVER WORKER 3D RIG (#F0657D pink tunic + white apron + #43A7A1 headband)
  // =========================================================================
  const serverRoot = new THREE.Group();
  serverRoot.name = 'server_3d';
  const serverBody = new THREE.Group();
  serverRoot.add(serverBody);
  const svShadow = new THREE.Mesh(shadowGeo, shadowMat);
  svShadow.rotation.x = -Math.PI / 2;
  svShadow.position.y = 0.9;
  serverRoot.add(svShadow);

  const svPinkMat = mats.getSolid('#F0657D');
  const svTealMat = mats.getSolid('#43A7A1');
  const svHairMat = mats.getSolid('#593326');
  const svSkinMat = mats.getSolid('#FFE0C4');

  const svLeftLeg = new THREE.Mesh(legGeo, shoeMat);
  svLeftLeg.position.set(-5.8, 0, 0);
  serverBody.add(svLeftLeg);
  const svRightLeg = new THREE.Mesh(legGeo, shoeMat);
  svRightLeg.position.set(5.8, 0, 0);
  serverBody.add(svRightLeg);

  const svTorso = new THREE.Mesh(torsoGeo, svPinkMat);
  svTorso.position.y = 9;
  serverBody.add(svTorso);
  const svApron = new THREE.Mesh(trackGeo(createRoundedBlockGeo(18, 14, 3, 3)), whiteMat);
  svApron.position.set(0, 9.5, 8.6);
  serverBody.add(svApron);

  const svLeftArm = new THREE.Mesh(armGeo, svSkinMat);
  svLeftArm.position.set(-15, 13, 1);
  serverBody.add(svLeftArm);
  const svRightArm = new THREE.Mesh(armGeo, svSkinMat);
  svRightArm.position.set(15, 13, 1);
  serverBody.add(svRightArm);

  const svHead = new THREE.Group();
  svHead.position.y = 28;
  svHead.add(new THREE.Mesh(headGeo, svSkinMat));
  addFaceFeatures(svHead, '#F28482');
  const svHair = new THREE.Mesh(hairCapGeo, svHairMat);
  svHair.position.set(0, 19, -0.5);
  svHead.add(svHair);
  const svHeadband = new THREE.Mesh(trackGeo(createRoundedBlockGeo(32, 4.5, 28, 8)), svTealMat);
  svHeadband.position.set(0, 18.5, 0);
  svHead.add(svHeadband);
  const svPonytail = new THREE.Mesh(bunGeo, svHairMat);
  svPonytail.position.set(0, 16, -15);
  svHead.add(svPonytail);
  serverBody.add(svHead);

  const svTrayGrp = new THREE.Group();
  svTrayGrp.position.set(0, 29, 13);
  svTrayGrp.add(new THREE.Mesh(trayGeo, whiteMat));
  const svCloche = new THREE.Mesh(clocheGeo, silverMat);
  svCloche.position.y = 1.6;
  svTrayGrp.add(svCloche);
  svTrayGrp.visible = false;
  serverBody.add(svTrayGrp);
  group.add(serverRoot);

  // =========================================================================
  // CHEF WORKER 3D RIG (White Coat + Red Neckerchief + Tall Puffy Toque)
  // =========================================================================
  const chefRoot = new THREE.Group();
  chefRoot.name = 'chef_3d';
  const chefBody = new THREE.Group();
  chefRoot.add(chefBody);
  const chShadow = new THREE.Mesh(shadowGeo, shadowMat);
  chShadow.rotation.x = -Math.PI / 2;
  chShadow.position.y = 0.9;
  chefRoot.add(chShadow);

  const chRedMat = mats.getSolid('#E11D48');
  const chHairMat = mats.getSolid('#4A2C20');

  const chLeftLeg = new THREE.Mesh(legGeo, shoeMat);
  chLeftLeg.position.set(-5.8, 0, 0);
  chefBody.add(chLeftLeg);
  const chRightLeg = new THREE.Mesh(legGeo, shoeMat);
  chRightLeg.position.set(5.8, 0, 0);
  chefBody.add(chRightLeg);
  const chTorso = new THREE.Mesh(torsoGeo, whiteMat);
  chTorso.position.y = 9;
  chefBody.add(chTorso);
  const chScarf = new THREE.Mesh(trackGeo(createRoundedBlockGeo(18, 4.5, 19, 3)), chRedMat);
  chScarf.position.set(0, 24, 0);
  chefBody.add(chScarf);
  const chLeftArm = new THREE.Mesh(armGeo, whiteMat);
  chLeftArm.position.set(-15, 13, 1);
  chefBody.add(chLeftArm);
  const chRightArm = new THREE.Mesh(armGeo, whiteMat);
  chRightArm.position.set(15, 13, 1);
  chefBody.add(chRightArm);

  const chHead = new THREE.Group();
  chHead.position.y = 28;
  chHead.add(new THREE.Mesh(headGeo, svSkinMat));
  addFaceFeatures(chHead, '#F28482');
  const mustache = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13, 3.2, 3)), chHairMat);
  mustache.position.set(0, 9.2, 13.4);
  chHead.add(mustache);
  const toqueBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(13, 13, 10, 14)), whiteMat);
  toqueBand.position.set(0, 30, 0);
  chHead.add(toqueBand);
  [
    [-8, 37, 0],
    [0, 39, 0],
    [8, 37, 0],
  ].forEach(([tx, ty, tz]) => {
    const puff = new THREE.Mesh(bunGeo, whiteMat);
    puff.scale.setScalar(1.25);
    puff.position.set(tx, ty, tz);
    chHead.add(puff);
  });
  chefBody.add(chHead);

  const chTrayGrp = new THREE.Group();
  chTrayGrp.position.set(0, 24, 16);
  chTrayGrp.add(new THREE.Mesh(trayGeo, whiteMat));
  const chCloche = new THREE.Mesh(clocheGeo, silverMat);
  chCloche.position.y = 1.6;
  chTrayGrp.add(chCloche);
  chTrayGrp.visible = false;
  chefBody.add(chTrayGrp);
  group.add(chefRoot);

  // =========================================================================
  // BISTRO STYLIST 3D RIG (Plum/Magenta Coat + Golden Beret)
  // =========================================================================
  const stylistRoot = new THREE.Group();
  stylistRoot.name = 'stylist_3d';
  const [stX, , stZ] = canonToWorld3D(coords.stylistX, coords.stylistY, 0);
  stylistRoot.position.set(stX, 0, stZ);
  const styShadow = new THREE.Mesh(shadowGeo, shadowMat);
  styShadow.rotation.x = -Math.PI / 2;
  styShadow.position.y = 0.9;
  stylistRoot.add(styShadow);
  const styCoatMat = mats.getSolid('#A855F7');
  const styTorso = new THREE.Mesh(torsoGeo, styCoatMat);
  styTorso.position.y = 9;
  stylistRoot.add(styTorso);
  const styLeftLeg = new THREE.Mesh(legGeo, shoeMat);
  styLeftLeg.position.set(-5.8, 0, 0);
  stylistRoot.add(styLeftLeg);
  const styRightLeg = new THREE.Mesh(legGeo, shoeMat);
  styRightLeg.position.set(5.8, 0, 0);
  stylistRoot.add(styRightLeg);
  const styLeftArm = new THREE.Mesh(armGeo, styCoatMat);
  styLeftArm.position.set(-15, 13, 1);
  stylistRoot.add(styLeftArm);
  const styRightArm = new THREE.Mesh(armGeo, styCoatMat);
  styRightArm.position.set(15, 15, 1);
  stylistRoot.add(styRightArm);
  const styHead = new THREE.Group();
  styHead.position.y = 28;
  styHead.add(new THREE.Mesh(headGeo, svSkinMat));
  addFaceFeatures(styHead, '#F28482');
  const beret = new THREE.Mesh(bunGeo, goldMat);
  beret.scale.set(2.6, 1.0, 2.2);
  beret.position.set(0, 27, -1);
  styHead.add(beret);
  stylistRoot.add(styHead);
  group.add(stylistRoot);

  const customerPool = new Map<string, PersonRig>();

  const removeRig = (id: string) => {
    const r = customerPool.get(id);
    if (!r) return;
    group.remove(r.root);
    r.disposables.forEach((g) => g.dispose());
    customerPool.delete(id);
  };

  const sync = (state: World1PeopleSyncState) => {
    group.visible = state.visible;
    if (!state.visible) return;

    const {
      roomSize = 'STANDARD',
      topology,
      slots,
      waitingQueue,
      waitingSlotY,
      server,
      chef,
      stylistAvailable,
      showAllStations,
      elapsedSec,
    } = state;
    const liveCoords = getDioramaStationCoords(roomSize, topology?.customLayout);

    // 1. Server
    const svElev =
      typeof server.elevationY === 'number' && Number.isFinite(server.elevationY)
        ? server.elevationY
        : topology
        ? getFloorElevationAt(server.x, server.y, topology)
        : 0;
    const [svX, , svZ] = canonToWorld3D(server.x, server.y, 0);
    serverRoot.position.set(svX, svElev, svZ);
    serverBody.rotation.y = directionToYaw(server.direction);
    const svMoving =
      (server.activeTask !== null && server.taskWaitSec <= 0 && server.waypoints.length > 0) ||
      (server.activeTask === null && server.taskQueue.length > 0);
    const stride = svMoving ? Math.sin(elapsedSec * 14) : 0;
    svLeftLeg.position.z = stride * 4.5;
    svRightLeg.position.z = -stride * 4.5;
    serverBody.position.y = svMoving ? Math.abs(stride) * 2.5 : Math.sin(elapsedSec * 2.4) * 0.6;
    const carryingAnything =
      server.heldTrays.length > 0 ||
      Boolean(server.carryingDrink || server.carryingDessert || server.carryingTapas);
    svTrayGrp.visible = carryingAnything;
    svLeftArm.rotation.x = carryingAnything ? -0.9 : -stride * 0.4;
    svRightArm.rotation.x = carryingAnything ? -0.9 : stride * 0.4;

    // 2. Chef
    const cx = chef ? chef.x : liveCoords.chefX;
    const cy = chef ? chef.y : liveCoords.chefY;
    const chElev = topology ? getFloorElevationAt(cx, cy, topology, false) : 0;
    const [chX, , chZ] = canonToWorld3D(cx, cy, 0);
    chefRoot.position.set(chX, chElev, chZ);
    chefBody.rotation.y = directionToYaw(chef?.direction ?? 'left');
    const chWalking = chef?.state === 'WALKING_TO_PASS' || chef?.state === 'WALKING_TO_STOVE';
    const chCooking = chef?.state === 'COOKING';
    const chStride = chWalking ? Math.sin(elapsedSec * 13) : 0;
    chLeftLeg.position.z = chStride * 4;
    chRightLeg.position.z = -chStride * 4;
    chRightArm.rotation.x = chCooking ? -0.9 + Math.sin(elapsedSec * 12) * 0.35 : chStride * 0.35;
    chTrayGrp.visible = Boolean(chef?.carryingOrder);

    // 3. Stylist
    stylistRoot.visible = stylistAvailable || showAllStations;
    if (stylistRoot.visible) {
      const styElev = topology
        ? getFloorElevationAt(liveCoords.stylistX, liveCoords.stylistY, topology, false)
        : 0;
      const [stWx, , stWz] = canonToWorld3D(liveCoords.stylistX, liveCoords.stylistY, 0);
      stylistRoot.position.set(stWx, styElev, stWz);
      styRightArm.rotation.z = -2.2 + Math.sin(elapsedSec * 5.2) * 0.32;
    }

    // 4. Waiting & Seated Customers
    const activeIds = new Set<string>();

    waitingQueue.forEach((party, wIdx) => {
      const wy = waitingSlotY[wIdx] ?? waitingSlotY[waitingSlotY.length - 1] ?? 656;
      const offsets = getWaitingClusterOffsets(party.customers.length);
      const isAngry = party.hearts <= 1;

      party.customers.forEach((cust, cIdx) => {
        const off = offsets[cIdx] ?? { dx: 0, dy: 0 };
        const id = `wait_${cust.id}`;
        const key = `${cust.avatarVariant}_${cust.colorId ?? 'none'}_0`;
        activeIds.add(id);

        let rig = customerPool.get(id);
        if (!rig || rig.key !== key) {
          if (rig) removeRig(id);
          rig = buildCustomerRig(key, cust.avatarVariant, cust.colorId, false);
          customerPool.set(id, rig);
          group.add(rig.root);
        }

        const wxCanon = liveCoords.waitingX + off.dx;
        const wyCanon = wy + off.dy;
        const wElev = topology ? getFloorElevationAt(wxCanon, wyCanon, topology, false) : 0;
        const [wx, , wz] = canonToWorld3D(wxCanon, wyCanon, 0);
        rig.root.position.set(wx, wElev, wz);
        rig.bodyGrp.rotation.y = 0;
        rig.bodyGrp.position.y = Math.sin(elapsedSec * 2.6 + cIdx + wIdx) * 0.8;
        rig.angryBrows.visible = isAngry;
      });
    });

    slots.forEach((slot) => {
      if (isCounterBarCompanion(slot)) return;
      const party = slot.party;
      if (!party) return;
      const tableElev = resolveTableSurfaceElevationY(slot, topology);
      const seats = getSeatOffsetsForTableSlot(slot);
      const isCounterBar = slot.tableVariant === 'COUNTER_BAR';
      const isAngry = party.hearts <= 1;
      const seatedList = party.seatedSlots ?? party.customers;

      seats.forEach((seat, sIdx) => {
        const cust = seatedList[sIdx];
        if (!cust) return;
        const id = `seat_${slot.slotIndex}_${cust.id}`;
        const key = `${cust.avatarVariant}_${cust.colorId ?? 'none'}_1`;
        activeIds.add(id);

        let rig = customerPool.get(id);
        if (!rig || rig.key !== key) {
          if (rig) removeRig(id);
          rig = buildCustomerRig(key, cust.avatarVariant, cust.colorId, true);
          customerPool.set(id, rig);
          group.add(rig.root);
        }

        const [wx, , wz] = canonToWorld3D(
          slot.x + seat.x + (isCounterBar ? 0 : seat.side === 'left' ? 3 : -3),
          slot.y + seat.y,
          0
        );
        rig.root.position.set(wx, CHAIR_3D_SEAT_Y + tableElev + 1, wz);
        rig.bodyGrp.rotation.y = isCounterBar
          ? Math.PI
          : directionToYaw(seat.facing === 'back' ? 'up' : seat.facing);
        rig.bodyGrp.position.y = Math.sin(elapsedSec * 2.2 + sIdx + slot.slotIndex) * 0.5;
        rig.angryBrows.visible = isAngry;
      });
    });

    Array.from(customerPool.keys()).forEach((id) => {
      if (!activeIds.has(id)) removeRig(id);
    });
  };

  const dispose = () => {
    Array.from(customerPool.keys()).forEach(removeRig);
    sharedGeos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
  };

  return { group, sync, dispose };
}
