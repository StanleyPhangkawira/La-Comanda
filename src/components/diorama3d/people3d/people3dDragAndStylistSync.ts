import * as THREE from 'three';
import { TableSlot } from '../../../types/game';
import { DragState, getWaitingClusterOffsets } from '../../floor/floorCoords';
import { getDragStateElevationY } from '../../../hooks/dragFeedbackHelpers';
import { STYLIST_SETUP_SEC } from '../../../engine/floorSimHelpers';
import {
  getSeatOffsetsForTableSlot,
  getTableVisualDims,
} from '../../../engine/worldMechanics';
import {
  getCounterBarPartySeatOffsets,
  isCounterBarCompanion,
  isCounterBarSlot,
} from '../../../engine/counterBarLogic';
import {
  FloorTopologyContext,
  getFloorElevationAt,
  resolveTableSurfaceElevationY,
} from '../../../engine/floorTopology';
import { canonToWorld3D } from '../world1CameraMath';
import { enablePbrShadowsOnHierarchy } from '../world1StylizedPbr';
import { getDevicePerfProfile } from '../../../utils/devicePerfTier';
import {
  directionToYaw,
  PEOPLE3D_HEAD_TILT_X,
  People3DGeometryPool,
} from './people3dGeometryPool';
import { buildChibiCustomerRig3D, PersonRig } from './people3dCustomerBuilder';
import { StylistWorker3DRig } from './people3dChefStylistBuilder';
import {
  applyCharacterFaceMode,
  hashStringSeed,
  isCharacterBlinking,
} from './people3dAnimations';
import type { CustomerMotionTracker } from './people3dMotionTracker';

export { applyCharacterFaceMode };

/**
 * Computes square, natural chair-aligned seated orientation so diners sit straight in
 * their chairs facing directly across the table (never diagonally twisted off the seat).
 */
export function computeCameraFriendlySeatPose(
  isCounterBar: boolean,
  seatFacing: 'left' | 'right' | 'back',
  _seatIdx: number
): { bodyYaw: number; headYaw: number } {
  if (isCounterBar) {
    return { bodyYaw: Math.PI, headYaw: 0 };
  }
  if (seatFacing === 'right') {
    return { bodyYaw: Math.PI / 2, headYaw: -0.14 };
  }
  if (seatFacing === 'left') {
    return { bodyYaw: -Math.PI / 2, headYaw: 0.14 };
  }
  return { bodyYaw: Math.PI, headYaw: 0 };
}

export interface SyncStylist3DParams {
  stylistRig: StylistWorker3DRig;
  slots: TableSlot[];
  activeDrag?: DragState | null;
  topology?: FloorTopologyContext;
  stylistX: number;
  stylistY: number;
  stylistAvailable: boolean;
  showAllStations: boolean;
  elapsedSec: number;
}

/**
 * Synchronizes the 3D Bistro Stylist across all live states:
 * 1) Being dragged in 3D across the floor (clean static lifted pose + grounded floor shadow)
 * 2) Actively orbiting/decorating or celebrating at a table
 * 3) Standing firmly grounded at her corner station (zero vertical floor-clip bobbing)
 */
