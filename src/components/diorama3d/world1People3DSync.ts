import * as THREE from 'three';
import {
  ChefWorkerState,
  CustomerParty,
  ServerWorkerState,
  TableSlot,
  WorkerOutfitId,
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
import {
  canonToWorld3D,
  CHAIR_3D_SEAT_Y,
  WORLD1_CANON_CX,
  WORLD1_CANON_CY,
} from './world1CameraMath';
import { World1UnlitMaterialPool } from './world1LightingAndMats';
import { enablePbrShadowsOnHierarchy } from './world1StylizedPbr';
import { getDevicePerfProfile } from '../../utils/devicePerfTier';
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
  computeCameraFriendlySeatPose,
  syncDraggedParty3D,
  syncStylist3D,
} from './people3d/people3dDragAndStylistSync';
import {
  animateChefWorker3D,
  animateSeatedCustomer3D,
  animateServerWorker3D,
  animateWaitingCustomer3D,
  hashStringSeed,
} from './people3d/people3dAnimations';
import { CustomerMotionTracker } from './people3d/people3dMotionTracker';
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
  hoveredWaitingMember?: { partyId: string; memberIdx: number } | null;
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
export function buildWorld1People3D(
  mats: World1UnlitMaterialPool,
  workerOutfitId: WorkerOutfitId = 'classic'
): World1People3DHandle {
  const allowDynamicActorCast = !getDevicePerfProfile().staticShadowMapOnly;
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
  const serverRig = buildServerWorker3D(pool, trackMat, trackGeo, workerOutfitId);
  const chefRig = buildChefWorker3D(pool, trackMat, trackGeo, workerOutfitId);
  const stylistRig = buildStylistWorker3D(pool, trackGeo);

  const [initStX, , initStZ] = canonToWorld3D(coords.stylistX, coords.stylistY, 0);
  stylistRig.root.position.set(initStX, 0, initStZ);

  group.add(serverRig.root, chefRig.root, stylistRig.root);

  const customerPool = new Map<string, PersonRig>();
  const dormantPool = new Map<string, PersonRig[]>();
  const dormantOrder: Array<{ key: string; rig: PersonRig }> = [];
  const MAX_DORMANT_RIGS = 28;
  const seedCache = new Map<string, number>();
  const getSeed = (custId: string): number => {
    let s = seedCache.get(custId);
    if (s === undefined) {
      s = hashStringSeed(custId);
      if (seedCache.size > 256) seedCache.clear();
      seedCache.set(custId, s);
    }
    return s;
  };
  const activeIds = new Set<string>();
  const activeCustomerIds = new Set<string>();
  const customerMotion = new CustomerMotionTracker();
  const slotElevCache = new Map<number, { x: number; y: number; topo: unknown; elev: number }>();
  const seatOffsetsCache = new Map<string, ReturnType<typeof getSeatOffsetsForTableSlot>>();
  let prevElapsedSec = 0;
  let lastCoordsRoomSize: DioramaRoomSize | null = null;
  let lastCoordsLayout: unknown = null;
  let cachedLiveCoords = coords;

  const disposeRigNow = (r: PersonRig) => {
    group.remove(r.root);
    r.disposables.forEach((g) => g.dispose());
  };

  const removeRig = (id: string) => {
    const r = customerPool.get(id);
    if (!r) return;
    customerPool.delete(id);
    r.root.visible = false;
    let bucket = dormantPool.get(r.key);
    if (!bucket) {
      bucket = [];
      dormantPool.set(r.key, bucket);
    }
    bucket.push(r);
    dormantOrder.push({ key: r.key, rig: r });
    while (dormantOrder.length > MAX_DORMANT_RIGS) {
      const oldest = dormantOrder.shift();
      if (!oldest) break;
      const b = dormantPool.get(oldest.key);
      if (b) {
        const idx = b.indexOf(oldest.rig);
        if (idx !== -1) b.splice(idx, 1);
        if (b.length === 0) dormantPool.delete(oldest.key);
      }
      disposeRigNow(oldest.rig);
    }
  };

  const acquireCustomerRig = (
    id: string,
    spec: {
      key: string;
      variant: number;
      archetype: CustomerParty['customers'][number]['archetype'];
      colorId?: CustomerParty['customers'][number]['colorId'];
      genderHint?: CustomerParty['customers'][number]['genderHint'];
      seated: boolean;
    }
  ): PersonRig => {
    let rig = customerPool.get(id);
    if (rig && rig.key === spec.key) {
      rig.root.visible = true;
      return rig;
    }
    if (rig) removeRig(id);

    const bucket = dormantPool.get(spec.key);
    if (bucket && bucket.length > 0) {
      rig = bucket.pop()!;
      if (bucket.length === 0) dormantPool.delete(spec.key);
      for (let i = dormantOrder.length - 1; i >= 0; i--) {
        if (dormantOrder[i].rig === rig) {
          dormantOrder.splice(i, 1);
          break;
        }
      }
      rig.root.visible = true;
      customerPool.set(id, rig);
      return rig;
    }

    rig = buildChibiCustomerRig3D({
      pool,
      key: spec.key,
      variant: spec.variant,
      archetype: spec.archetype,
      colorId: spec.colorId ?? null,
      genderHint: spec.genderHint,
      seated: spec.seated,
    });
    if (pool.isStylizedPbr) {
      enablePbrShadowsOnHierarchy(rig.root, { castShadow: allowDynamicActorCast });
    }
    customerPool.set(id, rig);
    group.add(rig.root);
    return rig;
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
      hoveredWaitingMember,
      elapsedSec,
    } = state;
    const dt =
      prevElapsedSec > 0 ? Math.min(0.05, Math.max(0.001, elapsedSec - prevElapsedSec)) : 1 / 60;
    prevElapsedSec = elapsedSec;
    if (roomSize !== lastCoordsRoomSize || topology?.customLayout !== lastCoordsLayout) {
      lastCoordsRoomSize = roomSize;
      lastCoordsLayout = topology?.customLayout;
      cachedLiveCoords = getDioramaStationCoords(roomSize, topology?.customLayout);
    }
    const liveCoords = cachedLiveCoords;

    // 1. SERVER WORKER — feet grounded at y = 0 when idle/cleaning; crisp walking stride
    const svElev =
      typeof server.elevationY === 'number' && Number.isFinite(server.elevationY)
        ? server.elevationY
        : topology
        ? getFloorElevationAt(server.x, server.y, topology)
        : 0;
    const svX = server.x - WORLD1_CANON_CX;
    const svZ = server.y - WORLD1_CANON_CY;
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

    animateServerWorker3D({
      rig: serverRig,
      direction: server.direction,
      svMoving,
      carryingAnything,
      isCleaning,
      isTakingPhoto,
      elapsedSec,
    });

    // 2. CHEF WORKER — feet grounded at y = 0 when idle/cooking
    const cx = chef ? chef.x : liveCoords.chefX;
    const cy = chef ? chef.y : liveCoords.chefY;
    const chElev = topology ? getFloorElevationAt(cx, cy, topology, false) : 0;
    chefRig.root.position.set(cx - WORLD1_CANON_CX, chElev, cy - WORLD1_CANON_CY);
    const chWalking = chef?.state === 'WALKING_TO_PASS' || chef?.state === 'WALKING_TO_STOVE';
    const chCooking = chef?.state === 'COOKING';
    const chYaw = chCooking
      ? directionToYaw('right')
      : chWalking
      ? directionToYaw(chef?.direction ?? 'left')
      : -0.24;
    chefRig.bodyGrp.rotation.set(0, chYaw, 0);
    chefRig.trayGrp.rotation.set(
      -PEOPLE3D_STAND_TILT_X * Math.cos(chYaw),
      0,
      PEOPLE3D_STAND_TILT_X * Math.sin(chYaw)
    );
    chefRig.skilletGrp.visible = chCooking && !chef?.carryingOrder;
    chefRig.trayGrp.visible = Boolean(chef?.carryingOrder);
    if (chef?.carryingOrder && chefRig.trayRimMat) {
      const hex = BISTRO_COLOR_THEMES[chef.carryingOrder.colorId]?.clothHex ?? '#F59E0B';
      chefRig.trayRimMat.color.set(hex);
      chefRig.trayRimMat.emissive.set(hex);
    }
    animateChefWorker3D({
      rig: chefRig,
      chWalking,
      chCooking,
      carryingOrder: Boolean(chef?.carryingOrder),
      direction: chef?.direction ?? 'left',
      elapsedSec,
    });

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
    activeIds.clear();
    activeCustomerIds.clear();
    const grabbedPartyId = activeDrag?.type === 'PARTY' ? activeDrag.party.id : null;

    for (let wIdx = 0; wIdx < waitingQueue.length; wIdx++) {
      const party = waitingQueue[wIdx];
      if (grabbedPartyId && party.id === grabbedPartyId) continue;
      const wy = waitingSlotY[wIdx] ?? waitingSlotY[waitingSlotY.length - 1] ?? 656;
      const offsets = getWaitingClusterOffsets(party.customers.length);
      const isAngry = party.hearts <= 1 || (party.annoyedTimerSec ?? 0) > 0;
      const isHappy = (party.happyTimerSec ?? 0) > 0;

      for (let cIdx = 0; cIdx < party.customers.length; cIdx++) {
        const cust = party.customers[cIdx];
        const off = offsets[cIdx] ?? { dx: 0, dy: 0 };
        const id = `wait_${cust.id}`;
        const key = `${cust.avatarVariant}_${cust.archetype}_${cust.colorId ?? 'none'}_${
          cust.genderHint ?? 'm'
        }_0`;
        activeIds.add(id);
        activeCustomerIds.add(cust.id);

        const rig = acquireCustomerRig(id, {
          key,
          variant: cust.avatarVariant,
          archetype: cust.archetype,
          colorId: cust.colorId,
          genderHint: cust.genderHint,
          seated: false,
        });

        const wxCanon = liveCoords.waitingX + off.dx * 1.1;
        const wyCanon = wy + off.dy * 1.05;
        const wElev = topology ? getFloorElevationAt(wxCanon, wyCanon, topology, false) : 0;
        const motion = customerMotion.updateWaiting(
          cust.id,
          wxCanon - WORLD1_CANON_CX,
          wElev,
          wyCanon - WORLD1_CANON_CY,
          dt
        );
        rig.root.position.set(motion.x, motion.y, motion.z);
        if (rig.shadowMesh) {
          rig.shadowMesh.scale.set(motion.shadowScale, motion.shadowScale, 1);
        }

        const isHovered =
          hoveredWaitingMember?.partyId === party.id &&
          hoveredWaitingMember?.memberIdx === cIdx;
        animateWaitingCustomer3D({
          rig,
          seed: getSeed(cust.id) + cIdx,
          elapsedSec,
          isHappy,
          isAngry,
          isHovered,
          liftY: motion.liftY,
          armRaise: motion.armRaise,
          slideFactor: motion.slideFactor,
          leanZ: motion.leanZ,
        });
      }
    }

    for (let tIdx = 0; tIdx < slots.length; tIdx++) {
      const slot = slots[tIdx];
      if (isCounterBarCompanion(slot)) continue;
      const party = slot.party;
      if (!party) continue;
      let cachedElev = slotElevCache.get(slot.slotIndex);
      let tableElev: number;
      if (
        cachedElev &&
        cachedElev.x === slot.x &&
        cachedElev.y === slot.y &&
        cachedElev.topo === topology
      ) {
        tableElev = cachedElev.elev;
      } else {
        tableElev = resolveTableSurfaceElevationY(slot, topology);
        if (cachedElev) {
          cachedElev.x = slot.x;
          cachedElev.y = slot.y;
          cachedElev.topo = topology;
          cachedElev.elev = tableElev;
        } else {
          slotElevCache.set(slot.slotIndex, {
            x: slot.x,
            y: slot.y,
            topo: topology,
            elev: tableElev,
          });
        }
      }
      const seatKey = `${slot.capacity}_${slot.tableVariant ?? 'STD'}_${slot.barSeatIndex ?? 0}`;
      let seats = seatOffsetsCache.get(seatKey);
      if (!seats) {
        seats = getSeatOffsetsForTableSlot(slot);
        seatOffsetsCache.set(seatKey, seats);
      }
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

      for (let sIdx = 0; sIdx < seats.length; sIdx++) {
        const seat = seats[sIdx];
        const cust = seatedList[sIdx];
        if (!cust) continue;
        const id = `seat_${slot.slotIndex}_${cust.id}`;
        const key = `${cust.avatarVariant}_${cust.archetype}_${cust.colorId ?? 'none'}_${
          cust.genderHint ?? 'm'
        }_1`;
        activeIds.add(id);
        activeCustomerIds.add(cust.id);

        const rig = acquireCustomerRig(id, {
          key,
          variant: cust.avatarVariant,
          archetype: cust.archetype,
          colorId: cust.colorId,
          genderHint: cust.genderHint,
          seated: true,
        });

        const wx =
          slot.x +
          seat.x +
          (isCounterBar ? 0 : seat.side === 'left' ? 1.5 : -1.5) -
          WORLD1_CANON_CX;
        const wz = slot.y + seat.y - WORLD1_CANON_CY;
        const pose = computeCameraFriendlySeatPose(isCounterBar, seat.facing, sIdx);
        const targetY = CHAIR_3D_SEAT_Y + tableElev + 1;
        const smooth = customerMotion.updateSeated(cust.id, wx, targetY, wz, pose.bodyYaw, dt);
        rig.root.position.set(smooth.x, smooth.y, smooth.z);

        animateSeatedCustomer3D({
          rig,
          seed: getSeed(cust.id) + sIdx,
          elapsedSec,
          bodyYaw: smooth.yaw,
          headYaw: pose.headYaw,
          hopFactor: smooth.hopFactor,
          dropFactor: smooth.dropFactor,
          armRaise: smooth.armRaise,
          isHappy,
          isAngry,
          isReading,
          isEating,
        });
      }
    }

    // Live 3D dragged customer party (floating with raised hands, staying airborne above tables)
    syncDraggedParty3D({
      activeDrag,
      slots,
      topology,
      pool,
      group,
      customerPool,
      activeIds,
      activeCustomerIds,
      removeRig,
      acquireCustomerRig,
      customerMotion,
      dt,
      elapsedSec,
    });

    customerMotion.prune(activeCustomerIds);
    for (const id of customerPool.keys()) {
      if (!activeIds.has(id)) removeRig(id);
    }
  };

  const dispose = () => {
    customerMotion.clear();
    for (const r of customerPool.values()) {
      disposeRigNow(r);
    }
    customerPool.clear();
    for (const entry of dormantOrder) {
      disposeRigNow(entry.rig);
    }
    dormantOrder.length = 0;
    dormantPool.clear();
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
