import * as THREE from 'three';
import { ServerDirection } from '../../../types/game';
import {
  ChibiFaceHandles,
  PEOPLE3D_HEAD_TILT_X,
} from './people3dGeometryPool';
import type { PersonRig } from './people3dCustomerBuilder';
import type { ServerWorker3DRig } from './people3dWorkersBuilder';
import type { ChefWorker3DRig } from './people3dChefStylistBuilder';
import type { CharacterFaceMode } from './people3dFaceBuilder';

export function applyCharacterFaceMode(
  face: ChibiFaceHandles,
  mode: CharacterFaceMode
): void {
  face.neutralGrp.visible = mode === 'neutral';
  face.happyGrp.visible = mode === 'happy';
  face.angryGrp.visible = mode === 'angry';
  face.draggedGrp.visible = mode === 'dragged';
  face.blinkGrp.visible = mode === 'blink';
  face.eatingGrp.visible = mode === 'eating';
}

/** Deterministic staggered natural blink cadence (~3.8s cycle with occasional double blink). */
export function isCharacterBlinking(elapsedSec: number, seed: number): boolean {
  const period = 3.5 + (Math.abs(seed * 0.73) % 1.3);
  const phase = ((elapsedSec + Math.abs(seed) * 1.17) % period) / period;
  if (phase > 0.44 && phase < 0.475) return true;
  if (seed % 2 === 0 && phase > 0.495 && phase < 0.525) return true;
  return false;
}

export function hashStringSeed(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h % 997);
}

interface SeatTransitionState {
  curX: number;
  curY: number;
  curZ: number;
  curYaw: number;
  fromX: number;
  fromY: number;
  fromZ: number;
  fromYaw: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetYaw: number;
  progress: number; // 0..1 (1 = settled)
}

