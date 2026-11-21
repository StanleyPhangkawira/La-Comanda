import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as THREE from 'three';
import {
  ChefWorkerState,
  CustomerParty,
  ServerWorkerState,
  TableSlot,
} from '../../types/game';
import {
  getSeatOffsetsForCapacity,
  getWaitingClusterOffsets,
} from '../floor/floorCoords';
import { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import { FloorTopologyContext, getFloorElevationAt } from '../../engine/floorTopology';
import {
  BistroStylistSVG,
  ChefWorkerSVG,
  ServerWorkerSVG,
  VoxelCustomerSVG,
} from '../VoxelCustomerSVG';
import { canonToWorld3D, CHAIR_3D_SEAT_Y } from './world1CameraMath';
import { World1UnlitMaterialPool } from './world1LightingAndMats';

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
  showAllStations: boolean;
  selectedSlotIndex: number | null;
  selectedTrayId: string | null;
  grabbedPartyId?: string | null;
  camera: THREE.Camera;
  elapsedSec: number;
}

export interface World1People2DBillboardsHandle {
  group: THREE.Group;
  sync: (state: World1People2DBillboardSyncState) => void;
  dispose: () => void;
}

interface BillboardActor {
  key: string;
  root: THREE.Group;
  spriteMesh: THREE.Mesh;
  shadowMesh: THREE.Mesh | null;
  mat: THREE.MeshBasicMaterial;
  texKey: string;
}

const SVG_W = 288;
const SVG_H = 288;
const PLANE_W = 144;
const PLANE_H = 144;
const MAX_CACHED_TEXTURES = 220;

/**
 * Renders the exact 2D SVG character sprites (ServerWorkerSVG, ChefWorkerSVG,
 * BistroStylistSVG, VoxelCustomerSVG) inside the Three.js 3D scene as depth-tested
 * upright billboard quads.
 *
 * Because each sprite participates natively in the WebGL depth buffer (`alphaTest` +
 * `depthWrite: true`), characters standing behind 3D tables, counters, partitions,
 * walls, or seated in 3D chairs are occluded pixel-for-pixel by the GPU with zero
 * SVG clipPath artifacts or weird cut-offs—even while orbiting the 3D camera.
 */
