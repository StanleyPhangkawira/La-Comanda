export type CustomerMotionPhase = 'WAITING' | 'DRAGGING' | 'SEATED';

export type MotionTransitionKind =
  | 'NONE'
  | 'RETURN_SLIDE'
  | 'QUEUE_SLIDE'
  | 'DROP_TO_SEAT'
  | 'SEAT_HOP';

export interface CustomerTrackState {
  phase: CustomerMotionPhase;
  curX: number;
  curY: number;
  curZ: number;
  curLiftY: number;
  curYaw: number;
  curArmRaise: number; // 0 = normal arms, 1 = hands raised while dragged
  velX: number;
  velZ: number;
  transKind: MotionTransitionKind;
  fromX: number;
  fromY: number;
  fromZ: number;
  fromLiftY: number;
  fromYaw: number;
  fromArmRaise: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetYaw: number;
  progress: number; // 0..1 (1 = settled)
  duration: number;
}

export interface WaitingMotionOutput {
  x: number;
  y: number;
  z: number;
  liftY: number;
  armRaise: number;
  /** 0..1 peak mid-slide blend (used for subtle slide lean & step motion). */
  slideFactor: number;
  /** Slight horizontal banking angle in the direction of slide velocity. */
  leanZ: number;
  shadowScale: number;
}

export interface DragMotionOutput {
  x: number;
  y: number;
  z: number;
  liftY: number;
  yaw: number;
  armRaise: number;
  /** Subtle dynamic tilt driven by pointer drag velocity. */
  swayZ: number;
  swayX: number;
  shadowScale: number;
}

export interface SeatedMotionOutput {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** 0..1 chair-rotation hop arc (non-zero when rotating chairs). */
  hopFactor: number;
  /** 0..1 remaining airborne drop progress (1 at release -> 0 on seat touchdown). */
  dropFactor: number;
  /** Smoothly decaying raised-hand blend from drag release into seated arms. */
  armRaise: number;
}

