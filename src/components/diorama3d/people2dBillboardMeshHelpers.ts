import React from 'react';
import * as THREE from 'three';
import {
  ChefWorkerState,
  ServerWorkerState,
} from '../../types/game';
import {
  FloorTopologyContext,
  getFloorElevationAt,
} from '../../engine/floorTopology';
import { getFloorZoneHoles } from '../../engine/topology/floorZoneGraphBuilder';
import { isPointInPolygonRegion } from '../../utils/editor/polygonBoolean2d';
import {
  ChefWorkerSVG,
  ServerWorkerSVG,
} from '../VoxelCustomerSVG';
import type { createPaperDollSpriteCache } from './people2dSvgLayerSplitter';
export type PaperDollSpriteCache = ReturnType<typeof createPaperDollSpriteCache>;
import {
  PaperDollActor,
} from './people2dPaperDollRig';

export type BillboardFacing = 'front' | 'back' | 'left' | 'right';

export interface BillboardOverlaySharedResources {
  bookCoverGeo: THREE.BoxGeometry;
  bookPageGeo: THREE.BoxGeometry;
  bookSpineGeo: THREE.BoxGeometry;
  bookCoverMat: THREE.MeshBasicMaterial;
  bookPageMat: THREE.MeshBasicMaterial;
  bookSpineMat: THREE.MeshBasicMaterial;
  peekGeo: THREE.CircleGeometry;
  peekMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

/** Shared depth-tested geometries and materials for 3D reading menu books and overhang peek halos. */
export function createBillboardOverlaySharedResources(): BillboardOverlaySharedResources {
  const bookCoverGeo = new THREE.BoxGeometry(11.5, 14.5, 1.1);
  const bookPageGeo = new THREE.BoxGeometry(10.2, 13.0, 0.7);
  const bookSpineGeo = new THREE.BoxGeometry(2.2, 14.8, 1.4);
  const bookCoverMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#881337'),
    depthTest: true,
    depthWrite: true,
  });
  const bookSpineMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#D4A548'),
    depthTest: true,
    depthWrite: true,
  });
  const bookPageMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FFFBEB'),
    depthTest: true,
    depthWrite: true,
  });

  const peekGeo = new THREE.CircleGeometry(19, 20);
  const peekMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FDE68A'),
    transparent: true,
    opacity: 0.36,
    depthTest: true,
    depthFunc: THREE.GreaterDepth,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  return {
    bookCoverGeo,
    bookPageGeo,
    bookSpineGeo,
    bookCoverMat,
    bookPageMat,
    bookSpineMat,
    peekGeo,
    peekMat,
    dispose: () => {
      bookCoverGeo.dispose();
      bookPageGeo.dispose();
      bookSpineGeo.dispose();
      bookCoverMat.dispose();
      bookSpineMat.dispose();
      bookPageMat.dispose();
      peekGeo.dispose();
      peekMat.dispose();
    },
  };
}

/**
 * Smoothly approaches the canonical surface elevation (`elevationY`) at `(x, y)` so actors
 * climb ramps and stepped staircases fluidly without vertical jitter.
 */
export function resolveSmoothedActorElevationY(
  actor: PaperDollActor,
  x: number,
  y: number,
  topology: FloorTopologyContext | undefined,
  elapsedSec: number,
  includeUpperLofts = false
): number {
  const rawElev = topology ? getFloorElevationAt(x, y, topology, includeUpperLofts) : 0;
  if (actor.smoothedElevY === undefined || actor.lastSyncSec === undefined) {
    actor.smoothedElevY = rawElev;
    actor.lastSyncSec = elapsedSec;
    return rawElev;
  }
  const dt = Math.max(0.001, Math.min(0.12, elapsedSec - actor.lastSyncSec));
  actor.lastSyncSec = elapsedSec;
  if (Math.abs(rawElev - actor.smoothedElevY) < 0.25) {
    actor.smoothedElevY = rawElev;
  } else {
    const alpha = 1 - Math.exp(-18 * dt);
    actor.smoothedElevY += (rawElev - actor.smoothedElevY) * alpha;
  }
  return actor.smoothedElevY;
}

/**
 * Returns `true` when any upper-floor zone or high supported loft spans above `(x, y)`
 * at least 18 units higher than `actorElevY`.
 */
export function isActorUnderUpperOverhang(
  x: number,
  y: number,
  actorElevY: number,
  topology?: FloorTopologyContext
): boolean {
  const tiers = topology?.tiers;
  if (tiers) {
    for (const tier of tiers) {
      if (!tier.walkableUnderneath || tier.elevation <= actorElevY + 18) continue;
      const inside =
        tier.contour && tier.contour.length >= 4
          ? isPointInPolygonRegion(x, y, { contour: tier.contour, holes: tier.holes })
          : Math.abs(x - tier.x) <= tier.w * 0.5 && Math.abs(y - tier.y) <= tier.d * 0.5;
      if (inside) return true;
    }
  }
  const zones = topology?.zoneGraph?.zones;
  if (!zones || zones.length <= 1) return false;
  for (const z of zones) {
    if (z.elevationY <= actorElevY + 18) continue;
    const inside =
      z.contour.length >= 3
        ? isPointInPolygonRegion(x, y, { contour: z.contour, holes: getFloorZoneHoles(z) })
        : x >= z.bounds.left && x <= z.bounds.right && y >= z.bounds.top && y <= z.bounds.bottom;
    if (inside) return true;
  }
  return false;
}