export function buildWorld1People2DBillboards(
  mats: World1UnlitMaterialPool
): World1People2DBillboardsHandle {
  const group = new THREE.Group();
  group.name = 'world_people_2d_billboards';

  // Centered billboard plane: (0, 0) matches SVG character origin 1:1
  const standingGeo = new THREE.PlaneGeometry(PLANE_W, PLANE_H);
  const seatedGeo = new THREE.PlaneGeometry(PLANE_W, PLANE_H);

  const shadowGeo = new THREE.PlaneGeometry(46, 32);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: mats.softShadowTex,
    transparent: true,
    depthWrite: false,
  });

  // Shared LRU texture cache across all character sprites
  const texCache = new Map<string, THREE.CanvasTexture>();
  const pendingKeys = new Set<string>();
  let disposed = false;

  const touchCache = (key: string, tex: THREE.CanvasTexture) => {
    if (texCache.has(key)) {
      texCache.delete(key);
    }
    texCache.set(key, tex);
    if (texCache.size > MAX_CACHED_TEXTURES) {
      const oldestKey = texCache.keys().next().value;
      if (oldestKey) {
        const old = texCache.get(oldestKey);
        texCache.delete(oldestKey);
        old?.dispose();
      }
    }
  };

  const requestSpriteTexture = (
    key: string,
    elementFactory: () => React.ReactElement,
    onReady: (tex: THREE.CanvasTexture) => void
  ) => {
    const cached = texCache.get(key);
    if (cached) {
      touchCache(key, cached);
      onReady(cached);
      return;
    }
    if (pendingKeys.has(key)) return;
    pendingKeys.add(key);

    const svgEl = React.createElement(
      'svg',
      {
        xmlns: 'http://www.w3.org/2000/svg',
        width: SVG_W,
        height: SVG_H,
        viewBox: '-72 -72 144 144',
      },
      elementFactory()
    );
    const markup = renderToStaticMarkup(svgEl);
    const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      URL.revokeObjectURL(url);
      pendingKeys.delete(key);
      if (disposed) return;
      const canvas = document.createElement('canvas');
      canvas.width = SVG_W;
      canvas.height = SVG_H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, SVG_W, SVG_H);
      ctx.drawImage(img, 0, 0, SVG_W, SVG_H);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
      touchCache(key, tex);
      onReady(tex);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      pendingKeys.delete(key);
    };
    img.src = url;
  };

  const actors = new Map<string, BillboardActor>();

  const getOrCreateActor = (key: string, seated: boolean): BillboardActor => {
    const existing = actors.get(key);
    if (existing) return existing;

    const root = new THREE.Group();
    root.name = `bb_${key}`;
    const mat = new THREE.MeshBasicMaterial({
      alphaTest: 0.36,
      transparent: false,
      depthTest: true,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    const spriteMesh = new THREE.Mesh(seated ? seatedGeo : standingGeo, mat);
    spriteMesh.visible = false;
    root.add(spriteMesh);

    let shadowMesh: THREE.Mesh | null = null;
    if (!seated) {
      shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
      shadowMesh.rotation.x = -Math.PI / 2;
      shadowMesh.position.y = 0.8;
      root.add(shadowMesh);
    }

    group.add(root);
    const actor: BillboardActor = { key, root, spriteMesh, shadowMesh, mat, texKey: '' };
    actors.set(key, actor);
    return actor;
  };

  const bindSprite = (
    actor: BillboardActor,
    texKey: string,
    elementFactory: () => React.ReactElement
  ) => {
    if (actor.texKey === texKey) return;
    actor.texKey = texKey;
    const cached = texCache.get(texKey);
    if (cached) {
      touchCache(texKey, cached);
      actor.mat.map = cached;
      actor.mat.needsUpdate = true;
      actor.spriteMesh.visible = true;
      return;
    }
    requestSpriteTexture(texKey, elementFactory, (tex) => {
      if (disposed || actor.texKey !== texKey) return;
      actor.mat.map = tex;
      actor.mat.needsUpdate = true;
      actor.spriteMesh.visible = true;
    });
  };

  const BASE_SVG_TO_3D_SCALE = 1.13;

  const orientBillboard = (
    actor: BillboardActor,
    camera: THREE.Camera,
    scaleMult = 1,
    rollRad = 0,
    squashX = 1,
    squashY = 1
  ) => {
    // Full camera-aligned billboarding: keeps 2D sprites strictly parallel to the
    // camera image plane (zero squashing/foreshortening at any pitch or orbit angle).
    actor.spriteMesh.quaternion.copy(camera.quaternion);
    if (rollRad !== 0) {
      actor.spriteMesh.rotateZ(rollRad);
    }
    const s = scaleMult * BASE_SVG_TO_3D_SCALE;
    actor.spriteMesh.scale.set(s * squashX, s * squashY, s);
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
      showAllStations,
      selectedSlotIndex,
      selectedTrayId,
      grabbedPartyId,
      camera,
      elapsedSec,
    } = state;

    const coords = getDioramaStationCoords(roomSize);
    const activeKeys = new Set<string>();

    // 1. Server Waitress (origin (0,0) sits 32 units above floor)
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
      const bob = isMoving
        ? Math.abs(Math.sin(elapsedSec * 14)) * 6.5
        : isCleaning
        ? Math.abs(Math.sin(elapsedSec * 12)) * 3.5
        : Math.sin(elapsedSec * 3.2) * 1.8;
      const waddle = isMoving
        ? Math.sin(elapsedSec * 14) * 0.085
        : isCleaning
        ? Math.sin(elapsedSec * 12) * 0.10
        : 0;
      const squashPulse = isMoving
        ? Math.cos(elapsedSec * 28) * 0.04
        : Math.sin(elapsedSec * 3.2) * 0.025;

      actor.root.position.set(wx, elevY + 32, wz);
      if (actor.shadowMesh) actor.shadowMesh.position.y = -31.2;
      actor.spriteMesh.position.y = bob;
      orientBillboard(actor, camera, 1.0, waddle, 1 + squashPulse, 1 - squashPulse * 0.6);

      const traysKey = server.heldTrays.map((t) => `${t.colorId}${t.tableNumber}`).join(',');
      const texKey = `srv|${server.direction}|${traysKey}|${server.carryingDrink ? 1 : 0}${
        server.carryingDessert ? 1 : 0
      }${server.carryingTapas ? 1 : 0}|${isTakingPhoto ? 1 : 0}|${isCleaning ? 1 : 0}`;
      bindSprite(actor, texKey, () =>
        React.createElement(ServerWorkerSVG, {
          x: 0,
          y: 0,
          direction: server.direction,
          isMoving: false,
          heldTrays: server.heldTrays,
          carryingDrink: server.carryingDrink,
          carryingDessert: server.carryingDessert,
          carryingTapas: server.carryingTapas,
          isTakingPhoto,
          isCleaning,
        })
      );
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
      const isWalking = chef?.state === 'WALKING_TO_PASS' || chef?.state === 'WALKING_TO_STOVE';
      const bob = isWalking
        ? Math.abs(Math.sin(elapsedSec * 13)) * 5.5
        : isCooking
        ? Math.abs(Math.sin(elapsedSec * 11)) * 3.2
        : Math.sin(elapsedSec * 2.8) * 1.5;
      const waddle = isWalking
        ? Math.sin(elapsedSec * 13) * 0.075
        : isCooking
        ? Math.sin(elapsedSec * 11) * 0.06
        : 0;
      const chefSquash = isCooking ? Math.sin(elapsedSec * 22) * 0.03 : Math.sin(elapsedSec * 2.8) * 0.02;

      actor.root.position.set(wx, elevY + 28, wz);
      if (actor.shadowMesh) actor.shadowMesh.position.y = -27.2;
      actor.spriteMesh.position.y = bob;
      orientBillboard(actor, camera, 1.0, waddle, 1 + chefSquash, 1 - chefSquash * 0.6);

      const dir = chef?.direction ?? 'left';
      const orderKey = chef?.carryingOrder
        ? `${chef.carryingOrder.colorId}${chef.carryingOrder.tableNumber}`
        : 'none';
      const texKey = `chef|${dir}|${isCooking ? 1 : 0}|${orderKey}`;
      bindSprite(actor, texKey, () =>
        React.createElement(ChefWorkerSVG, {
          x: 0,
          y: 0,
          direction: dir,
          isCooking: Boolean(isCooking),
          isWalking: false,
          carryingOrder: chef?.carryingOrder ?? null,
        })
      );
    }

    // 3. Bistro Stylist
    if (stylistAvailable || showAllStations) {
      const key = 'stylist';
      activeKeys.add(key);
      const actor = getOrCreateActor(key, false);
      const elevY = topology
        ? getFloorElevationAt(coords.stylistX, coords.stylistY, topology)
        : 0;
      const [wx, , wz] = canonToWorld3D(coords.stylistX, coords.stylistY, 0);
      actor.root.position.set(wx, elevY + 28, wz);
      if (actor.shadowMesh) actor.shadowMesh.position.y = -27.2;
      const stWave = Math.sin(elapsedSec * 3.4);
      actor.spriteMesh.position.y = stWave * 1.8;
      orientBillboard(actor, camera, 1.24, Math.sin(elapsedSec * 4.5) * 0.045, 1 + stWave * 0.02, 1 - stWave * 0.015);

      const texKey = `stylist|down|${stylistAvailable ? 1 : 0}`;
      bindSprite(actor, texKey, () =>
        React.createElement(BistroStylistSVG, {
          x: 0,
          y: 0,
          facing: 'down',
          isWaving: stylistAvailable,
        })
      );
    }

    // 4. Waiting Line Guests
    waitingQueue.slice(0, waitingSlotY.length).forEach((party, idx) => {
      // While grabbed, the SVG drag ghost follows the pointer so hide the slot cluster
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

        actor.root.position.set(wx, elevY + 26, wz);
        if (actor.shadowMesh) actor.shadowMesh.position.y = -25.2;
        const wPhase = idx * 0.9 + mIdx * 0.7;
        const wBob = partyAngry
          ? Math.abs(Math.sin(elapsedSec * 10 + wPhase)) * 2.2
          : partyAnnoyed
          ? Math.abs(Math.sin(elapsedSec * 6.5 + wPhase)) * 2.0
          : Math.sin(elapsedSec * 3.2 + wPhase) * 2.2;
        const wRoll = partyAngry
          ? Math.sin(elapsedSec * 28 + wPhase) * 0.055
          : partyAnnoyed
          ? Math.sin(elapsedSec * 6.5 + wPhase) * 0.035
          : 0;
        const wSquash = Math.sin(elapsedSec * 3.2 + wPhase) * 0.025;
        actor.spriteMesh.position.y = wBob;
        orientBillboard(actor, camera, 1.0, wRoll, 1 + wSquash, 1 - wSquash * 0.6);

        const texKey = `cust|${cust.avatarVariant}|${party.archetype}|${cust.genderHint}|${party.colorId}|front|w|${
          partyAngry ? 'A' : partyAnnoyed ? 'N' : 'O'
        }`;
        bindSprite(actor, texKey, () =>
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
            colorId: party.colorId,
          })
        );
      });
    });

    // 5. Seated Customers (Grounded on CHAIR_3D_SEAT_Y + table's floorElevY!)
    slots.forEach((slot) => {
      const party = slot.party;
      if (!party) return;
      const tableElevY = topology ? getFloorElevationAt(slot.x, slot.y, topology) : 0;
      const seats = getSeatOffsetsForCapacity(slot.capacity);
      const seatedList = party.seatedSlots ?? party.customers;
      const isSelected = selectedSlotIndex === slot.slotIndex;
      const hasTray = Boolean(
        selectedTrayId && server.heldTrays.some((t) => t.id === selectedTrayId && t.slotIndex === slot.slotIndex)
      );
      const isAngry =
        party.hearts <= 1 && party.phase !== 'EATING' && party.phase !== 'CELEBRATING_PAYMENT';
      const isAnnoyed = Boolean(party.annoyedTimerSec && party.annoyedTimerSec > 0);
      const isHappy = party.phase === 'CELEBRATING_PAYMENT';
      const isServed =
        party.orderStatus === 'SERVED' ||
        party.phase === 'EATING' ||
        party.phase === 'EATING_DESSERT' ||
        Boolean(party.tapasEatTimerSec && party.tapasEatTimerSec > 0);

      seats.forEach((seat, sIdx) => {
        const cust = seatedList[sIdx];
        if (!cust) return;
        const key = `seat_${slot.slotIndex}_${sIdx}`;
        activeKeys.add(key);
        const actor = getOrCreateActor(key, true);
        const [wx, , wz] = canonToWorld3D(
          slot.x + seat.x + (seat.side === 'left' ? 2 : -2),
          slot.y + seat.y,
          0
        );

        actor.root.position.set(wx, CHAIR_3D_SEAT_Y + tableElevY + 18, wz);
        const sPhase = sIdx * 0.9 + slot.slotIndex * 0.5;
        const sBob = isHappy
          ? Math.abs(Math.sin(elapsedSec * 8 + sIdx)) * 7.5
          : isAngry
          ? Math.abs(Math.sin(elapsedSec * 12 + sPhase)) * 2.5
          : isServed
          ? Math.abs(Math.sin(elapsedSec * 6.5 + sPhase)) * 2.4
          : isSelected || hasTray
          ? Math.abs(Math.sin(elapsedSec * 5.5 + sPhase)) * 3.0
          : Math.sin(elapsedSec * 2.8 + sPhase) * 1.6;
        const sRoll = isHappy
          ? Math.sin(elapsedSec * 8 + sIdx) * 0.08
          : isAngry
          ? Math.sin(elapsedSec * 32 + sPhase) * 0.05
          : isServed
          ? Math.sin(elapsedSec * 6.5 + sPhase) * 0.04
          : isSelected || hasTray
          ? Math.sin(elapsedSec * 5.5 + sPhase) * 0.05
          : 0;
        const sSquash = Math.sin(elapsedSec * 2.8 + sPhase) * 0.022;
        actor.spriteMesh.position.y = sBob;
        orientBillboard(actor, camera, 1.0, sRoll, 1 + sSquash, 1 - sSquash * 0.6);

        const texKey = `cust|${cust.avatarVariant}|${party.archetype}|${cust.genderHint}|${
          cust.colorId ?? party.colorId
        }|${seat.facing}|${party.phase}|${isAngry ? 'A' : isAnnoyed ? 'N' : isHappy ? 'H' : 'O'}|${
          isServed ? 1 : 0
        }`;
        bindSprite(actor, texKey, () =>
          React.createElement(VoxelCustomerSVG, {
            x: 0,
            y: 0,
            variant: cust.avatarVariant,
            archetype: party.archetype,
            genderHint: cust.genderHint,
            facing: seat.facing,
            served: isServed,
            isCurrentTarget: isSelected || hasTray,
            seatIndex: sIdx + slot.slotIndex * 6,
            scaleMult: slot.capacity === 6 ? 1.12 : 1.18,
            isAngry,
            isAnnoyed,
            isHappy,
            colorId: cust.colorId ?? party.colorId,
            phase: party.phase,
            hideReadingMenu: true,
          })
        );
      });
    });

    // Prune vanished actors
    Array.from(actors.keys()).forEach((k) => {
      if (!activeKeys.has(k)) {
        const a = actors.get(k);
        if (a) {
          group.remove(a.root);
          a.mat.dispose();
        }
        actors.delete(k);
      }
    });
  };

  const dispose = () => {
    disposed = true;
    actors.forEach((a) => {
      group.remove(a.root);
      a.mat.dispose();
    });
    actors.clear();
    texCache.forEach((t) => t.dispose());
    texCache.clear();
    standingGeo.dispose();
    seatedGeo.dispose();
    shadowGeo.dispose();
    shadowMat.dispose();
  };

  return { group, sync, dispose };
}