export function shortestAngleDelta(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function createInitialTrackState(
  phase: CustomerMotionPhase,
  x: number,
  y: number,
  z: number,
  yaw: number,
  liftY = 0,
  armRaise = 0
): CustomerTrackState {
  return {
    phase,
    curX: x,
    curY: y,
    curZ: z,
    curLiftY: liftY,
    curYaw: yaw,
    curArmRaise: armRaise,
    velX: 0,
    velZ: 0,
    transKind: 'NONE',
    fromX: x,
    fromY: y,
    fromZ: z,
    fromLiftY: liftY,
    fromYaw: yaw,
    fromArmRaise: armRaise,
    targetX: x,
    targetY: y,
    targetZ: z,
    targetYaw: yaw,
    progress: 1,
    duration: 0.25,
  };
}

export function stepWaitingMotion(
  st: CustomerTrackState,
  targetX: number,
  targetY: number,
  targetZ: number,
  dt: number
): WaitingMotionOutput {
  const prevX = st.curX;
  const prevZ = st.curZ;

  if (st.phase === 'DRAGGING') {
    const dist = Math.hypot(targetX - st.curX, targetZ - st.curZ);
    st.phase = 'WAITING';
    st.transKind = 'RETURN_SLIDE';
    st.fromX = st.curX;
    st.fromY = st.curY;
    st.fromZ = st.curZ;
    st.fromLiftY = st.curLiftY;
    st.fromYaw = st.curYaw;
    st.fromArmRaise = st.curArmRaise;
    st.targetX = targetX;
    st.targetY = targetY;
    st.targetZ = targetZ;
    st.targetYaw = 0;
    st.progress = 0;
    st.duration = clamp(0.24 + dist / 1450, 0.26, 0.44);
  } else if (st.phase !== 'WAITING') {
    st.phase = 'WAITING';
    st.transKind = 'QUEUE_SLIDE';
    st.fromX = st.curX;
    st.fromY = st.curY;
    st.fromZ = st.curZ;
    st.fromLiftY = st.curLiftY;
    st.fromYaw = st.curYaw;
    st.fromArmRaise = st.curArmRaise;
    st.targetX = targetX;
    st.targetY = targetY;
    st.targetZ = targetZ;
    st.targetYaw = 0;
    st.progress = 0;
    st.duration = 0.28;
  } else {
    const targetMoved = Math.hypot(targetX - st.targetX, targetZ - st.targetZ);
    if (targetMoved > 3.5) {
      if (st.transKind === 'RETURN_SLIDE' && st.progress < 1) {
        st.targetX = targetX;
        st.targetY = targetY;
        st.targetZ = targetZ;
      } else {
        st.transKind = 'QUEUE_SLIDE';
        st.fromX = st.curX;
        st.fromY = st.curY;
        st.fromZ = st.curZ;
        st.fromLiftY = st.curLiftY;
        st.fromYaw = st.curYaw;
        st.fromArmRaise = st.curArmRaise;
        st.targetX = targetX;
        st.targetY = targetY;
        st.targetZ = targetZ;
        st.targetYaw = 0;
        st.progress = 0;
        st.duration = 0.28;
      }
    } else {
      st.targetX = targetX;
      st.targetY = targetY;
      st.targetZ = targetZ;
    }
  }

  let slideFactor = 0;
  if (st.progress < 1 && st.transKind !== 'NONE') {
    st.progress = Math.min(1, st.progress + dt / st.duration);
    const t = st.progress;
    const easeOut = 1 - Math.pow(1 - t, 3);
    st.curX = lerp(st.fromX, st.targetX, easeOut);
    st.curY = lerp(st.fromY, st.targetY, easeOut);
    st.curZ = lerp(st.fromZ, st.targetZ, easeOut);
    st.curYaw = st.fromYaw + shortestAngleDelta(st.fromYaw, 0) * easeOut;

    const arc = Math.sin(t * Math.PI);
    if (st.transKind === 'RETURN_SLIDE') {
      const descend = 1 - Math.pow(t, 1.65);
      st.curLiftY = Math.max(0, st.fromLiftY * descend + arc * 6.5);
      st.curArmRaise = st.fromArmRaise * Math.pow(1 - t, 1.9);
    } else {
      st.curLiftY = arc * 4.2;
      st.curArmRaise = st.fromArmRaise * (1 - easeOut);
    }
    slideFactor = arc;

    if (st.progress >= 1) {
      st.transKind = 'NONE';
      st.curX = st.targetX;
      st.curY = st.targetY;
      st.curZ = st.targetZ;
      st.curLiftY = 0;
      st.curYaw = 0;
      st.curArmRaise = 0;
    }
  } else {
    st.curX = targetX;
    st.curY = targetY;
    st.curZ = targetZ;
    st.curLiftY = 0;
    st.curYaw = 0;
    st.curArmRaise = 0;
  }

  const safeDt = Math.max(0.004, dt);
  const velAlpha = 1 - Math.exp(-14 * dt);
  st.velX = lerp(st.velX, (st.curX - prevX) / safeDt, velAlpha);
  st.velZ = lerp(st.velZ, (st.curZ - prevZ) / safeDt, velAlpha);

  return {
    x: st.curX,
    y: st.curY,
    z: st.curZ,
    liftY: st.curLiftY,
    armRaise: st.curArmRaise,
    slideFactor,
    leanZ: slideFactor > 0.01 ? clamp(-st.velX * 0.00024, -0.18, 0.18) : 0,
    shadowScale: clamp(1 - st.curLiftY / 72, 0.68, 1),
  };
}

export function stepDraggingMotion(
  st: CustomerTrackState,
  targetX: number,
  targetY: number,
  targetZ: number,
  targetLiftY: number,
  targetYaw: number,
  dt: number
): DragMotionOutput {
  const prevX = st.curX;
  const prevZ = st.curZ;

  st.phase = 'DRAGGING';
  st.transKind = 'NONE';
  st.progress = 1;
  st.targetX = targetX;
  st.targetY = targetY;
  st.targetZ = targetZ;
  st.targetYaw = targetYaw;

  const posAlpha = 1 - Math.exp(-22 * dt);
  const yawAlpha = 1 - Math.exp(-16 * dt);
  const liftAlpha = 1 - Math.exp(-16 * dt);
  const armAlpha = 1 - Math.exp(-18 * dt);

  st.curX = lerp(st.curX, targetX, posAlpha);
  st.curY = lerp(st.curY, targetY, posAlpha);
  st.curZ = lerp(st.curZ, targetZ, posAlpha);
  st.curLiftY = lerp(st.curLiftY, targetLiftY, liftAlpha);
  st.curYaw = st.curYaw + shortestAngleDelta(st.curYaw, targetYaw) * yawAlpha;
  st.curArmRaise = lerp(st.curArmRaise, 1, armAlpha);

  const safeDt = Math.max(0.004, dt);
  const velAlpha = 1 - Math.exp(-14 * dt);
  st.velX = lerp(st.velX, (st.curX - prevX) / safeDt, velAlpha);
  st.velZ = lerp(st.velZ, (st.curZ - prevZ) / safeDt, velAlpha);

  return {
    x: st.curX,
    y: st.curY,
    z: st.curZ,
    liftY: st.curLiftY,
    yaw: st.curYaw,
    armRaise: st.curArmRaise,
    swayZ: clamp(st.velX * 0.00022, -0.18, 0.18),
    swayX: clamp(-st.velZ * 0.00018, -0.14, 0.14),
    shadowScale: clamp(1 - st.curLiftY / 72, 0.62, 0.92),
  };
}

export function stepSeatedMotion(
  st: CustomerTrackState,
  targetX: number,
  targetY: number,
  targetZ: number,
  targetYaw: number,
  dt: number
): SeatedMotionOutput {
  if (st.phase === 'DRAGGING' || st.phase === 'WAITING') {
    const releaseVisualY =
      st.phase === 'DRAGGING'
        ? Math.max(targetY + 22, st.curY + (st.curLiftY + 27) * 1.24 - 2.2 * 1.12)
        : targetY + 26;
    st.phase = 'SEATED';
    st.transKind = 'DROP_TO_SEAT';
    st.fromX = st.curX;
    st.fromY = releaseVisualY;
    st.fromZ = st.curZ;
    st.fromLiftY = 0;
    st.fromYaw = st.curYaw;
    st.fromArmRaise = st.curArmRaise;
    st.targetX = targetX;
    st.targetY = targetY;
    st.targetZ = targetZ;
    st.targetYaw = targetYaw;
    st.progress = 0;
    st.duration = 0.28;
  } else {
    const movedDist = Math.hypot(targetX - st.targetX, targetZ - st.targetZ);
    const yawDiff = Math.abs(shortestAngleDelta(st.targetYaw, targetYaw));
    if (movedDist > 2.5 || yawDiff > 0.15) {
      if (movedDist > 260) {
        st.curX = st.fromX = st.targetX = targetX;
        st.curY = st.fromY = st.targetY = targetY;
        st.curZ = st.fromZ = st.targetZ = targetZ;
        st.curYaw = st.fromYaw = st.targetYaw = targetYaw;
        st.transKind = 'NONE';
        st.progress = 1;
      } else {
        st.transKind = 'SEAT_HOP';
        st.fromX = st.curX;
        st.fromY = st.curY;
        st.fromZ = st.curZ;
        st.fromLiftY = 0;
        st.fromYaw = st.curYaw;
        st.fromArmRaise = st.curArmRaise;
        st.targetX = targetX;
        st.targetY = targetY;
        st.targetZ = targetZ;
        st.targetYaw = targetYaw;
        st.progress = 0;
        st.duration = 0.22;
      }
    } else {
      st.targetX = targetX;
      st.targetY = targetY;
      st.targetZ = targetZ;
      st.targetYaw = targetYaw;
    }
  }

  if (st.progress < 1 && st.transKind !== 'NONE') {
    st.progress = Math.min(1, st.progress + dt / st.duration);
    const t = st.progress;

    if (st.transKind === 'DROP_TO_SEAT') {
      const horizEase = 1 - Math.pow(1 - t, 3);
      st.curX = lerp(st.fromX, st.targetX, horizEase);
      st.curZ = lerp(st.fromZ, st.targetZ, horizEase);
      st.curYaw = st.fromYaw + shortestAngleDelta(st.fromYaw, st.targetYaw) * horizEase;

      const fallPhaseEnd = 0.72;
      let outY: number;
      let dropFactor: number;
      if (t < fallPhaseEnd) {
        const u = t / fallPhaseEnd;
        outY = lerp(st.fromY, st.targetY, u * u);
        dropFactor = 1 - u;
      } else {
        const u = (t - fallPhaseEnd) / (1 - fallPhaseEnd);
        outY = st.targetY + Math.sin(u * Math.PI) * 3.6;
        dropFactor = 0;
      }
      st.curY = outY;
      st.curArmRaise = st.fromArmRaise * Math.pow(1 - t, 1.8);

      if (st.progress >= 1) {
        st.transKind = 'NONE';
        st.curX = st.targetX;
        st.curY = st.targetY;
        st.curZ = st.targetZ;
        st.curYaw = st.targetYaw;
        st.curArmRaise = 0;
      }
      return {
        x: st.curX,
        y: st.curY,
        z: st.curZ,
        yaw: st.curYaw,
        hopFactor: 0,
        dropFactor,
        armRaise: st.curArmRaise,
      };
    }

    const ease = 1 - Math.pow(1 - t, 3);
    st.curX = lerp(st.fromX, st.targetX, ease);
    st.curY = lerp(st.fromY, st.targetY, ease);
    st.curZ = lerp(st.fromZ, st.targetZ, ease);
    st.curYaw = st.fromYaw + shortestAngleDelta(st.fromYaw, st.targetYaw) * ease;
    st.curArmRaise = 0;
    const hopFactor = Math.sin(t * Math.PI);
    if (st.progress >= 1) {
      st.transKind = 'NONE';
      st.curX = st.targetX;
      st.curY = st.targetY;
      st.curZ = st.targetZ;
      st.curYaw = st.targetYaw;
    }
    return {
      x: st.curX,
      y: st.curY + hopFactor * 14,
      z: st.curZ,
      yaw: st.curYaw,
      hopFactor,
      dropFactor: 0,
      armRaise: 0,
    };
  }

  st.curX = targetX;
  st.curY = targetY;
  st.curZ = targetZ;
  st.curYaw = targetYaw;
  st.curArmRaise = 0;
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
