import React from 'react';
import * as THREE from 'three';
import {
  ChefWorkerState,
  CustomerParty,
  ServerWorkerState,
  TableSlot,
} from '../../types/game';
import { getWaitingClusterOffsets } from '../floor/floorCoords';
import { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import { FloorTopologyContext, getFloorElevationAt } from '../../engine/floorTopology';
import { STYLIST_SETUP_SEC } from '../../engine/floorSimHelpers';
import {
  getSeatOffsetsForTableSlot,
  getTableVisualDims,
} from '../../engine/worldMechanics';
import {
  createInitialSeatedSlots,
} from '../../engine/tableProgression';
import { isCounterBarCompanion, isCounterBarSlot } from '../../engine/counterBarLogic';
import {
  BistroStylistSVG,
  ChefWorkerSVG,
  ServerWorkerSVG,
  VoxelCustomerSVG,
} from '../VoxelCustomerSVG';
import { canonToWorld3D, CHAIR_3D_SEAT_Y } from './world1CameraMath';
import { World1UnlitMaterialPool } from './world1LightingAndMats';
import { createPaperDollSpriteCache } from './people2dSvgLayerSplitter';
import {
  animatePaperDollActor,
  bindPaperDollBundle,
  createPaperDollActor,
  createPaperDollPlaneGeometry,
  disposePaperDollActor,
  PaperDollActor,
} from './people2dPaperDollRig';

export interface World1People2DBillboardSyncState {
  visible: boolean;
  roomSize: DioramaRoomSize;
  topology?: FloorTopologyContext;
  slots: TableSlot[];
  waitingQueue: CustomerParty[];
  waitingSlotY: readonly number[];
  server: ServerWorkerState;
  chef?: ChefWorkerState;
  stylistAvailable: boolean;
  isStylistArmed?: boolean;
  isDraggingStylist?: boolean;
  isStartingPeriod?: boolean;
  showAllStations: boolean;
  selectedSlotIndex: number | null;
  selectedTrayId: string | null;
  grabbedPartyId?: string | null;
  hoveredWaitingMember?: { partyId: string; memberIdx: number } | null;
  camera: THREE.Camera;
  elapsedSec: number;
}

export interface World1People2DBillboardsHandle {
  group: THREE.Group;
  sync: (state: World1People2DBillboardSyncState) => void;
  dispose: () => void;
}

// Calibrated 1:1 with DioramaPerspectiveSceneSVG object scale (backObjScale/backScaleX ≈ 1.07)
const BASE_SVG_TO_3D_SCALE = 1.07;

/**
 * Renders every 2D SVG character (Server, Chef, Stylist, Waiting & Seated Customers)
 * inside Three.js as multi-layer animated paper-doll billboards.
 *
 * Each animated SVG limb/head/eye/particle splits into its own depth-tested quad
 * evaluated at 60fps from exact CSS @keyframes ports, giving pixel-accurate GPU
 * depth occlusion behind 3D tables, chairs, counters, and partitions at any camera angle.
 */
export function buildWorld1People2DBillboards(
  mats: World1UnlitMaterialPool,
  maxAnisotropy = 4
): World1People2DBillboardsHandle {
  const group = new THREE.Group();
  group.name = 'world_people_2d_billboards';

  const sharedPlaneGeo = createPaperDollPlaneGeometry();
  const shadowGeo = new THREE.PlaneGeometry(46, 32);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: mats.softShadowTex,
    transparent: true,
    depthWrite: false,
  });

  const spriteCache = createPaperDollSpriteCache(180, maxAnisotropy);
  const actors = new Map<string, PaperDollActor>();

  const getOrCreateActor = (key: string, seated: boolean): PaperDollActor => {
    const existing = actors.get(key);
    if (existing) return existing;
    const actor = createPaperDollActor(key, seated, shadowGeo, shadowMat);
    group.add(actor.root);
    actors.set(key, actor);
    return actor;
  };

  const sync = (state: World1People2DBillboardSyncState) => {
    group.visible = state.visible;
    if (!state.visible) return;

    const {
      roomSize,
      topology,
      slots,
      waitingQueue,
      waitingSlotY,
      server,
      chef,
      stylistAvailable,
      isStylistArmed = false,
      isDraggingStylist = false,
      isStartingPeriod = false,
      showAllStations,
      selectedSlotIndex,
      selectedTrayId,
      grabbedPartyId,
      hoveredWaitingMember = null,
      camera,
      elapsedSec,
    } = state;

    const coords = getDioramaStationCoords(roomSize);
    const activeKeys = new Set<string>();

    // 1. Server Waitress
    {
      const key = 'server';
      activeKeys.add(key);
      const actor = getOrCreateActor(key, false);
      const elevY = topology ? getFloorElevationAt(server.x, server.y, topology) : 0;
      const [wx, , wz] = canonToWorld3D(server.x, server.y, 0);
      const isMoving =
        (server.activeTask !== null && server.taskWaitSec <= 0 && server.waypoints.length > 0) ||
        (server.activeTask === null && server.taskQueue.length > 0);
      const isCleaning = server.activeTask?.type === 'BUS' && server.taskWaitSec > 0;
      const isTakingPhoto = server.cameraFlashSec > 0;

      actor.root.position.set(wx, elevY + 31.5, wz);
      if (actor.shadowMesh) actor.shadowMesh.position.y = -30.7;

      const traysKey = server.heldTrays
        .map((t) => `${t.colorId}${t.tableNumber}${t.targetType === 'PACKAGING' ? 'P' : ''}`)
        .join(',');
      const spriteKey = `srv|${server.direction}|${isMoving ? 1 : 0}|${traysKey}|${
        server.carryingDrink ? 1 : 0
      }${server.carryingDessert ? 1 : 0}${server.carryingTapas ? 1 : 0}|${
        isTakingPhoto ? 1 : 0
      }|${isCleaning ? 1 : 0}`;
      const bundle = spriteCache.getOrRequest(spriteKey, () =>
        React.createElement(ServerWorkerSVG, {
          x: 0,
          y: 0,
          direction: server.direction,
          isMoving,
          heldTrays: server.heldTrays,
          carryingDrink: server.carryingDrink,
          carryingDessert: server.carryingDessert,
          carryingTapas: server.carryingTapas,
          isTakingPhoto,
          isCleaning,
        })
      );
      bindPaperDollBundle(actor, bundle, sharedPlaneGeo, elapsedSec);
      animatePaperDollActor(actor, camera, elapsedSec, BASE_SVG_TO_3D_SCALE);
    }

    // 2. Chef
    {
      const key = 'chef';
      activeKeys.add(key);
      const actor = getOrCreateActor(key, false);
      const cx = chef ? chef.x : coords.chefX;
      const cy = chef ? chef.y : coords.chefY;
      const elevY = topology ? getFloorElevationAt(cx, cy, topology) : 0;
      const [wx, , wz] = canonToWorld3D(cx, cy, 0);
      const isCooking = chef?.state === 'COOKING';
      const isWalking =
        chef?.state === 'WALKING_TO_PASS' || chef?.state === 'WALKING_TO_STOVE';
      const dir = chef?.direction ?? 'left';

      actor.root.position.set(wx, elevY + 28, wz);
      if (actor.shadowMesh) actor.shadowMesh.position.y = -27.2;

      const orderKey = chef?.carryingOrder
        ? `${chef.carryingOrder.colorId}${chef.carryingOrder.tableNumber}${
            chef.carryingOrder.targetType === 'PACKAGING' ? 'P' : ''
          }`
        : 'none';
      const spriteKey = `chef|${dir}|${isCooking ? 1 : 0}|${isWalking ? 1 : 0}|${orderKey}`;
      const bundle = spriteCache.getOrRequest(spriteKey, () =>
        React.createElement(ChefWorkerSVG, {
          x: 0,
          y: 0,
          direction: dir,
          isCooking: Boolean(isCooking),
          isWalking: Boolean(isWalking),
          carryingOrder: chef?.carryingOrder ?? null,
        })
      );
      bindPaperDollBundle(actor, bundle, sharedPlaneGeo, elapsedSec);
      animatePaperDollActor(actor, camera, elapsedSec, BASE_SVG_TO_3D_SCALE);
    }

    // 3. Idle Bistro Stylist NPC (hidden while dragged as SVG ghost)
    if ((stylistAvailable || showAllStations) && !isDraggingStylist) {
      const key = 'stylist_idle';
      activeKeys.add(key);
      const actor = getOrCreateActor(key, false);
      const elevY = topology
        ? getFloorElevationAt(coords.stylistX, coords.stylistY, topology)
        : 0;
      const [wx, , wz] = canonToWorld3D(coords.stylistX, coords.stylistY, 0);
      const waving = stylistAvailable && !isStartingPeriod;

      actor.root.position.set(wx, elevY + 28, wz);
      if (actor.shadowMesh) actor.shadowMesh.position.y = -27.2;

      const spriteKey = `sty_idle|${waving ? 1 : 0}|${isStylistArmed ? 1 : 0}`;
      const bundle = spriteCache.getOrRequest(spriteKey, () =>
        React.createElement(BistroStylistSVG, {
          x: 0,
          y: 0,
          scale: 1.24,
          facing: 'down',
          isWaving: waving,
          isHovered: isStylistArmed,
        })
      );
      bindPaperDollBundle(actor, bundle, sharedPlaneGeo, elapsedSec);
      animatePaperDollActor(actor, camera, elapsedSec, BASE_SVG_TO_3D_SCALE);
    }

    // 4. Waiting Line Guests
    waitingQueue.slice(0, waitingSlotY.length).forEach((party, idx) => {
      if (grabbedPartyId && party.id === grabbedPartyId) return;
      const slotY = waitingSlotY[idx] ?? waitingSlotY[waitingSlotY.length - 1];
      const offsets = getWaitingClusterOffsets(party.customers.length);
      const partyAngry = party.hearts <= 1;
      const partyAnnoyed = Boolean(party.annoyedTimerSec && party.annoyedTimerSec > 0);

      party.customers.forEach((cust, mIdx) => {
        const off = offsets[mIdx] ?? { dx: 0, dy: 4 };
        const key = `wait_${party.id}_${mIdx}`;
        activeKeys.add(key);
        const actor = getOrCreateActor(key, false);
        const gx = coords.waitingX + off.dx;
        const gy = slotY + off.dy;
        const elevY = topology ? getFloorElevationAt(gx, gy, topology) : 0;
        const [wx, , wz] = canonToWorld3D(gx, gy, 0);
        const isHovered =
          !isStartingPeriod &&
          hoveredWaitingMember?.partyId === party.id &&
          hoveredWaitingMember?.memberIdx === mIdx;

        actor.root.position.set(wx, elevY + 26, wz);
        if (actor.shadowMesh) actor.shadowMesh.position.y = -25.2;

        const spriteKey = `wait|${cust.avatarVariant}|${party.archetype}|${cust.genderHint}|${
          cust.colorId ?? party.colorId
        }|${mIdx}|${partyAngry ? 'A' : partyAnnoyed ? 'N' : 'O'}|${isHovered ? 1 : 0}`;
        const bundle = spriteCache.getOrRequest(spriteKey, () =>
          React.createElement(VoxelCustomerSVG, {
            x: 0,
            y: 0,
            variant: cust.avatarVariant,
            archetype: party.archetype,
            genderHint: cust.genderHint,
            facing: 'front',
            served: false,
            isCurrentTarget: false,
            seatIndex: mIdx,
            size: 'mini',
            isAngry: partyAngry,
            isAnnoyed: partyAnnoyed,
            isHovered,
            colorId: cust.colorId ?? party.colorId,
          })
        );
        bindPaperDollBundle(actor, bundle, sharedPlaneGeo, elapsedSec);
        animatePaperDollActor(actor, camera, elapsedSec, BASE_SVG_TO_3D_SCALE);
      });
    });

    // 5. Seated Customers + Table-Working / Celebrating Bistro Stylist
    slots.forEach((slot) => {
      const tableElevY = topology ? getFloorElevationAt(slot.x, slot.y, topology) : 0;
      const isBar = isCounterBarSlot(slot);
      const isBarCompanion = isCounterBarCompanion(slot);

      // 5a. Stylist orbiting or celebrating at this table
      const isSettingUpDecor = Boolean(slot.decorSetupTimerSec && slot.decorSetupTimerSec > 0);
      const isFinishingDecor = Boolean(slot.decorFinishTimerSec && slot.decorFinishTimerSec > 0);
      if (!isBar && (isSettingUpDecor || isFinishingDecor)) {
        const { tw, th } = getTableVisualDims(slot);
        const key = `sty_tbl_${slot.slotIndex}`;
        activeKeys.add(key);
        const actor = getOrCreateActor(key, false);
        let sx = slot.x;
        let sy = slot.y + th * 0.5 + 32;
        let facing: 'down' | 'up' | 'left' | 'right' = 'down';
        if (isSettingUpDecor) {
          const decorElapsed = Math.max(0, STYLIST_SETUP_SEC - (slot.decorSetupTimerSec ?? 0));
          const hopIdx = Math.floor(decorElapsed / 1.5) % 4;
          if (hopIdx === 0) {
            sx = slot.x - tw * 0.5 - 24;
            sy = slot.y + 2;
            facing = 'right';
          } else if (hopIdx === 1) {
            sx = slot.x;
            sy = slot.y - th * 0.5 - 18;
            facing = 'down';
          } else if (hopIdx === 2) {
            sx = slot.x + tw * 0.5 + 24;
            sy = slot.y + 2;
            facing = 'left';
          } else {
            sx = slot.x;
            sy = slot.y + th * 0.5 + 32;
            facing = 'up';
          }
        }
        const [wx, , wz] = canonToWorld3D(sx, sy, 0);
        actor.root.position.set(wx, tableElevY + 28, wz);
        if (actor.shadowMesh) actor.shadowMesh.position.y = -27.2;

        const spriteKey = isFinishingDecor
          ? `sty_celeb|${slot.slotIndex}`
          : `sty_work|${facing}`;
        const bundle = spriteCache.getOrRequest(spriteKey, () =>
          React.createElement(BistroStylistSVG, {
            x: 0,
            y: 0,
            scale: isFinishingDecor ? 1.18 : 1.12,
            facing,
            isWorking: isSettingUpDecor,
            isCelebrating: isFinishingDecor,
          })
        );
        bindPaperDollBundle(actor, bundle, sharedPlaneGeo, elapsedSec);
        animatePaperDollActor(actor, camera, elapsedSec, BASE_SVG_TO_3D_SCALE);
      }

      if (isBarCompanion) return;
      const party = slot.party;
      if (!party) return;

      const seats = getSeatOffsetsForTableSlot(slot);
      const seatedList =
        party.seatedSlots ?? createInitialSeatedSlots(party.customers, slot.capacity);
      const isSelected = selectedSlotIndex === slot.slotIndex;
      const hasHeldTray = server.heldTrays.some(
        (t) => t.targetType !== 'PACKAGING' && t.slotIndex === slot.slotIndex
      );
      const hasSelectedTray = Boolean(
        selectedTrayId &&
          server.heldTrays.some(
            (t) => t.id === selectedTrayId && t.slotIndex === slot.slotIndex
          )
      );
      const isTarget = isSelected || hasHeldTray || hasSelectedTray;
      const isCelebrating = party.phase === 'CELEBRATING_PAYMENT';
      const isAngry =
        party.hearts <= 1 && party.phase !== 'EATING' && !isCelebrating;
      const isAnnoyed = Boolean(party.annoyedTimerSec && party.annoyedTimerSec > 0);
      const isServed =
        party.orderStatus === 'SERVED' ||
        party.phase === 'EATING' ||
        party.phase === 'EATING_DESSERT' ||
        Boolean(party.tapasEatTimerSec && party.tapasEatTimerSec > 0);
      const scaleMult = isBar ? 1.18 : slot.capacity === 6 ? 1.14 : 1.22;

      seats.forEach((seat, sIdx) => {
        const cust = seatedList[sIdx];
        if (!cust) return;
        const key = `seat_${slot.slotIndex}_${sIdx}`;
        activeKeys.add(key);
        const actor = getOrCreateActor(key, true);
        const dxNudge = seat.facing === 'back' ? 0 : seat.side === 'left' ? 2 : -2;
        const dzNudge = isBar ? 4 : 0;
        const [wx, , wz] = canonToWorld3D(
          slot.x + seat.x + dxNudge,
          slot.y + seat.y + dzNudge,
          0
        );

        actor.root.position.set(wx, CHAIR_3D_SEAT_Y + tableElevY + 18, wz);

        const matchPopup = party.seatMatchPopups?.[sIdx] ?? null;
        const isSeatHappy =
          Boolean(matchPopup && matchPopup.timerSec > 0) ||
          isCelebrating ||
          Boolean(party.happyTimerSec && party.happyTimerSec > 0);
        const seatIdx = sIdx + slot.slotIndex * 6;
        const spriteKey = `seat|${cust.avatarVariant}|${party.archetype}|${cust.genderHint}|${
          cust.colorId ?? party.colorId
        }|${seat.facing}|${party.phase}|${isAngry ? 'A' : isAnnoyed ? 'N' : isSeatHappy ? 'H' : 'O'}|${
          isServed ? 1 : 0
        }|${isTarget ? 1 : 0}|${scaleMult}|${seatIdx % 6}`;
        const bundle = spriteCache.getOrRequest(spriteKey, () =>
          React.createElement(VoxelCustomerSVG, {
            x: 0,
            y: 0,
            variant: cust.avatarVariant,
            archetype: party.archetype,
            genderHint: cust.genderHint,
            facing: seat.facing,
            served: isServed,
            isCurrentTarget: isTarget,
            seatIndex: seatIdx,
            scaleMult,
            isAngry,
            isAnnoyed,
            isHappy: isSeatHappy,
            colorId: cust.colorId ?? party.colorId,
            phase: party.phase,
            hideReadingMenu: true,
          })
        );
        bindPaperDollBundle(actor, bundle, sharedPlaneGeo, elapsedSec);
        animatePaperDollActor(actor, camera, elapsedSec, BASE_SVG_TO_3D_SCALE);
      });
    });

    // Prune vanished actors
    Array.from(actors.keys()).forEach((k) => {
      if (!activeKeys.has(k)) {
        const a = actors.get(k);
        if (a) {
          group.remove(a.root);
          disposePaperDollActor(a);
        }
        actors.delete(k);
      }
    });
  };

  const dispose = () => {
    actors.forEach((a) => {
      group.remove(a.root);
      disposePaperDollActor(a);
    });
    actors.clear();
    spriteCache.dispose();
    sharedPlaneGeo.dispose();
    shadowGeo.dispose();
    shadowMat.dispose();
  };

  return { group, sync, dispose };
}
