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
import { canonToWorld3D, CHAIR_3D_SEAT_Y } from '../world1CameraMath';
import { enablePbrShadowsOnHierarchy } from '../world1StylizedPbr';
import {
  directionToYaw,
  PEOPLE3D_HEAD_TILT_X,
  People3DGeometryPool,
} from './people3dGeometryPool';
import { buildChibiCustomerRig3D, PersonRig } from './people3dCustomerBuilder';
import { StylistWorker3DRig } from './people3dChefStylistBuilder';
import {
  applyCharacterFaceMode,
  isCharacterBlinking,
  SeatMotionTracker,
} from './people3dAnimations';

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
  removeRig: (id: string) => void;
  seatMotion: SeatMotionTracker;
  dt: number;
  elapsedSec: number;
}

/**
 * Renders live dragged customer parties directly as clean, static 3D character rigs —
 * either steadily lifted over the floor with grounded contact shadows, or snapped
 * squarely into empty table chairs as calm 3D seated previews over a valid table.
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
    removeRig,
    seatMotion,
    dt,
  } = params;

  if (activeDrag?.type !== 'PARTY') return;
  const party = activeDrag.party;

  const acquireRig = (
    id: string,
    cust: (typeof party.customers)[number],
    seated: boolean
  ): PersonRig => {
    const key = `${cust.avatarVariant}_${cust.archetype}_${cust.colorId ?? 'none'}_${
      cust.genderHint ?? 'm'
    }_${seated ? 1 : 0}`;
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
        seated,
      });
      if (pool.isStylizedPbr) enablePbrShadowsOnHierarchy(rig.root);
      customerPool.set(id, rig);
      group.add(rig.root);
    }
    return rig;
  };

  // Case A: Hovering over a valid empty table -> static square 3D seated preview in chairs
  if (activeDrag.hoveredTableIdx !== null && activeDrag.previewSlots) {
    const hoveredSlot =
      slots.find((s) => s.slotIndex === activeDrag.hoveredTableIdx) ??
      slots[activeDrag.hoveredTableIdx];
    const canPreview =
      hoveredSlot &&
      !isCounterBarCompanion(hoveredSlot) &&
      hoveredSlot.state === 'EMPTY' &&
      !(hoveredSlot.decorSetupTimerSec && hoveredSlot.decorSetupTimerSec > 0);

    if (canPreview && hoveredSlot) {
      const isCounterBar = isCounterBarSlot(hoveredSlot);
      const tableElev = resolveTableSurfaceElevationY(hoveredSlot, topology);
      const previewSeats = isCounterBar
        ? getCounterBarPartySeatOffsets(party.size)
        : getSeatOffsetsForTableSlot(hoveredSlot);

      activeDrag.previewSlots.forEach((cust, sIdx) => {
        const seat = previewSeats[sIdx];
        if (!cust || !seat) return;
        const rigId = `drag_seat_${cust.id}`;
        const rig = acquireRig(rigId, cust, true);
        const [wx, , wz] = canonToWorld3D(
          hoveredSlot.x + seat.x + (isCounterBar ? 0 : seat.side === 'left' ? 1.5 : -1.5),
          hoveredSlot.y + seat.y,
          0
        );
        const pose = computeCameraFriendlySeatPose(isCounterBar, seat.facing, sIdx);
        const targetY = CHAIR_3D_SEAT_Y + tableElev + 1;
        const smooth = seatMotion.update(rigId, wx, targetY, wz, pose.bodyYaw, dt);
        rig.root.position.set(smooth.x, smooth.y, smooth.z);
        rig.bodyGrp.rotation.set(0, smooth.yaw, smooth.hopFactor * 0.09);
        rig.bodyGrp.position.set(0, 0, 0);
        rig.headGrp.rotation.set(
          pose.bodyYaw === Math.PI ? -0.06 : PEOPLE3D_HEAD_TILT_X,
          pose.headYaw,
          0
        );
        rig.leftArm.rotation.set(-1.12, 0, 0.16);
        rig.rightArm.rotation.set(-1.12, 0, -0.16);
        rig.leftLeg.rotation.x = smooth.hopFactor * 0.24;
        rig.rightLeg.rotation.x = -smooth.hopFactor * 0.24;
        rig.menuBookGrp.visible = false;
        rig.forkProp.visible = false;
        applyCharacterFaceMode(rig.face, 'neutral');
      });
      return;
    }
  }

  // Case B: Dragging over floor -> clean static lifted 3D characters (zero kicking/waving)
  const dragElev = getDragStateElevationY(activeDrag);
  const offsets = getWaitingClusterOffsets(party.customers.length);
  party.customers.forEach((cust, cIdx) => {
    const off = offsets[cIdx] ?? { dx: 0, dy: 0 };
    const rig = acquireRig(`drag_float_${cust.id}`, cust, false);
    const [wx, , wz] = canonToWorld3D(
      activeDrag.svgX + off.dx * 1.12,
      activeDrag.svgY + off.dy * 1.06,
      0
    );
    rig.root.position.set(wx, dragElev, wz);
    rig.bodyGrp.position.set(0, 14, 0);
    rig.bodyGrp.rotation.set(0, 0, 0);
    rig.headGrp.rotation.set(PEOPLE3D_HEAD_TILT_X, 0, 0);
    rig.leftLeg.rotation.x = 0;
    rig.rightLeg.rotation.x = 0;
    rig.leftArm.rotation.set(0, 0, 0.2);
    rig.rightArm.rotation.set(0, 0, -0.2);
    rig.menuBookGrp.visible = false;
    rig.forkProp.visible = false;
    if (rig.shadowMesh) rig.shadowMesh.scale.set(0.82, 0.82, 1);
    applyCharacterFaceMode(rig.face, 'dragged');
  });
}