/**
 * Attaches or updates a depth-tested 3D open menu book prop in front of seated customers who are
 * currently reading their menus (`party.phase === 'READING_MENU'`).
 */
export function syncActorReadingMenuBook3D(
  actor: PaperDollActor,
  isReadingMenu: boolean,
  facing: BillboardFacing,
  shared: BillboardOverlaySharedResources
): void {
  if (!isReadingMenu) {
    if (actor.menuBookGroup) actor.menuBookGroup.visible = false;
    return;
  }

  if (!actor.menuBookGroup) {
    const book = new THREE.Group();
    book.name = `${actor.key}_menu_book_3d`;

    const leftWing = new THREE.Mesh(shared.bookCoverGeo, shared.bookCoverMat);
    leftWing.position.set(-5.6, 0, -1.2);
    leftWing.rotation.y = 0.42;

    const rightWing = new THREE.Mesh(shared.bookCoverGeo, shared.bookCoverMat);
    rightWing.position.set(5.6, 0, -1.2);
    rightWing.rotation.y = -0.42;

    const leftPage = new THREE.Mesh(shared.bookPageGeo, shared.bookPageMat);
    leftPage.position.set(-5.3, 0, -0.35);
    leftPage.rotation.y = 0.42;

    const rightPage = new THREE.Mesh(shared.bookPageGeo, shared.bookPageMat);
    rightPage.position.set(5.3, 0, -0.35);
    rightPage.rotation.y = -0.42;

    const spine = new THREE.Mesh(shared.bookSpineGeo, shared.bookSpineMat);
    spine.position.set(0, 0, -2.2);

    book.add(leftWing, rightWing, leftPage, rightPage, spine);
    actor.root.add(book);
    actor.menuBookGroup = book;
  }

  const grp = actor.menuBookGroup;
  grp.visible = true;
  const distZ = facing === 'back' ? -13 : 13;
  const sideX = facing === 'left' ? -12 : facing === 'right' ? 12 : 0;
  const yaw =
    facing === 'left'
      ? -Math.PI * 0.42
      : facing === 'right'
      ? Math.PI * 0.42
      : facing === 'back'
      ? Math.PI
      : 0;
  grp.position.set(sideX, 5.5, facing === 'left' || facing === 'right' ? 0 : distZ);
  grp.rotation.set(-0.28, yaw, 0);
}

/**
 * Toggles a warm depth-fail (`GreaterDepth`) silhouette peek halo when a character walks beneath
 * a second-floor overhang so players can always spot obscured actors cleanly.
 */
export function syncActorOverhangPeekHalo(
  actor: PaperDollActor,
  isUnderOverhang: boolean,
  shared: BillboardOverlaySharedResources
): void {
  if (!isUnderOverhang) {
    if (actor.overhangPeekMesh) actor.overhangPeekMesh.visible = false;
    return;
  }

  if (!actor.overhangPeekMesh) {
    const peek = new THREE.Mesh(shared.peekGeo, shared.peekMat);
    peek.name = `${actor.key}_overhang_peek`;
    peek.renderOrder = 3;
    actor.billboardGroup.add(peek);
    actor.overhangPeekMesh = peek;
  }

  actor.overhangPeekMesh.visible = true;
  actor.overhangPeekMesh.position.set(0, 14, 0);
}

/** Builds/caches the sprite bundle for the Server worker. */
export function requestServerBillboardBundle(
  spriteCache: PaperDollSpriteCache,
  server: ServerWorkerState
) {
  const isMoving =
    (server.activeTask !== null && server.taskWaitSec <= 0 && server.waypoints.length > 0) ||
    (server.activeTask === null && server.taskQueue.length > 0);
  const isCleaning = server.activeTask?.type === 'BUS' && server.taskWaitSec > 0;
  const isTakingPhoto = server.cameraFlashSec > 0;
  const traysKey = server.heldTrays
    .map((t) => `${t.colorId}${t.tableNumber}${t.targetType === 'PACKAGING' ? 'P' : ''}`)
    .join(',');
  const spriteKey = `srv|${server.direction}|${isMoving ? 1 : 0}|${traysKey}|${
    server.carryingDrink ? 1 : 0
  }${server.carryingDessert ? 1 : 0}${server.carryingTapas ? 1 : 0}|${
    isTakingPhoto ? 1 : 0
  }|${isCleaning ? 1 : 0}`;
  return spriteCache.getOrRequest(spriteKey, () =>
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
}

/** Builds/caches the sprite bundle for the Chef worker. */
export function requestChefBillboardBundle(
  spriteCache: PaperDollSpriteCache,
  chef: ChefWorkerState | undefined
) {
  const isCooking = chef?.state === 'COOKING';
  const isWalking =
    chef?.state === 'WALKING_TO_PASS' || chef?.state === 'WALKING_TO_STOVE';
  const dir = chef?.direction ?? 'left';
  const orderKey = chef?.carryingOrder
    ? `${chef.carryingOrder.colorId}${chef.carryingOrder.tableNumber}${
        chef.carryingOrder.targetType === 'PACKAGING' ? 'P' : ''
      }`
    : 'none';
  const spriteKey = `chef|${dir}|${isCooking ? 1 : 0}|${isWalking ? 1 : 0}|${orderKey}`;
  return spriteCache.getOrRequest(spriteKey, () =>
    React.createElement(ChefWorkerSVG, {
      x: 0,
      y: 0,
      direction: dir,
      isCooking: Boolean(isCooking),
      isWalking: Boolean(isWalking),
      carryingOrder: chef?.carryingOrder ?? null,
    })
  );
}
