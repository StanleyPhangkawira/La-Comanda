export interface KeyframeSample {
  tx: number;
  ty: number;
  rotRad: number;
  sx: number;
  sy: number;
  opacity: number;
}

interface KeyframeStop {
  p: number; // 0..1 progress
  tx?: number;
  ty?: number;
  rotDeg?: number;
  sx?: number;
  sy?: number;
  opacity?: number;
}

export interface AnimTrackSpec {
  durationSec: number;
  easing: 'ease-in-out' | 'ease-out' | 'linear';
  loop: boolean;
  originFx: number; // 0..1 horizontal fill-box fraction
  originFy: number; // 0..1 vertical fill-box fraction
  transparentOnly?: boolean;
  stops: readonly KeyframeStop[];
}

const DEG2RAD = Math.PI / 180;

/**
 * Classes that animate the actor's entire body root (applied once on bodyGroup).
 */
export const BODY_ANIM_CLASSES = new Set<string>([
  'animate-server-walk-step',
  'animate-server-idle-breath',
  'animate-server-walk-bounce',
  'animate-server-clean-body',
  'animate-chef-cook-bob',
  'animate-voxel-bob',
  'animate-voxel-breathe',
  'animate-happy-jump',
  'animate-voxel-happy',
  'animate-angry-jitter',
  'animate-stylist-proud-jump',
]);

/**
 * Exact 1:1 port of character CSS @keyframes from src/index.css so 3D paper-doll
 * billboards animate identically to the original 2D SVG sprites at 60fps.
 */