export function syncStylist3D(params: SyncStylist3DParams): void {
  const {
    stylistRig,
    slots,
    activeDrag,
    topology,
    stylistX,
    stylistY,
    stylistAvailable,
    showAllStations,
    elapsedSec,
  } = params;

  const flamePulse = 0.92 + Math.sin(elapsedSec * 16) * 0.14;
  stylistRig.candleFlame.scale.set(
    flamePulse,
    1 + Math.sin(elapsedSec * 19) * 0.18,
    flamePulse
  );

  // 1. Live 3D Dragging of Bistro Stylist — clean static upright lifted pose
  if (activeDrag?.type === 'STYLIST') {
    stylistRig.root.visible = true;
    const dragElev = getDragStateElevationY(activeDrag);
    const [dx, , dz] = canonToWorld3D(activeDrag.svgX, activeDrag.svgY, 0);
    stylistRig.root.position.set(dx, dragElev, dz);
    stylistRig.bodyGrp.position.set(0, 14, 0);
    stylistRig.bodyGrp.rotation.set(0, 0, 0);
    stylistRig.headGrp.rotation.set(PEOPLE3D_HEAD_TILT_X, 0, 0);
    stylistRig.leftLeg.rotation.x = 0;
    stylistRig.rightLeg.rotation.x = 0;
    stylistRig.leftArm.rotation.set(0, 0, 0.16);
    stylistRig.rightArm.rotation.set(-0.8, 0, -0.06);
    stylistRig.shadowMesh.scale.set(0.82, 0.82, 1);
    applyCharacterFaceMode(stylistRig.face, 'neutral');
    return;
  }

  // 2. Decorating or Celebrating at a Table
  const activeTableSlot = slots.find(
    (s) =>
      !isCounterBarSlot(s) &&
      ((s.decorSetupTimerSec ?? 0) > 0 || (s.decorFinishTimerSec ?? 0) > 0)
  );
  if (activeTableSlot) {
    stylistRig.root.visible = true;
    const isSettingUp = (activeTableSlot.decorSetupTimerSec ?? 0) > 0;
    const { tw, th } = getTableVisualDims(activeTableSlot);
    const tableElev = resolveTableSurfaceElevationY(activeTableSlot, topology);
    let sx = activeTableSlot.x;
    let sy = activeTableSlot.y + th * 0.5 + 32;
    let bodyYaw = 0;

    if (isSettingUp) {
      const decorElapsed = Math.max(
        0,
        STYLIST_SETUP_SEC - (activeTableSlot.decorSetupTimerSec ?? 0)
      );
      const hopIdx = Math.floor(decorElapsed / 1.5) % 4;
      if (hopIdx === 0) {
        sx = activeTableSlot.x - tw * 0.5 - 24;
        sy = activeTableSlot.y + 2;
        bodyYaw = directionToYaw('right');
      } else if (hopIdx === 1) {
        sx = activeTableSlot.x;
        sy = activeTableSlot.y - th * 0.5 - 18;
        bodyYaw = 0;
      } else if (hopIdx === 2) {
        sx = activeTableSlot.x + tw * 0.5 + 24;
        sy = activeTableSlot.y + 2;
        bodyYaw = directionToYaw('left');
      } else {
        sx = activeTableSlot.x;
        sy = activeTableSlot.y + th * 0.5 + 32;
        bodyYaw = Math.PI;
      }
    }

    const [tx, , tz] = canonToWorld3D(sx, sy, 0);
    stylistRig.root.position.set(tx, tableElev, tz);
    stylistRig.shadowMesh.scale.set(1, 1, 1);
    stylistRig.bodyGrp.rotation.set(0, bodyYaw, 0);

    const stHeadPitch = bodyYaw === Math.PI ? -0.06 : PEOPLE3D_HEAD_TILT_X;
    if (isSettingUp) {
      stylistRig.bodyGrp.position.set(0, 0, 0);
      stylistRig.leftLeg.rotation.x = 0;
      stylistRig.rightLeg.rotation.x = 0;
      stylistRig.leftArm.rotation.set(-1.1 + Math.sin(elapsedSec * 10) * 0.22, 0, 0.18);
      stylistRig.rightArm.rotation.set(-0.9, 0, -0.08);
      stylistRig.headGrp.rotation.set(stHeadPitch, 0, Math.sin(elapsedSec * 5) * 0.02);
      applyCharacterFaceMode(stylistRig.face, 'neutral');
    } else {
      stylistRig.bodyGrp.position.set(0, Math.abs(Math.sin(elapsedSec * 7.0)) * 3.2, 0);
      stylistRig.leftLeg.rotation.x = 0;
      stylistRig.rightLeg.rotation.x = 0;
      stylistRig.leftArm.rotation.set(-2.1, 0, 0.22);
      stylistRig.rightArm.rotation.set(-1.2, 0, -0.14);
      stylistRig.headGrp.rotation.set(stHeadPitch, 0, Math.sin(elapsedSec * 7.0) * 0.04);
      applyCharacterFaceMode(stylistRig.face, 'happy');
    }
    return;
  }

  // 3. Idle at Stylist Corner Station — feet firmly planted at y = 0 (zero vertical bob!)
  stylistRig.root.visible = stylistAvailable || showAllStations;
  if (!stylistRig.root.visible) return;

  const styElev = topology ? getFloorElevationAt(stylistX, stylistY, topology, false) : 0;
  const [stWx, , stWz] = canonToWorld3D(stylistX, stylistY, 0);
  stylistRig.root.position.set(stWx, styElev, stWz);
  stylistRig.bodyGrp.position.set(0, 0, 0);
  stylistRig.bodyGrp.rotation.set(0, Math.sin(elapsedSec * 0.9) * 0.05, Math.sin(elapsedSec * 1.1) * 0.024);
  stylistRig.headGrp.rotation.set(
    PEOPLE3D_HEAD_TILT_X + Math.sin(elapsedSec * 1.6) * 0.025,
    Math.sin(elapsedSec * 0.85) * 0.14,
    Math.sin(elapsedSec * 1.4) * 0.03
  );
  stylistRig.leftLeg.rotation.x = 0;
  stylistRig.rightLeg.rotation.x = 0;
  stylistRig.leftArm.rotation.set(-0.2, 0, 2.35 + Math.sin(elapsedSec * 4.5) * 0.24);
  stylistRig.rightArm.rotation.set(-0.8, 0, -0.06);
  stylistRig.shadowMesh.scale.set(1, 1, 1);
  applyCharacterFaceMode(stylistRig.face, isCharacterBlinking(elapsedSec, 41) ? 'blink' : 'neutral');
}

