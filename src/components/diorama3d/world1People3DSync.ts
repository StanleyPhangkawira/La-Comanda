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

function applyFaceState(rig: PersonRig, mode: 'neutral' | 'happy' | 'angry'): void {
  rig.face.neutralGrp.visible = mode === 'neutral';
  rig.face.happyGrp.visible = mode === 'happy';
  rig.face.angryGrp.visible = mode === 'angry';
}

/**
 * Stylized toy-clay 3D chibi people manager active automatically in `3D PBR` mode
 * (and toggleable `People: 3D` in Playtest Studio). Renders sculpted 3D regulars,
 * all 9 special archetypes, and the Server / Chef / Bistro Stylist with smooth 60fps
 * walking, cooking, tray-carrying, reading-menu, eating, celebrating, and angry poses.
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
      elapsedSec,
    } = state;
    const liveCoords = getDioramaStationCoords(roomSize, topology?.customLayout);

    // 1. SERVER WORKER
    const svElev =
      typeof server.elevationY === 'number' && Number.isFinite(server.elevationY)
        ? server.elevationY
        : topology
        ? getFloorElevationAt(server.x, server.y, topology)
        : 0;
    const [svX, , svZ] = canonToWorld3D(server.x, server.y, 0);
    serverRig.root.position.set(svX, svElev, svZ);
    serverRig.bodyGrp.rotation.y = directionToYaw(server.direction);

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

    const stride = svMoving ? Math.sin(elapsedSec * 14) : 0;
    serverRig.leftLeg.rotation.x = stride * 0.58;
    serverRig.rightLeg.rotation.x = -stride * 0.58;
    serverRig.bodyGrp.position.y = svMoving
      ? Math.abs(stride) * 2.6
      : isCleaning
      ? Math.abs(Math.sin(elapsedSec * 11)) * 1.4
      : Math.sin(elapsedSec * 2.4) * 0.6;
    serverRig.headGrp.rotation.z = svMoving ? stride * 0.04 : Math.sin(elapsedSec * 1.6) * 0.025;

    if (isTakingPhoto) {
      serverRig.leftArm.rotation.x = -1.35;
      serverRig.rightArm.rotation.x = -1.35;
      serverRig.leftArm.rotation.z = -0.32;
      serverRig.rightArm.rotation.z = 0.32;
    } else if (isCleaning) {
      serverRig.leftArm.rotation.x = -1.05 + Math.sin(elapsedSec * 14) * 0.36;
      serverRig.leftArm.rotation.z = 0.12 + Math.cos(elapsedSec * 14) * 0.22;
      serverRig.rightArm.rotation.x = -0.35;
      serverRig.rightArm.rotation.z = -0.18;
    } else if (carryingAnything) {
      serverRig.leftArm.rotation.x = -stride * 0.36;
      serverRig.leftArm.rotation.z = 0.16;
      serverRig.rightArm.rotation.x = -1.08;
      serverRig.rightArm.rotation.z = -0.06;
    } else {
      serverRig.leftArm.rotation.x = -stride * 0.48;
      serverRig.leftArm.rotation.z = 0.14;
      serverRig.rightArm.rotation.x = stride * 0.48;
      serverRig.rightArm.rotation.z = -0.14;
    }

    // 2. CHEF WORKER
    const cx = chef ? chef.x : liveCoords.chefX;
    const cy = chef ? chef.y : liveCoords.chefY;
    const chElev = topology ? getFloorElevationAt(cx, cy, topology, false) : 0;
    const [chX, , chZ] = canonToWorld3D(cx, cy, 0);
    chefRig.root.position.set(chX, chElev, chZ);
    const chWalking = chef?.state === 'WALKING_TO_PASS' || chef?.state === 'WALKING_TO_STOVE';
    const chCooking = chef?.state === 'COOKING';
    // Friendly front-3/4 angle when standing/cooking so Chef's face, mustache & toque read crisply!
    chefRig.bodyGrp.rotation.y = chWalking ? directionToYaw(chef?.direction ?? 'left') : -0.42;
    const chStride = chWalking ? Math.sin(elapsedSec * 13) : 0;
    chefRig.leftLeg.rotation.x = chStride * 0.52;
    chefRig.rightLeg.rotation.x = -chStride * 0.52;
    chefRig.bodyGrp.position.y = chWalking
      ? Math.abs(chStride) * 2.2
      : chCooking
      ? Math.abs(Math.sin(elapsedSec * 8.5)) * 1.4
      : Math.sin(elapsedSec * 2.2) * 0.55;
    chefRig.skilletGrp.visible = chCooking && !chef?.carryingOrder;
    chefRig.trayGrp.visible = Boolean(chef?.carryingOrder);
    if (chef?.carryingOrder && chefRig.trayRimMat) {
      const hex = BISTRO_COLOR_THEMES[chef.carryingOrder.colorId]?.clothHex ?? '#F59E0B';
      chefRig.trayRimMat.color.set(hex);
    }
    if (chef?.carryingOrder) {
      chefRig.leftArm.rotation.x = -1.0;
      chefRig.rightArm.rotation.x = -1.0;
    } else if (chCooking) {
      chefRig.leftArm.rotation.x = -0.65;
      chefRig.rightArm.rotation.x = -1.05 + Math.sin(elapsedSec * 12) * 0.36;
    } else {
      chefRig.leftArm.rotation.x = -chStride * 0.42;
      chefRig.rightArm.rotation.x = chStride * 0.42;
    }

    // 3. BISTRO STYLIST
    stylistRig.root.visible = stylistAvailable || showAllStations;
    if (stylistRig.root.visible) {
      const styElev = topology
        ? getFloorElevationAt(liveCoords.stylistX, liveCoords.stylistY, topology, false)
        : 0;
      const [stWx, , stWz] = canonToWorld3D(liveCoords.stylistX, liveCoords.stylistY, 0);
      stylistRig.root.position.set(stWx, styElev, stWz);
      stylistRig.bodyGrp.position.y = Math.sin(elapsedSec * 2.5) * 0.65;
      stylistRig.leftArm.rotation.z = 2.45 + Math.sin(elapsedSec * 5.2) * 0.34;
      stylistRig.leftArm.rotation.x = -0.22;
      const flamePulse = 0.92 + Math.sin(elapsedSec * 16) * 0.14;
      stylistRig.candleFlame.scale.set(flamePulse, 1 + Math.sin(elapsedSec * 19) * 0.18, flamePulse);
    }

    // 4. WAITING QUEUE & SEATED CUSTOMERS (ALL REGULARS + ALL 9 SPECIAL ARCHETYPES)
    const activeIds = new Set<string>();

    waitingQueue.forEach((party, wIdx) => {
      const wy = waitingSlotY[wIdx] ?? waitingSlotY[waitingSlotY.length - 1] ?? 656;
      const offsets = getWaitingClusterOffsets(party.customers.length);
      const isAngry = party.hearts <= 1 || (party.annoyedTimerSec ?? 0) > 0;
      const isHappy = (party.happyTimerSec ?? 0) > 0;

      party.customers.forEach((cust, cIdx) => {
        const off = offsets[cIdx] ?? { dx: 0, dy: 0 };
        const id = `wait_${cust.id}`;
        const key = `${cust.avatarVariant}_${cust.archetype}_${cust.colorId ?? 'none'}_${cust.genderHint ?? 'm'}_0`;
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

        const wxCanon = liveCoords.waitingX + off.dx;
        const wyCanon = wy + off.dy;
        const wElev = topology ? getFloorElevationAt(wxCanon, wyCanon, topology, false) : 0;
        const [wx, , wz] = canonToWorld3D(wxCanon, wyCanon, 0);
        rig.root.position.set(wx, wElev, wz);
        rig.bodyGrp.rotation.y = 0;
        rig.menuBookGrp.visible = false;

        if (isHappy) {
          applyFaceState(rig, 'happy');
          rig.bodyGrp.position.y = Math.abs(Math.sin(elapsedSec * 7.5 + cIdx)) * 4.5;
          rig.leftArm.rotation.x = -2.35;
          rig.rightArm.rotation.x = -2.35;
        } else if (isAngry) {
          applyFaceState(rig, 'angry');
          rig.bodyGrp.position.y = 0;
          rig.bodyGrp.position.x = Math.sin(elapsedSec * 28 + cIdx) * 1.1;
          rig.leftArm.rotation.x = -0.35;
          rig.rightArm.rotation.x = -0.35;
        } else {
          applyFaceState(rig, 'neutral');
          rig.bodyGrp.position.x = 0;
          rig.bodyGrp.position.y = Math.sin(elapsedSec * 2.5 + cIdx + wIdx) * 0.7;
          rig.headGrp.rotation.z = Math.sin(elapsedSec * 1.4 + cIdx * 1.2) * 0.04;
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
        const key = `${cust.avatarVariant}_${cust.archetype}_${cust.colorId ?? 'none'}_${cust.genderHint ?? 'm'}_1`;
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
          slot.x + seat.x + (isCounterBar ? 0 : seat.side === 'left' ? 3 : -3),
          slot.y + seat.y,
          0
        );
        rig.root.position.set(wx, CHAIR_3D_SEAT_Y + tableElev + 1, wz);
        // 3/4 camera-friendly seated angle (matching stylized isometric café reference!)
        rig.bodyGrp.rotation.y = isCounterBar
          ? Math.PI
          : seat.facing === 'right'
          ? Math.PI * 0.34
          : seat.facing === 'left'
          ? -Math.PI * 0.34
          : directionToYaw(seat.facing === 'back' ? 'up' : seat.facing);

        rig.menuBookGrp.visible = isReading;
        rig.bodyGrp.position.x = 0;

        if (isHappy) {
          applyFaceState(rig, 'happy');
          rig.bodyGrp.position.y = Math.abs(Math.sin(elapsedSec * 7.5 + sIdx)) * 3.8;
          rig.leftArm.rotation.x = -2.3;
          rig.rightArm.rotation.x = -2.3;
          rig.headGrp.rotation.x = -0.28;
          rig.headGrp.rotation.z = Math.sin(elapsedSec * 7.5 + sIdx) * 0.08;
        } else if (isAngry) {
          applyFaceState(rig, 'angry');
          rig.bodyGrp.position.x = Math.sin(elapsedSec * 28 + sIdx) * 0.9;
          rig.bodyGrp.position.y = 0;
          rig.leftArm.rotation.x = -0.5;
          rig.rightArm.rotation.x = -0.5;
          rig.headGrp.rotation.x = -0.22;
        } else if (isReading) {
          applyFaceState(rig, 'neutral');
          rig.bodyGrp.position.y = Math.sin(elapsedSec * 2.1 + sIdx) * 0.45;
          rig.leftArm.rotation.x = -1.12;
          rig.rightArm.rotation.x = -1.12;
          rig.headGrp.rotation.x = -0.06;
        } else if (isEating) {
          applyFaceState(rig, 'neutral');
          const chew = Math.sin(elapsedSec * 5.8 + sIdx * 1.4);
          rig.bodyGrp.position.y = Math.abs(chew) * 0.9;
          rig.leftArm.rotation.x = -0.68;
          rig.rightArm.rotation.x = -0.95 + chew * 0.34;
          rig.headGrp.rotation.x = -0.14 + chew * 0.06;
        } else {
          applyFaceState(rig, 'neutral');
          rig.bodyGrp.position.y = Math.sin(elapsedSec * 2.2 + sIdx + slot.slotIndex) * 0.5;
          rig.leftArm.rotation.x = -0.45;
          rig.rightArm.rotation.x = -0.45;
          rig.headGrp.rotation.x = -0.26;
          rig.headGrp.rotation.z = Math.sin(elapsedSec * 1.5 + sIdx) * 0.035;
        }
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