export const ANIM_TRACKS: Record<string, AnimTrackSpec> = {
  // ---- BODY TRACKS ----
  'animate-server-walk-step': {
    durationSec: 0.34,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 1,
    stops: [
      { p: 0, ty: 0 },
      { p: 0.25, ty: -1.2 },
      { p: 0.5, ty: 0.4 },
      { p: 0.75, ty: -1.2 },
      { p: 1, ty: 0 },
    ],
  },
  'animate-server-idle-breath': {
    durationSec: 2.6,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 1,
    stops: [
      { p: 0, ty: 0 },
      { p: 0.5, ty: -0.9 },
      { p: 1, ty: 0 },
    ],
  },
  'animate-server-walk-bounce': {
    durationSec: 0.32,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 1,
    stops: [
      { p: 0, ty: 0 },
      { p: 0.5, ty: -2 },
      { p: 1, ty: 0 },
    ],
  },
  'animate-server-clean-body': {
    durationSec: 0.42,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 1,
    stops: [
      { p: 0, tx: 0, ty: 0, rotDeg: 0 },
      { p: 0.25, tx: -2, ty: 1.5, rotDeg: -3.5 },
      { p: 0.5, tx: 0, ty: 0, rotDeg: 0 },
      { p: 0.75, tx: 2, ty: 1.5, rotDeg: 3.5 },
      { p: 1, tx: 0, ty: 0, rotDeg: 0 },
    ],
  },
  'animate-chef-cook-bob': {
    durationSec: 0.72,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 1,
    stops: [
      { p: 0, ty: 0, rotDeg: 0 },
      { p: 0.25, ty: -2.2, rotDeg: -1.8 },
      { p: 0.75, ty: 1, rotDeg: 1.8 },
      { p: 1, ty: 0, rotDeg: 0 },
    ],
  },
  'animate-voxel-bob': {
    durationSec: 2.2,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 1,
    stops: [
      { p: 0, ty: 0 },
      { p: 0.5, ty: -2.5 },
      { p: 1, ty: 0 },
    ],
  },
  'animate-voxel-breathe': {
    durationSec: 2.4,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 1,
    stops: [
      { p: 0, ty: 0 },
      { p: 0.5, ty: -1.4 },
      { p: 1, ty: 0 },
    ],
  },
  'animate-happy-jump': {
    durationSec: 0.52,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 1,
    stops: [
      { p: 0, ty: 0, sy: 1 },
      { p: 0.18, ty: 2, sy: 0.94 },
      { p: 0.42, ty: -11, sy: 1.04 },
      { p: 0.64, ty: 0, sy: 0.95 },
      { p: 0.82, ty: -7, sy: 1.03 },
      { p: 1, ty: 0, sy: 1 },
    ],
  },
  'animate-voxel-happy': {
    durationSec: 0.52,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 1,
    stops: [
      { p: 0, ty: 0, sy: 1 },
      { p: 0.18, ty: 2, sy: 0.94 },
      { p: 0.42, ty: -11, sy: 1.04 },
      { p: 0.64, ty: 0, sy: 0.95 },
      { p: 0.82, ty: -7, sy: 1.03 },
      { p: 1, ty: 0, sy: 1 },
    ],
  },
  'animate-angry-jitter': {
    durationSec: 0.35,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 0.5,
    stops: [
      { p: 0, tx: 0, ty: 0 },
      { p: 0.25, tx: -1.2, ty: 0.5 },
      { p: 0.5, tx: 1.2, ty: -0.5 },
      { p: 0.75, tx: -0.8, ty: -0.5 },
      { p: 1, tx: 0, ty: 0 },
    ],
  },
  'animate-stylist-proud-jump': {
    durationSec: 0.82,
    easing: 'ease-out',
    loop: false,
    originFx: 0.5,
    originFy: 1,
    stops: [
      { p: 0, ty: 2, sx: 0.97, sy: 0.97 },
      { p: 0.28, ty: -13, sx: 1.05, sy: 1.05 },
      { p: 0.52, ty: -2, sx: 0.99, sy: 0.99 },
      { p: 0.74, ty: -9, sx: 1.03, sy: 1.03 },
      { p: 1, ty: 0, sx: 1, sy: 1 },
    ],
  },

  // ---- PART TRACKS (LIMBS, HEADS, EYES, MENUS, PARTICLES) ----
  'animate-stride-a': {
    durationSec: 0.34,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 0.5,
    stops: [
      { p: 0, tx: 0, ty: 0, rotDeg: 0 },
      { p: 0.25, tx: 4, ty: -2.5, rotDeg: -14 },
      { p: 0.75, tx: -4, ty: 0.5, rotDeg: 14 },
      { p: 1, tx: 0, ty: 0, rotDeg: 0 },
    ],
  },
  'animate-stride-b': {
    durationSec: 0.34,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 0.5,
    stops: [
      { p: 0, tx: 0, ty: 0, rotDeg: 0 },
      { p: 0.25, tx: -4, ty: 0.5, rotDeg: 14 },
      { p: 0.75, tx: 4, ty: -2.5, rotDeg: -14 },
      { p: 1, tx: 0, ty: 0, rotDeg: 0 },
    ],
  },
  'animate-vert-stride-a': {
    durationSec: 0.34,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 0.5,
    stops: [
      { p: 0, ty: 0, sy: 1 },
      { p: 0.25, ty: -3.5, sy: 0.92 },
      { p: 0.75, ty: 1.5, sy: 1.04 },
      { p: 1, ty: 0, sy: 1 },
    ],
  },
  'animate-vert-stride-b': {
    durationSec: 0.34,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 0.5,
    stops: [
      { p: 0, ty: 0, sy: 1 },
      { p: 0.25, ty: 1.5, sy: 1.04 },
      { p: 0.75, ty: -3.5, sy: 0.92 },
      { p: 1, ty: 0, sy: 1 },
    ],
  },
  'animate-arm-swing': {
    durationSec: 0.34,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 0,
    stops: [
      { p: 0, rotDeg: 0 },
      { p: 0.25, rotDeg: 12 },
      { p: 0.75, rotDeg: -12 },
      { p: 1, rotDeg: 0 },
    ],
  },
  'animate-arm-swing-alt': {
    durationSec: 0.34,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 0,
    stops: [
      { p: 0, rotDeg: 0 },
      { p: 0.25, rotDeg: -12 },
      { p: 0.75, rotDeg: 12 },
      { p: 1, rotDeg: 0 },
    ],
  },
  'animate-server-clean-wipe': {
    durationSec: 0.28,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 0,
    stops: [
      { p: 0, tx: 0, ty: 0, rotDeg: -18 },
      { p: 0.5, tx: 7, ty: -2, rotDeg: 20 },
      { p: 1, tx: 0, ty: 0, rotDeg: -18 },
    ],
  },
  'animate-chef-stir': {
    durationSec: 0.58,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 0,
    stops: [
      { p: 0, tx: 0, ty: 0, rotDeg: -8 },
      { p: 0.35, tx: 3, ty: -2.5, rotDeg: 16 },
      { p: 0.7, tx: -2, ty: 1, rotDeg: -18 },
      { p: 1, tx: 0, ty: 0, rotDeg: -8 },
    ],
  },
  'animate-stylist-wave': {
    durationSec: 0.88,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.78,
    originFy: 0.88,
    stops: [
      { p: 0, rotDeg: -12 },
      { p: 0.25, rotDeg: -42 },
      { p: 0.5, rotDeg: -16 },
      { p: 0.75, rotDeg: -44 },
      { p: 1, rotDeg: -12 },
    ],
  },
  'animate-voxel-blink': {
    durationSec: 4.2,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 0.5,
    stops: [
      { p: 0, sy: 1 },
      { p: 0.44, sy: 1 },
      { p: 0.46, sy: 0.12 },
      { p: 0.48, sy: 1 },
      { p: 0.92, sy: 1 },
      { p: 0.94, sy: 0.12 },
      { p: 0.96, sy: 1 },
      { p: 1, sy: 1 },
    ],
  },
  'animate-seated-head-idle': {
    durationSec: 2.9,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 1,
    stops: [
      { p: 0, ty: 0, rotDeg: 0 },
      { p: 0.35, ty: -0.7, rotDeg: 1.5 },
      { p: 0.7, ty: 0.3, rotDeg: -1.2 },
      { p: 1, ty: 0, rotDeg: 0 },
    ],
  },
  'animate-reading-head': {
    durationSec: 2.1,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 1,
    stops: [
      { p: 0, ty: 0, rotDeg: 0 },
      { p: 0.45, ty: 1.5, rotDeg: 3 },
      { p: 0.8, ty: 0.5, rotDeg: -1.5 },
      { p: 1, ty: 0, rotDeg: 0 },
    ],
  },
  'animate-reading-menu': {
    durationSec: 1.9,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 0.5,
    stops: [
      { p: 0, ty: 0, rotDeg: 0 },
      { p: 0.3, ty: 1.2, rotDeg: -3 },
      { p: 0.65, ty: -0.5, rotDeg: 2.5 },
      { p: 1, ty: 0, rotDeg: 0 },
    ],
  },
  'animate-eating-head': {
    durationSec: 0.55,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 1,
    stops: [
      { p: 0, ty: 0, sy: 1 },
      { p: 0.3, ty: 1.2, sy: 0.96 },
      { p: 0.52, ty: -1, sy: 1.02 },
      { p: 0.75, ty: 1, sy: 0.97 },
      { p: 1, ty: 0, sy: 1 },
    ],
  },
  'animate-eating-mouth': {
    durationSec: 0.55,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 0.5,
    stops: [
      { p: 0, sy: 0.45 },
      { p: 0.5, sy: 1.25 },
      { p: 1, sy: 0.45 },
    ],
  },
  'animate-eating-arm': {
    durationSec: 1.05,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0,
    originFy: 0.5,
    stops: [
      { p: 0, tx: 0, ty: 0, rotDeg: 8 },
      { p: 0.38, tx: -1.5, ty: -7, rotDeg: -30 },
      { p: 0.56, tx: -1.5, ty: -8, rotDeg: -34 },
      { p: 0.86, tx: 1, ty: 1, rotDeg: 10 },
      { p: 1, tx: 0, ty: 0, rotDeg: 8 },
    ],
  },
  'animate-happy-arm': {
    durationSec: 0.42,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0,
    originFy: 0.5,
    stops: [
      { p: 0, tx: 1, ty: -7, rotDeg: -52 },
      { p: 0.5, tx: 2, ty: -10, rotDeg: -72 },
      { p: 1, tx: 1, ty: -7, rotDeg: -52 },
    ],
  },
  'animate-happy-arm-front': {
    durationSec: 0.42,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 1,
    stops: [
      { p: 0, ty: -4, rotDeg: 12 },
      { p: 0.5, ty: -8, rotDeg: 24 },
      { p: 1, ty: -4, rotDeg: 12 },
    ],
  },
  'animate-hover-hand': {
    durationSec: 0.72,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 1,
    stops: [
      { p: 0, ty: 3, rotDeg: 12 },
      { p: 0.28, ty: 0, rotDeg: -14 },
      { p: 0.56, ty: -1, rotDeg: 10 },
      { p: 0.8, ty: 0, rotDeg: -12 },
      { p: 1, ty: 0, rotDeg: -4 },
    ],
  },
  'animate-voxel-wave': {
    durationSec: 0.9,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 0.5,
    stops: [
      { p: 0, rotDeg: 0 },
      { p: 0.5, rotDeg: -18 },
      { p: 1, rotDeg: 0 },
    ],
  },
  'animate-voxel-eat': {
    durationSec: 0.72,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 0.5,
    stops: [
      { p: 0, ty: 0 },
      { p: 0.5, ty: -3.2 },
      { p: 1, ty: 0 },
    ],
  },
  'animate-angry-particle': {
    durationSec: 1.25,
    easing: 'ease-out',
    loop: true,
    originFx: 0.5,
    originFy: 0.5,
    transparentOnly: true,
    stops: [
      { p: 0, opacity: 0.95, ty: 0, sx: 0.85, sy: 0.85, rotDeg: -6 },
      { p: 0.5, opacity: 1, ty: -7, sx: 1.1, sy: 1.1, rotDeg: 6 },
      { p: 1, opacity: 0, ty: -15, sx: 0.75, sy: 0.75, rotDeg: -4 },
    ],
  },
  'animate-annoyed-tick': {
    durationSec: 0.42,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 0.5,
    stops: [
      { p: 0, ty: 0, sx: 1, sy: 1 },
      { p: 0.5, ty: -2.5, sx: 1.18, sy: 1.18 },
      { p: 1, ty: 0, sx: 1, sy: 1 },
    ],
  },
  'animate-spark-flicker': {
    durationSec: 0.65,
    easing: 'ease-in-out',
    loop: true,
    originFx: 0.5,
    originFy: 0.5,
    transparentOnly: true,
    stops: [
      { p: 0, opacity: 1, sx: 1, sy: 1 },
      { p: 0.25, opacity: 0.45, sx: 0.94, sy: 0.94 },
      { p: 0.5, opacity: 1, sx: 1.08, sy: 1.08 },
      { p: 0.75, opacity: 0.65, sx: 0.98, sy: 0.98 },
      { p: 1, opacity: 1, sx: 1, sy: 1 },
    ],
  },
};