export interface SyncDraggedParty3DParams {
  activeDrag?: DragState | null;
  slots: TableSlot[];
  topology?: FloorTopologyContext;
  pool: People3DGeometryPool;
  group: THREE.Group;
  customerPool: Map<string, PersonRig>;
  activeIds: Set<string>;
  activeCustomerIds: Set<string>;
  removeRig: (id: string) => void;
  acquireCustomerRig?: (
    id: string,
    spec: {
      key: string;
      variant: number;
      archetype: NonNullable<DragState & { type: 'PARTY' }>['party']['customers'][number]['archetype'];
      colorId?: NonNullable<DragState & { type: 'PARTY' }>['party']['customers'][number]['colorId'];
      genderHint?: NonNullable<DragState & { type: 'PARTY' }>['party']['customers'][number]['genderHint'];
      seated: boolean;
    }
  ) => PersonRig;
  customerMotion: CustomerMotionTracker;
  dt: number;
  elapsedSec: number;
}

/**
 * Renders live dragged customer parties as smooth floating 3D character rigs with raised
 * hands and subtle dangling motion — staying airborne even when hovering over a table
 * (aligned above each target chair) so the player can clearly see chair/table colors underneath.
 */
export function syncDraggedParty3D(params: SyncDraggedParty3DParams): void {
  const {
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
  } = params;

  if (activeDrag?.type !== 'PARTY') return;
  const party = activeDrag.party;

  const acquireFloatingRig = (
    id: string,
    cust: (typeof party.customers)[number]
  ): PersonRig => {
    const key = `${cust.avatarVariant}_${cust.archetype}_${cust.colorId ?? 'none'}_${
      cust.genderHint ?? 'm'
    }_0`;
    activeIds.add(id);
    activeCustomerIds.add(cust.id);
    if (acquireCustomerRig) {
      return acquireCustomerRig(id, {
        key,
        variant: cust.avatarVariant,
        archetype: cust.archetype,
        colorId: cust.colorId,
        genderHint: cust.genderHint,
        seated: false,
      });
    }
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
      if (pool.isStylizedPbr) {
        enablePbrShadowsOnHierarchy(rig.root, {
          castShadow: !getDevicePerfProfile().staticShadowMapOnly,
        });
      }
      customerPool.set(id, rig);
      group.add(rig.root);
    }
    return rig;
  };

  const applyFloatingDragPose = (
    rig: PersonRig,
    custId: string,
    idx: number,
    targetX: number,
    targetY: number,
    targetZ: number,
    targetLiftY: number,
    targetYaw = 0,
    targetHeadYaw = 0
  ) => {
    const motion = customerMotion.updateDragging(
      custId,
      targetX,
      targetY,
      targetZ,
      targetLiftY,
      dt,
      targetYaw
    );
    const phase = (hashStringSeed(custId) + idx) * 0.67;
    const floatBob = Math.sin(elapsedSec * 5.2 + phase) * 1.4;
    const armK = motion.armRaise;
    const armWiggle = Math.sin(elapsedSec * 9.5 + phase) * 0.11 * armK;
    const legSwing = Math.sin(elapsedSec * 7.8 + phase) * 0.16 * armK;

    rig.root.position.set(motion.x, motion.y, motion.z);
    rig.bodyGrp.position.set(0, motion.liftY + floatBob, 0);
    rig.bodyGrp.rotation.set(motion.swayX, motion.yaw, motion.swayZ);
    rig.headGrp.rotation.set(
      PEOPLE3D_HEAD_TILT_X - 0.05 * armK,
      targetHeadYaw + Math.sin(elapsedSec * 3.4 + phase) * 0.08,
      motion.swayZ * 0.55
    );
    rig.leftLeg.rotation.x = legSwing;
    rig.rightLeg.rotation.x = -legSwing;
    // Raise both hands cleanly overhead while being dragged!
    rig.leftArm.rotation.set(-2.55 * armK + armWiggle, 0, 0.18 + 0.16 * armK);
    rig.rightArm.rotation.set(-2.55 * armK - armWiggle, 0, -0.18 - 0.16 * armK);
    rig.menuBookGrp.visible = false;
    rig.forkProp.visible = false;
    if (rig.shadowMesh) {
      rig.shadowMesh.scale.set(motion.shadowScale, motion.shadowScale, 1);
    }
    applyCharacterFaceMode(rig.face, 'dragged');
  };

  // Hovering over a valid empty table -> keep customers FLOATING cleanly above their target
  // chairs and rotate each guest smoothly to face their target seat orientation!
  if (activeDrag.hoveredTableIdx !== null && activeDrag.previewSlots) {
    const hoveredSlot =
      slots.find((s) => s.slotIndex === activeDrag.hoveredTableIdx) ??
      slots[activeDrag.hoveredTableIdx];
    const canHoverAlign =
      hoveredSlot &&
      !isCounterBarCompanion(hoveredSlot) &&
      hoveredSlot.state === 'EMPTY' &&
      !(hoveredSlot.decorSetupTimerSec && hoveredSlot.decorSetupTimerSec > 0);

    if (canHoverAlign && hoveredSlot) {
      const isCounterBar = isCounterBarSlot(hoveredSlot);
      const tableElev = resolveTableSurfaceElevationY(hoveredSlot, topology);
      const previewSeats = isCounterBar
        ? getCounterBarPartySeatOffsets(party.size)
        : getSeatOffsetsForTableSlot(hoveredSlot);

      activeDrag.previewSlots.forEach((cust, sIdx) => {
        const seat = previewSeats[sIdx];
        if (!cust || !seat) return;
        const rig = acquireFloatingRig(`drag_float_${cust.id}`, cust);
        const [wx, , wz] = canonToWorld3D(
          hoveredSlot.x + seat.x + (isCounterBar ? 0 : seat.side === 'left' ? 1.5 : -1.5),
          hoveredSlot.y + seat.y,
          0
        );
        const hoverPose = computeCameraFriendlySeatPose(isCounterBar, seat.facing, sIdx);
        applyFloatingDragPose(
          rig,
          cust.id,
          sIdx,
          wx,
          tableElev,
          wz,
          30,
          hoverPose.bodyYaw,
          hoverPose.headYaw
        );
      });
      return;
    }
  }

  // Dragging over open floor -> smooth lifted floating cluster facing forward with hands raised
  const dragElev = getDragStateElevationY(activeDrag);
  const offsets = getWaitingClusterOffsets(party.customers.length);
  party.customers.forEach((cust, cIdx) => {
    const off = offsets[cIdx] ?? { dx: 0, dy: 0 };
    const rig = acquireFloatingRig(`drag_float_${cust.id}`, cust);
    const [wx, , wz] = canonToWorld3D(
      activeDrag.svgX + off.dx * 1.12,
      activeDrag.svgY + off.dy * 1.06,
      0
    );
    applyFloatingDragPose(rig, cust.id, cIdx, wx, dragElev, wz, 20, 0, 0);
  });
}
