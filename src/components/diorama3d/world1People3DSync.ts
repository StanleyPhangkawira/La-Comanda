import * as THREE from 'three';
import {
  ChefWorkerState,
  CustomerParty,
  ServerWorkerState,
  TableSlot,
} from '../../types/game';
import { DragState, getWaitingClusterOffsets } from '../floor/floorCoords';
import { getSeatOffsetsForTableSlot } from '../../engine/worldMechanics';
import { isCounterBarCompanion } from '../../engine/counterBarLogic';
import { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import {
  FloorTopologyContext,
  getFloorElevationAt,
  resolveTableSurfaceElevationY,
} from '../../engine/floorTopology';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
import { canonToWorld3D, CHAIR_3D_SEAT_Y } from './world1CameraMath';
import { World1UnlitMaterialPool } from './world1LightingAndMats';
import { enablePbrShadowsOnHierarchy } from './world1StylizedPbr';
import {
  buildChefWorker3D,
  buildChibiCustomerRig3D,
  buildServerWorker3D,
  buildStylistWorker3D,
  createPeople3DGeometryPool,
  directionToYaw,
  PersonRig,
} from './world1People3DRigs';
import {
  applyCharacterFaceMode,
  computeCameraFriendlySeatPose,
  syncDraggedParty3D,
  syncStylist3D,
} from './people3d/people3dDragAndStylistSync';
import { PEOPLE3D_STAND_TILT_X } from './people3d/people3dGeometryPool';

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
  activeDrag?: DragState | null;
  elapsedSec: number;
}

export interface World1People3DHandle {
  group: THREE.Group;
  sync: (state: World1PeopleSyncState) => void;
  dispose: () => void;
}