function easeVal(t: number, mode: AnimTrackSpec['easing']): number {
  if (mode === 'linear') return t;
  if (mode === 'ease-out') return 1 - (1 - t) * (1 - t);
  // Smooth ease-in-out
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) * 0.5;
}

/**
 * Evaluates a character animation track at `timeSec` into `out` (zero allocations).
 */
export function evaluateAnimTrack(
  className: string | null,
  timeSec: number,
  delaySec: number,
  out: KeyframeSample
): void {
  out.tx = 0;
  out.ty = 0;
  out.rotRad = 0;
  out.sx = 1;
  out.sy = 1;
  out.opacity = 1;

  if (!className) return;
  const spec = ANIM_TRACKS[className];
  if (!spec) return;

  const tRaw = timeSec - delaySec;
  let u: number;
  if (spec.loop) {
    const mod = ((tRaw % spec.durationSec) + spec.durationSec) % spec.durationSec;
    u = mod / spec.durationSec;
  } else {
    u = Math.max(0, Math.min(1, tRaw / spec.durationSec));
  }

  const stops = spec.stops;
  let i = 0;
  while (i < stops.length - 2 && stops[i + 1].p < u) {
    i++;
  }
  const a = stops[i];
  const b = stops[i + 1];
  const span = Math.max(1e-5, b.p - a.p);
  const f = easeVal(Math.max(0, Math.min(1, (u - a.p) / span)), spec.easing);

  const aTx = a.tx ?? 0;
  const bTx = b.tx ?? 0;
  const aTy = a.ty ?? 0;
  const bTy = b.ty ?? 0;
  const aRot = a.rotDeg ?? 0;
  const bRot = b.rotDeg ?? 0;
  const aSx = a.sx ?? 1;
  const bSx = b.sx ?? 1;
  const aSy = a.sy ?? 1;
  const bSy = b.sy ?? 1;
  const aOp = a.opacity ?? 1;
  const bOp = b.opacity ?? 1;

  out.tx = aTx + (bTx - aTx) * f;
  out.ty = aTy + (bTy - aTy) * f;
  out.rotRad = (aRot + (bRot - aRot) * f) * DEG2RAD;
  out.sx = aSx + (bSx - aSx) * f;
  out.sy = aSy + (bSy - aSy) * f;
  out.opacity = aOp + (bOp - aOp) * f;
}
