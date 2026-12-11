import {
  createInitialTrackState,
  CustomerMotionPhase,
  CustomerTrackState,
  DragMotionOutput,
  SeatedMotionOutput,
  stepDraggingMotion,
  stepSeatedMotion,
  stepWaitingMotion,
  WaitingMotionOutput,
} from './people3dMotionSteps';

export type {
  CustomerMotionPhase,
  DragMotionOutput,
  SeatedMotionOutput,
  WaitingMotionOutput,
};

/**
 * Unified per-customer (`cust.id`) 3D motion tracker eliminating abrupt teleports across
 * every customer interaction state:
 * - WAITING -> DRAGGING: smooth pickup glide, hands raising overhead, and smooth seat-facing yaw.
 * - DRAGGING -> WAITING: smooth eased arc slide back to the waiting carpet.
 * - WAITING -> WAITING: smooth queue advance when front parties are seated/leave.
 * - DRAGGING -> SEATED: seamless gravity drop from floating drag coordinates right into the chair.
 * - SEATED -> SEATED: lively hop-and-swivel when rotating seats around a table.
 */
export class CustomerMotionTracker {
  private readonly states = new Map<string, CustomerTrackState>();

  public updateWaiting(
    custId: string,
    targetX: number,
    targetY: number,
    targetZ: number,
    dt: number
  ): WaitingMotionOutput {
    const st = this.states.get(custId);
    if (!st) {
      this.states.set(custId, createInitialTrackState('WAITING', targetX, targetY, targetZ, 0));
      return {
        x: targetX,
        y: targetY,
        z: targetZ,
        liftY: 0,
        armRaise: 0,
        slideFactor: 0,
        leanZ: 0,
        shadowScale: 1,
      };
    }
    return stepWaitingMotion(st, targetX, targetY, targetZ, dt);
  }

  public updateDragging(
    custId: string,
    targetX: number,
    targetY: number,
    targetZ: number,
    targetLiftY: number,
    dt: number,
    targetYaw = 0
  ): DragMotionOutput {
    let st = this.states.get(custId);
    if (!st) {
      st = createInitialTrackState('DRAGGING', targetX, targetY, targetZ, targetYaw, 4, 0.15);
      this.states.set(custId, st);
    }
    return stepDraggingMotion(st, targetX, targetY, targetZ, targetLiftY, targetYaw, dt);
  }

  public updateSeated(
    custId: string,
    targetX: number,
    targetY: number,
    targetZ: number,
    targetYaw: number,
    dt: number
  ): SeatedMotionOutput {
    const st = this.states.get(custId);
    if (!st) {
      this.states.set(
        custId,
        createInitialTrackState('SEATED', targetX, targetY, targetZ, targetYaw)
      );
      return {
        x: targetX,
        y: targetY,
        z: targetZ,
        yaw: targetYaw,
        hopFactor: 0,
        dropFactor: 0,
        armRaise: 0,
      };
    }
    return stepSeatedMotion(st, targetX, targetY, targetZ, targetYaw, dt);
  }

  public prune(activeCustomerIds: Set<string>): void {
    for (const id of this.states.keys()) {
      if (!activeCustomerIds.has(id)) this.states.delete(id);
    }
  }

  public clear(): void {
    this.states.clear();
  }
}