/**
 * Bright, mostly-unlit blocky voxel 3D people manager active automatically in `3D PBR` mode
 * (and toggleable `People: 3D` in Playtest Studio). Uses Option 1 2.5D upright character
 * lean under the original camera, square-seated diners with forward tabletop arms, static
 * 3D dragged parties & seat previews, and grounded Server / Chef / Bistro Stylist rigs.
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

  const pool = createPeople3DGeometryPool(mats, trackGeo, trackMat);
  const serverRig = buildServerWorker3D(pool, trackMat, trackGeo);
  const chefRig = buildChefWorker3D(pool, trackMat, trackGeo);
  const stylistRig = buildStylistWorker3D(pool, trackGeo);

  const [initStX, , initStZ] = canonToWorld3D(coords.stylistX, coords.stylistY, 0);
  stylistRig.root.position.set(initStX, 0, initStZ);

  group.add(serverRig.root, chefRig.root, stylistRig.root);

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
      activeDrag,
      elapsedSec,
    } = state;
    const liveCoords = getDioramaStationCoords(roomSize, topology?.customLayout);

    // 1. SERVER WORKER — feet grounded at y = 0 when idle/cleaning; crisp walking stride
    const svElev =
      typeof server.elevationY === 'number' && Number.isFinite(server.elevationY)
        ? server.elevationY
        : topology
        ? getFloorElevationAt(server.x, server.y, topology)
        : 0;
    const [svX, , svZ] = canonToWorld3D(server.x, server.y, 0);
    const svYaw = directionToYaw(server.direction);
    serverRig.root.position.set(svX, svElev, svZ);
    serverRig.bodyGrp.rotation.set(0, svYaw, 0);
    // Keep carried plates/trays dead-level horizontally regardless of walk direction
    serverRig.trayAnchor.rotation.set(
      -PEOPLE3D_STAND_TILT_X * Math.cos(svYaw),
      0,
      PEOPLE3D_STAND_TILT_X * Math.sin(svYaw)
    );

    const isTakingPhoto = server.cameraFlashSec > 0;
    const isCleaning = server.activeTask?.type === 'BUS' && server.taskWaitSec > 0;
    const svMoving =
      !isTakingPhoto &&
      !isCleaning &&
      ((server.activeTask !== null && server.taskWaitSec <= 0 && server.waypoints.length > 0) ||
        (server.activeTask === null && server.taskQueue.length > 0));

    const carryingAnything =
      server.heldTrays.length > 0 ||
      Boolean(server.carryingDrink || server.carryingDessert || server.carryingTapas);

    serverRig.syncCarriedProps(
      server.heldTrays,
      Boolean(server.carryingDrink),
      Boolean(server.carryingDessert),
      Boolean(server.carryingTapas),
      isCleaning,
      isTakingPhoto
    );

    const stride = svMoving ? Math.sin(elapsedSec * 13.5) : 0;
    serverRig.leftLeg.rotation.x = stride * 0.5;
    serverRig.rightLeg.rotation.x = -stride * 0.5;
    serverRig.bodyGrp.position.y = svMoving ? Math.abs(stride) * 1.8 : 0;

    // Gentle chin-up and light counter-turn while walking (pairs with 2.5D upright lean)
    const svHeadYaw =
      server.direction === 'left'
        ? 0.14
        : server.direction === 'right'
        ? -0.14
        : server.direction === 'up'
        ? -0.16
        : 0;
    serverRig.headGrp.rotation.set(
      -0.04,
      svHeadYaw,
      svMoving ? stride * 0.03 : Math.sin(elapsedSec * 1.4) * 0.018
    );

    if (isTakingPhoto) {
      serverRig.leftArm.rotation.x = -1.32;
      serverRig.rightArm.rotation.x = -1.32;
      serverRig.leftArm.rotation.z = -0.3;
      serverRig.rightArm.rotation.z = 0.3;
    } else if (isCleaning) {
      serverRig.leftArm.rotation.x = -1.02 + Math.sin(elapsedSec * 14) * 0.34;
      serverRig.leftArm.rotation.z = 0.12 + Math.cos(elapsedSec * 14) * 0.2;
      serverRig.rightArm.rotation.x = -0.34;
      serverRig.rightArm.rotation.z = -0.16;
    } else if (carryingAnything) {
      serverRig.leftArm.rotation.x = -stride * 0.32;
      serverRig.leftArm.rotation.z = 0.14;
      serverRig.rightArm.rotation.x = -1.04;
      serverRig.rightArm.rotation.z = -0.06;
    } else {
      serverRig.leftArm.rotation.x = -stride * 0.42;
      serverRig.leftArm.rotation.z = 0.14;
      serverRig.rightArm.rotation.x = stride * 0.42;
      serverRig.rightArm.rotation.z = -0.14;
    }

    // 2. CHEF WORKER — feet grounded at y = 0 when idle/cooking
    const cx = chef ? chef.x : liveCoords.chefX;
    const cy = chef ? chef.y : liveCoords.chefY;
    const chElev = topology ? getFloorElevationAt(cx, cy, topology, false) : 0;
    const [chX, , chZ] = canonToWorld3D(cx, cy, 0);
    chefRig.root.position.set(chX, chElev, chZ);
    const chWalking = chef?.state === 'WALKING_TO_PASS' || chef?.state === 'WALKING_TO_STOVE';
    const chCooking = chef?.state === 'COOKING';
    const chYaw = chWalking ? directionToYaw(chef?.direction ?? 'left') : -0.24;
    chefRig.bodyGrp.rotation.set(0, chYaw, 0);
    chefRig.trayGrp.rotation.set(
      -PEOPLE3D_STAND_TILT_X * Math.cos(chYaw),
      0,
      PEOPLE3D_STAND_TILT_X * Math.sin(chYaw)
    );
    chefRig.headGrp.rotation.set(-0.04, chWalking ? 0 : 0.12, 0);
    const chStride = chWalking ? Math.sin(elapsedSec * 13) : 0;
    chefRig.leftLeg.rotation.x = chStride * 0.46;
    chefRig.rightLeg.rotation.x = -chStride * 0.46;
    chefRig.bodyGrp.position.y = chWalking ? Math.abs(chStride) * 1.6 : 0;
    chefRig.skilletGrp.visible = chCooking && !chef?.carryingOrder;
    chefRig.trayGrp.visible = Boolean(chef?.carryingOrder);
    if (chef?.carryingOrder && chefRig.trayRimMat) {
      const hex = BISTRO_COLOR_THEMES[chef.carryingOrder.colorId]?.clothHex ?? '#F59E0B';
      chefRig.trayRimMat.emissive.set(hex);
      chefRig.trayRimMat.color.set(hex).multiplyScalar(0.24);
    }
    if (chef?.carryingOrder) {
      chefRig.leftArm.rotation.x = -0.96;
      chefRig.rightArm.rotation.x = -0.96;
    } else if (chCooking) {
      chefRig.leftArm.rotation.x = -0.62;
      chefRig.rightArm.rotation.x = -1.0 + Math.sin(elapsedSec * 12) * 0.32;
    } else {
      chefRig.leftArm.rotation.x = -chStride * 0.38;
      chefRig.rightArm.rotation.x = chStride * 0.38;
    }

    // 3. BISTRO STYLIST
    syncStylist3D({
      stylistRig,
      slots,
      activeDrag,
      topology,
      stylistX: liveCoords.stylistX,
      stylistY: liveCoords.stylistY,
      stylistAvailable,
      showAllStations,
      elapsedSec,
    });

    // 4. WAITING QUEUE, SEATED CUSTOMERS & LIVE DRAGGED PARTIES
    const activeIds = new Set<string>();
    const grabbedPartyId = activeDrag?.type === 'PARTY' ? activeDrag.party.id : null;

    waitingQueue.forEach((party, wIdx) => {
      if (grabbedPartyId && party.id === grabbedPartyId) return;
      const wy = waitingSlotY[wIdx] ?? waitingSlotY[waitingSlotY.length - 1] ?? 656;
      const offsets = getWaitingClusterOffsets(party.customers.length);
      const isAngry = party.hearts <= 1 || (party.annoyedTimerSec ?? 0) > 0;
      const isHappy = (party.happyTimerSec ?? 0) > 0;

      party.customers.forEach((cust, cIdx) => {
        const off = offsets[cIdx] ?? { dx: 0, dy: 0 };
        const id = `wait_${cust.id}`;
        const key = `${cust.avatarVariant}_${cust.archetype}_${cust.colorId ?? 'none'}_${
          cust.genderHint ?? 'm'
        }_0`;
        activeIds.add(id);

        let rig = customerPool.get(id);
        if (!rig || rig.key !== key) {
          if (rig) removeRig(id);
          rig = buildChibiCustomerRig3D({
            pool,
            key,
            variant: cust.avatarVariant,
            archetype: cust.archetype,
            colorId: cust.colorId,
            genderHint: cust.genderHint,
            seated: false,
          });
          if (pool.isStylizedPbr) enablePbrShadowsOnHierarchy(rig.root);
          customerPool.set(id, rig);
          group.add(rig.root);
        }

        const wxCanon = liveCoords.waitingX + off.dx * 1.1;
        const wyCanon = wy + off.dy * 1.05;
        const wElev = topology ? getFloorElevationAt(wxCanon, wyCanon, topology, false) : 0;
        const [wx, , wz] = canonToWorld3D(wxCanon, wyCanon, 0);
        rig.root.position.set(wx, wElev, wz);
        rig.bodyGrp.rotation.set(0, 0, 0);
        rig.leftLeg.rotation.x = 0;
        rig.rightLeg.rotation.x = 0;
        rig.leftArm.rotation.z = 0.14;
        rig.rightArm.rotation.z = -0.14;
        rig.menuBookGrp.visible = false;
        if (rig.shadowMesh) rig.shadowMesh.scale.set(1, 1, 1);

        if (isHappy) {
          applyCharacterFaceMode(rig.face, 'happy');
          rig.bodyGrp.position.set(0, Math.abs(Math.sin(elapsedSec * 7.2 + cIdx)) * 3.2, 0);
          rig.headGrp.rotation.set(-0.04, 0, Math.sin(elapsedSec * 7.2 + cIdx) * 0.045);
          rig.leftArm.rotation.x = -2.15;
          rig.rightArm.rotation.x = -2.15;
        } else if (isAngry) {
          applyCharacterFaceMode(rig.face, 'angry');
          rig.bodyGrp.position.set(Math.sin(elapsedSec * 24 + cIdx) * 0.8, 0, 0);
          rig.headGrp.rotation.set(-0.04, 0, 0);
          rig.leftArm.rotation.x = -0.35;
          rig.rightArm.rotation.x = -0.35;
        } else {
          // Firmly grounded at y = 0 (zero floor clipping); subtle head sway only
          applyCharacterFaceMode(rig.face, 'neutral');
          rig.bodyGrp.position.set(0, 0, 0);
          rig.headGrp.rotation.set(-0.04, 0, Math.sin(elapsedSec * 1.3 + cIdx * 1.2) * 0.018);
          rig.leftArm.rotation.x = 0;
          rig.rightArm.rotation.x = 0;
        }
      });
    });

    slots.forEach((slot) => {
      if (isCounterBarCompanion(slot)) return;
      const party = slot.party;
      if (!party) return;
      const tableElev = resolveTableSurfaceElevationY(slot, topology);
      const seats = getSeatOffsetsForTableSlot(slot);
      const isCounterBar = slot.tableVariant === 'COUNTER_BAR';
      const isHappy =
        party.phase === 'CELEBRATING_PAYMENT' || (party.happyTimerSec ?? 0) > 0;
      const isAngry =
        !isHappy && (party.hearts <= 1 || (party.annoyedTimerSec ?? 0) > 0);
      const isReading = !isHappy && party.phase === 'READING_MENU';
      const isEating =
        !isHappy &&
        (party.phase === 'EATING' || party.phase === 'EATING_DESSERT');
      const seatedList = party.seatedSlots ?? party.customers;

      seats.forEach((seat, sIdx) => {
        const cust = seatedList[sIdx];
        if (!cust) return;
        const id = `seat_${slot.slotIndex}_${cust.id}`;
        const key = `${cust.avatarVariant}_${cust.archetype}_${cust.colorId ?? 'none'}_${
          cust.genderHint ?? 'm'
        }_1`;
        activeIds.add(id);

        let rig = customerPool.get(id);
        if (!rig || rig.key !== key) {
          if (rig) removeRig(id);
          rig = buildChibiCustomerRig3D({
            pool,
            key,
            variant: cust.avatarVariant,
            archetype: cust.archetype,
            colorId: cust.colorId,
            genderHint: cust.genderHint,
            seated: true,
          });
          if (pool.isStylizedPbr) enablePbrShadowsOnHierarchy(rig.root);
          customerPool.set(id, rig);
          group.add(rig.root);
        }

        const [wx, , wz] = canonToWorld3D(
          slot.x + seat.x + (isCounterBar ? 0 : seat.side === 'left' ? 1.5 : -1.5),
          slot.y + seat.y,
          0
        );
        const pose = computeCameraFriendlySeatPose(isCounterBar, seat.facing, sIdx);
        rig.root.position.set(wx, CHAIR_3D_SEAT_Y + tableElev + 1, wz);
        rig.bodyGrp.rotation.set(0, pose.bodyYaw, 0);
        rig.leftArm.rotation.z = 0.14;
        rig.rightArm.rotation.z = -0.14;
        rig.menuBookGrp.visible = isReading;
        rig.bodyGrp.position.x = 0;

        if (isHappy) {
          applyCharacterFaceMode(rig.face, 'happy');
          rig.bodyGrp.position.y = Math.abs(Math.sin(elapsedSec * 7.2 + sIdx)) * 3.0;
          rig.leftArm.rotation.x = -2.1;
          rig.rightArm.rotation.x = -2.1;
          rig.headGrp.rotation.set(-0.04, pose.headYaw, Math.sin(elapsedSec * 7.2 + sIdx) * 0.05);
        } else if (isAngry) {
          applyCharacterFaceMode(rig.face, 'angry');
          rig.bodyGrp.position.x = Math.sin(elapsedSec * 24 + sIdx) * 0.7;
          rig.bodyGrp.position.y = 0;
          rig.leftArm.rotation.x = -0.78;
          rig.rightArm.rotation.x = -0.78;
          rig.headGrp.rotation.set(-0.04, pose.headYaw, 0);
        } else if (isReading) {
          applyCharacterFaceMode(rig.face, 'neutral');
          rig.bodyGrp.position.y = 0;
          rig.leftArm.rotation.x = -1.14;
          rig.rightArm.rotation.x = -1.14;
          rig.headGrp.rotation.set(-0.02, pose.headYaw, 0);
        } else if (isEating) {
          applyCharacterFaceMode(rig.face, 'neutral');
          const chew = Math.sin(elapsedSec * 5.8 + sIdx * 1.4);
          rig.bodyGrp.position.y = 0;
          rig.leftArm.rotation.x = -1.12;
          rig.rightArm.rotation.x = -1.16 + chew * 0.24;
          rig.headGrp.rotation.set(-0.04 + chew * 0.03, pose.headYaw, 0);
        } else {
          // Firmly seated on chair cushion at y = 0 with voxel arms resting forward over tabletop
          applyCharacterFaceMode(rig.face, 'neutral');
          rig.bodyGrp.position.y = 0;
          rig.leftArm.rotation.x = -1.12;
          rig.rightArm.rotation.x = -1.12;
          rig.headGrp.rotation.set(-0.04, pose.headYaw, Math.sin(elapsedSec * 1.4 + sIdx) * 0.018);
        }
      });
    });

    // Live static 3D dragged customer party
    syncDraggedParty3D({
      activeDrag,
      slots,
      topology,
      pool,
      group,
      customerPool,
      activeIds,
      removeRig,
      elapsedSec,
    });

    Array.from(customerPool.keys()).forEach((id) => {
      if (!activeIds.has(id)) removeRig(id);
    });
  };

  const dispose = () => {
    Array.from(customerPool.keys()).forEach(removeRig);
    sharedGeos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => {
      const matWithMap = m as THREE.MeshStandardMaterial;
      if (matWithMap.map && matWithMap.map !== mats.softShadowTex) {
        matWithMap.map.dispose();
      }
      m.dispose();
    });
  };

  return { group, sync, dispose };
}