function shortestAngleDelta(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Smoothly animates seated & drag-preview characters with a lively hop-and-swivel
 * whenever they rotate between chairs around a table instead of teleporting.
 */
export class SeatMotionTracker {
  private readonly states = new Map<string, SeatTransitionState>();
  private readonly durationSec = 0.22;

  public update(
    id: string,
    targetX: number,
    targetY: number,
    targetZ: number,
    targetYaw: number,
    dt: number
  ): { x: number; y: number; z: number; yaw: number; hopFactor: number } {
    const existing = this.states.get(id);
    if (!existing) {
      this.states.set(id, {
        curX: targetX,
        curY: targetY,
        curZ: targetZ,
        curYaw: targetYaw,
        fromX: targetX,
        fromY: targetY,
        fromZ: targetZ,
        fromYaw: targetYaw,
        targetX,
        targetY,
        targetZ,
        targetYaw,
        progress: 1,
      });
      return { x: targetX, y: targetY, z: targetZ, yaw: targetYaw, hopFactor: 0 };
    }

    const movedDist = Math.hypot(targetX - existing.targetX, targetZ - existing.targetZ);
    const yawDiff = Math.abs(shortestAngleDelta(existing.targetYaw, targetYaw));
    if (movedDist > 2.5 || yawDiff > 0.15) {
      // If table itself teleported very far (e.g. switched preview table), snap cleanly
      if (movedDist > 260) {
        existing.curX = existing.fromX = existing.targetX = targetX;
        existing.curY = existing.fromY = existing.targetY = targetY;
        existing.curZ = existing.fromZ = existing.targetZ = targetZ;
        existing.curYaw = existing.fromYaw = existing.targetYaw = targetYaw;
        existing.progress = 1;
      } else {
        existing.fromX = existing.curX;
        existing.fromY = existing.curY;
        existing.fromZ = existing.curZ;
        existing.fromYaw = existing.curYaw;
        existing.targetX = targetX;
        existing.targetY = targetY;
        existing.targetZ = targetZ;
        existing.targetYaw = targetYaw;
        existing.progress = 0;
      }
    } else {
      existing.targetX = targetX;
      existing.targetY = targetY;
      existing.targetZ = targetZ;
      existing.targetYaw = targetYaw;
    }

    if (existing.progress < 1) {
      existing.progress = Math.min(1, existing.progress + dt / this.durationSec);
      const t = existing.progress;
      // Smooth ease-out cubic for snappy yet organic chair-hop motion
      const ease = 1 - Math.pow(1 - t, 3);
      existing.curX = existing.fromX + (existing.targetX - existing.fromX) * ease;
      existing.curY = existing.fromY + (existing.targetY - existing.fromY) * ease;
      existing.curZ = existing.fromZ + (existing.targetZ - existing.fromZ) * ease;
      existing.curYaw =
        existing.fromYaw + shortestAngleDelta(existing.fromYaw, existing.targetYaw) * ease;
      const hopFactor = Math.sin(t * Math.PI);
      return {
        x: existing.curX,
        y: existing.curY + hopFactor * 14,
        z: existing.curZ,
        yaw: existing.curYaw,
        hopFactor,
      };
    }

    existing.curX = targetX;
    existing.curY = targetY;
    existing.curZ = targetZ;
    existing.curYaw = targetYaw;
    return { x: targetX, y: targetY, z: targetZ, yaw: targetYaw, hopFactor: 0 };
  }

  public prune(activeIds: Set<string>): void {
    for (const id of this.states.keys()) {
      if (!activeIds.has(id)) this.states.delete(id);
    }
  }

  public clear(): void {
    this.states.clear();
  }
}

/**
 * Animates a standing/waiting customer with feet firmly planted at y = 0 (no vertical floating):
 * curious look-around head turns, natural blinking, subtle weight-shift & relaxed arm sway,
 * plus 2D-parity hover waving, angry impatience, and celebratory cheers.
 */
export function animateWaitingCustomer3D(params: {
  rig: PersonRig;
  seed: number;
  elapsedSec: number;
  isHappy: boolean;
  isAngry: boolean;
  isHovered: boolean;
}): void {
  const { rig, seed, elapsedSec, isHappy, isAngry, isHovered } = params;
  const phase = seed * 0.61;
  rig.leftLeg.rotation.x = 0;
  rig.rightLeg.rotation.x = 0;
  rig.menuBookGrp.visible = false;
  rig.forkProp.visible = false;

  if (isHappy) {
    applyCharacterFaceMode(rig.face, 'happy');
    const jump = Math.abs(Math.sin(elapsedSec * 7.2 + phase));
    rig.bodyGrp.position.set(0, jump * 4.5, 0);
    rig.bodyGrp.rotation.set(0, 0, Math.sin(elapsedSec * 7.2 + phase) * 0.04);
    rig.headGrp.rotation.set(
      PEOPLE3D_HEAD_TILT_X - 0.05,
      Math.sin(elapsedSec * 3.6 + phase) * 0.08,
      Math.sin(elapsedSec * 7.2 + phase) * 0.06
    );
    rig.leftArm.rotation.set(-2.25 + Math.sin(elapsedSec * 14 + phase) * 0.18, 0, 0.24);
    rig.rightArm.rotation.set(-2.25 - Math.sin(elapsedSec * 14 + phase) * 0.18, 0, -0.24);
    return;
  }

  if (isAngry) {
    applyCharacterFaceMode(rig.face, 'angry');
    const shake = Math.sin(elapsedSec * 18 + phase);
    rig.bodyGrp.position.set(shake * 0.55, 0, 0);
    rig.bodyGrp.rotation.set(0.04, shake * 0.04, shake * 0.025);
    rig.headGrp.rotation.set(PEOPLE3D_HEAD_TILT_X + 0.04, Math.sin(elapsedSec * 9 + phase) * 0.1, 0);
    rig.leftArm.rotation.set(-0.55, 0, 0.28);
    rig.rightArm.rotation.set(-0.55, 0, -0.28);
    // Impatient foot tap on right leg
    rig.rightLeg.rotation.x = Math.max(0, Math.sin(elapsedSec * 11 + phase)) * 0.14;
    return;
  }

  if (isHovered) {
    // 2D parity: friendly waving hand when player hovers over waiting party
    applyCharacterFaceMode(rig.face, isCharacterBlinking(elapsedSec, seed) ? 'blink' : 'happy');
    rig.bodyGrp.position.set(0, 0, 0);
    rig.bodyGrp.rotation.set(0, Math.sin(elapsedSec * 2.2 + phase) * 0.05, -0.03);
    rig.headGrp.rotation.set(
      PEOPLE3D_HEAD_TILT_X - 0.04,
      Math.sin(elapsedSec * 2.2 + phase) * 0.08,
      0.06
    );
    rig.leftArm.rotation.set(0.06, 0, 0.18);
    rig.rightArm.rotation.set(-2.35, 0, -0.28 + Math.sin(elapsedSec * 11.5) * 0.3);
    return;
  }

  // Grounded living idle (feet locked at y = 0, zero vertical floating!)
  applyCharacterFaceMode(rig.face, isCharacterBlinking(elapsedSec, seed) ? 'blink' : 'neutral');
  const sway = Math.sin(elapsedSec * 1.15 + phase);
  const look = Math.sin(elapsedSec * 0.8 + phase) * 0.15 + Math.sin(elapsedSec * 0.37 + phase * 1.7) * 0.08;
  const breath = Math.sin(elapsedSec * 2.1 + phase);
  rig.bodyGrp.position.set(0, 0, 0);
  rig.bodyGrp.rotation.set(0, sway * 0.045, sway * 0.026);
  rig.headGrp.rotation.set(
    PEOPLE3D_HEAD_TILT_X + breath * 0.025,
    look,
    Math.sin(elapsedSec * 0.95 + phase) * 0.038
  );
  rig.leftArm.rotation.set(sway * 0.08, 0, 0.18 + breath * 0.025);
  rig.rightArm.rotation.set(-sway * 0.08, 0, -0.18 - breath * 0.025);
}

/**
 * Animates a seated diner with full 2D parity:
 * - Natural seated idle (blinking, conversational glances, relaxed tabletop hands)
 * - Reading Menu (scanning eyes/head across pages + gentle menu tilt)
 * - 2-phase Eating (fork scoops bite -> lifts to mouth -> happy chewing nods & animated mouth)
 * - Happy cheer & Angry impatience
 */
export function animateSeatedCustomer3D(params: {
  rig: PersonRig;
  seed: number;
  elapsedSec: number;
  bodyYaw: number;
  headYaw: number;
  hopFactor: number;
  isHappy: boolean;
  isAngry: boolean;
  isReading: boolean;
  isEating: boolean;
}): void {
  const {
    rig,
    seed,
    elapsedSec,
    bodyYaw,
    headYaw,
    hopFactor,
    isHappy,
    isAngry,
    isReading,
    isEating,
  } = params;
  const phase = seed * 0.73;
  const seatHeadPitch = bodyYaw === Math.PI ? -0.06 : PEOPLE3D_HEAD_TILT_X;

  rig.bodyGrp.position.set(0, 0, 0);
  rig.bodyGrp.rotation.set(0, bodyYaw, hopFactor * 0.08);
  rig.menuBookGrp.visible = isReading;
  rig.forkProp.visible = isEating;
  rig.leftLeg.rotation.x = hopFactor * 0.22;
  rig.rightLeg.rotation.x = -hopFactor * 0.22;

  if (isHappy) {
    applyCharacterFaceMode(rig.face, 'happy');
    const jump = Math.abs(Math.sin(elapsedSec * 7.2 + phase));
    rig.bodyGrp.position.y = jump * 3.2;
    rig.leftArm.rotation.set(-2.15 + Math.sin(elapsedSec * 14 + phase) * 0.16, 0, 0.22);
    rig.rightArm.rotation.set(-2.15 - Math.sin(elapsedSec * 14 + phase) * 0.16, 0, -0.22);
    rig.headGrp.rotation.set(
      seatHeadPitch - 0.04,
      headYaw,
      Math.sin(elapsedSec * 7.2 + phase) * 0.06
    );
    return;
  }

  if (isAngry) {
    applyCharacterFaceMode(rig.face, 'angry');
    const shake = Math.sin(elapsedSec * 20 + phase);
    rig.bodyGrp.position.x = shake * 0.55;
    rig.leftArm.rotation.set(-0.78, 0, 0.22);
    rig.rightArm.rotation.set(-0.78, 0, -0.22);
    rig.headGrp.rotation.set(seatHeadPitch + 0.04, headYaw + shake * 0.06, 0);
    return;
  }

  if (isReading) {
    applyCharacterFaceMode(rig.face, isCharacterBlinking(elapsedSec, seed) ? 'blink' : 'neutral');
    const scan = Math.sin(elapsedSec * 1.7 + phase);
    const tilt = Math.sin(elapsedSec * 2.1 + phase);
    rig.leftArm.rotation.set(-1.14 + tilt * 0.04, 0, 0.16);
    rig.rightArm.rotation.set(-1.14 - tilt * 0.04, 0, -0.16);
    rig.menuBookGrp.rotation.set(tilt * 0.05, 0, scan * 0.06);
    rig.headGrp.rotation.set(seatHeadPitch + 0.12 + tilt * 0.035, headYaw + scan * 0.13, scan * 0.03);
    return;
  }

  if (isEating) {
    // 2-phase natural eating loop (1.85s cycle): scoop & lift fork -> lower & chew happily
    const cycle = ((elapsedSec + phase) % 1.85) / 1.85;
    let armLift = 0; // 0 = at plate, 1 = at mouth
    let chewing = false;
    if (cycle < 0.22) {
      // Dip slightly to scoop food
      armLift = -0.15 * Math.sin((cycle / 0.22) * Math.PI);
    } else if (cycle < 0.48) {
      // Smoothly lift fork to mouth
      const u = (cycle - 0.22) / 0.26;
      armLift = 0.5 - 0.5 * Math.cos(u * Math.PI);
    } else if (cycle < 0.62) {
      // Hold at mouth for bite
      armLift = 1;
    } else if (cycle < 0.82) {
      // Lower fork back toward plate while starting to chew
      const u = (cycle - 0.62) / 0.2;
      armLift = 0.5 + 0.5 * Math.cos(u * Math.PI);
      chewing = true;
    } else {
      armLift = 0;
      chewing = true;
    }

    const chewWave = chewing ? Math.sin(elapsedSec * 11.5 + phase) : 0;
    const mouthOpen =
      (cycle >= 0.44 && cycle <= 0.62) || (chewing && chewWave > 0.15);
    applyCharacterFaceMode(
      rig.face,
      mouthOpen ? 'eating' : isCharacterBlinking(elapsedSec, seed) ? 'blink' : 'neutral'
    );

    rig.leftArm.rotation.set(-1.08 + Math.sin(elapsedSec * 2.2 + phase) * 0.04, 0, 0.16);
    rig.rightArm.rotation.set(-1.06 - armLift * 0.82, 0, -0.16 + armLift * 0.36);
    rig.headGrp.rotation.set(
      seatHeadPitch + armLift * 0.08 + chewWave * 0.045,
      headYaw + Math.sin(elapsedSec * 1.4 + phase) * 0.06,
      chewing ? Math.sin(elapsedSec * 5.75 + phase) * 0.045 : 0
    );
    return;
  }

  // Grounded seated idle (conversational glance, blinking, relaxed hands)
  applyCharacterFaceMode(rig.face, isCharacterBlinking(elapsedSec, seed) ? 'blink' : 'neutral');
  const talk = Math.sin(elapsedSec * 1.05 + phase);
  const nod = Math.sin(elapsedSec * 1.9 + phase * 1.3);
  rig.leftArm.rotation.set(-1.12 + talk * 0.045, 0, 0.16);
  rig.rightArm.rotation.set(-1.12 - talk * 0.045, 0, -0.16);
  rig.headGrp.rotation.set(
    seatHeadPitch + nod * 0.028,
    headYaw + talk * 0.16,
    Math.sin(elapsedSec * 0.85 + phase) * 0.032
  );
}

export function animateServerWorker3D(params: {
  rig: ServerWorker3DRig;
  direction: ServerDirection;
  svMoving: boolean;
  carryingAnything: boolean;
  isCleaning: boolean;
  isTakingPhoto: boolean;
  elapsedSec: number;
}): void {
  const { rig, direction, svMoving, carryingAnything, isCleaning, isTakingPhoto, elapsedSec } = params;
  const stride = svMoving ? Math.sin(elapsedSec * 13.5) : 0;
  rig.leftLeg.rotation.x = stride * 0.5;
  rig.rightLeg.rotation.x = -stride * 0.5;
  rig.bodyGrp.position.y = svMoving ? Math.abs(stride) * 1.8 : 0;

  applyCharacterFaceMode(
    rig.face,
    isTakingPhoto
      ? 'happy'
      : isCharacterBlinking(elapsedSec, 11)
      ? 'blink'
      : 'neutral'
  );

  const svHeadPitch = direction === 'up' ? -0.06 : PEOPLE3D_HEAD_TILT_X;
  const baseHeadYaw = direction === 'left' ? 0.14 : direction === 'right' ? -0.14 : 0;
  const idleLook = !svMoving && !isCleaning && !isTakingPhoto ? Math.sin(elapsedSec * 0.9) * 0.16 : 0;
  rig.headGrp.rotation.set(
    svHeadPitch + (!svMoving ? Math.sin(elapsedSec * 1.8) * 0.025 : 0),
    baseHeadYaw + idleLook,
    svMoving ? stride * 0.03 : Math.sin(elapsedSec * 1.1) * 0.03
  );

  if (isTakingPhoto) {
    rig.bodyGrp.rotation.z = 0;
    rig.leftArm.rotation.set(-1.32, 0, -0.3);
    rig.rightArm.rotation.set(-1.32, 0, 0.3);
  } else if (isCleaning) {
    // 2D parity: energetic scrub lean + circular wiping arm
    rig.bodyGrp.rotation.z = Math.sin(elapsedSec * 14) * 0.07;
    rig.leftArm.rotation.set(-1.05 + Math.sin(elapsedSec * 14) * 0.36, 0, 0.16 + Math.cos(elapsedSec * 14) * 0.24);
    rig.rightArm.rotation.set(-0.34, 0, -0.18);
  } else if (carryingAnything) {
    rig.bodyGrp.rotation.z = svMoving ? stride * 0.02 : Math.sin(elapsedSec * 1.1) * 0.02;
    rig.leftArm.rotation.set(svMoving ? -stride * 0.32 : Math.sin(elapsedSec * 1.2) * 0.06, 0, 0.18);
    rig.rightArm.rotation.set(-1.04, 0, -0.06);
  } else {
    rig.bodyGrp.rotation.z = svMoving ? stride * 0.025 : Math.sin(elapsedSec * 1.1) * 0.025;
    rig.leftArm.rotation.set(svMoving ? -stride * 0.42 : Math.sin(elapsedSec * 1.2) * 0.07, 0, 0.18);
    rig.rightArm.rotation.set(svMoving ? stride * 0.42 : -Math.sin(elapsedSec * 1.2) * 0.07, 0, -0.18);
  }
}

export function animateChefWorker3D(params: {
  rig: ChefWorker3DRig;
  chWalking: boolean;
  chCooking: boolean;
  carryingOrder: boolean;
  direction: ServerDirection;
  elapsedSec: number;
}): void {
  const { rig, chWalking, chCooking, carryingOrder, direction, elapsedSec } = params;
  const chStride = chWalking ? Math.sin(elapsedSec * 13) : 0;
  rig.leftLeg.rotation.x = chStride * 0.46;
  rig.rightLeg.rotation.x = -chStride * 0.46;
  rig.bodyGrp.position.y = chWalking ? Math.abs(chStride) * 1.6 : 0;
  rig.bodyGrp.rotation.z = chCooking ? Math.sin(elapsedSec * 8.5) * 0.045 : Math.sin(elapsedSec * 1.1 + 2) * 0.02;

  applyCharacterFaceMode(rig.face, isCharacterBlinking(elapsedSec, 29) ? 'blink' : 'neutral');

  const chHeadPitch = chWalking && direction === 'up' ? -0.06 : PEOPLE3D_HEAD_TILT_X;
  const chHeadYaw = chWalking ? 0 : chCooking ? 0.08 + Math.sin(elapsedSec * 4.2) * 0.08 : 0.12 + Math.sin(elapsedSec * 0.85) * 0.14;
  rig.headGrp.rotation.set(
    chHeadPitch + (chCooking ? 0.06 : Math.sin(elapsedSec * 1.7) * 0.025),
    chHeadYaw,
    chCooking ? Math.sin(elapsedSec * 8.5) * 0.04 : 0
  );

  if (carryingOrder) {
    rig.leftArm.rotation.set(-0.96, 0, 0.14);
    rig.rightArm.rotation.set(-0.96, 0, -0.14);
  } else if (chCooking) {
    rig.leftArm.rotation.set(-0.85 + Math.sin(elapsedSec * 7.5) * 0.08, 0, 0.2);
    rig.rightArm.rotation.set(-1.35 + Math.sin(elapsedSec * 9.5) * 0.22, 0, -0.06);
  } else {
    rig.leftArm.rotation.set(chWalking ? -chStride * 0.38 : Math.sin(elapsedSec * 1.2 + 1) * 0.06, 0, 0.18);
    rig.rightArm.rotation.set(chWalking ? chStride * 0.38 : -Math.sin(elapsedSec * 1.2 + 1) * 0.06, 0, -0.18);
  }
}
