/**
 * Single unified requestAnimationFrame scheduler that runs gameplay simulation,
 * camera/overlay pan, Three.js rendering, and HUD FX in strict deterministic order
 * within a single browser vsync callback. Eliminates cross-rAF frame-pacing judder
 * and 1-frame 3D/SVG desync on mobile Android WebView and 90–120Hz displays.
 */

export type MasterFramePhase = 'SIM' | 'CAMERA' | 'RENDER' | 'OVERLAY';

const PHASE_PRIORITY: Record<MasterFramePhase, number> = {
  SIM: 10,
  CAMERA: 20,
  RENDER: 30,
  OVERLAY: 40,
};

interface Subscriber {
  id: number;
  priority: number;
  fn: (nowMs: number) => void;
  active: boolean;
}

let nextId = 1;
const subscribers: Subscriber[] = [];
let rafId = 0;
let visibilityBound = false;

function scheduleNextFrame(): void {
  if (rafId !== 0 || subscribers.length === 0) return;
  if (typeof window === 'undefined') return;
  if (typeof document !== 'undefined' && document.hidden) return;
  rafId = window.requestAnimationFrame(runFrame);
}

function runFrame(nowMs: number): void {
  rafId = 0;
  if (subscribers.length === 0) return;
  if (typeof document !== 'undefined' && document.hidden) return;

  // Snapshot length and iterate in priority order; inactive entries removed after sweep
  let hasRemoved = false;
  for (let i = 0; i < subscribers.length; i++) {
    const sub = subscribers[i];
    if (!sub.active) {
      hasRemoved = true;
      continue;
    }
    sub.fn(nowMs);
    if (!sub.active) {
      hasRemoved = true;
    }
  }

  if (hasRemoved) {
    let write = 0;
    for (let i = 0; i < subscribers.length; i++) {
      if (subscribers[i].active) {
        subscribers[write++] = subscribers[i];
      }
    }
    subscribers.length = write;
  }

  scheduleNextFrame();
}

function handleVisibilityChange(): void {
  if (typeof document === 'undefined') return;
  if (document.hidden) {
    if (rafId !== 0 && typeof window !== 'undefined') {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  } else {
    scheduleNextFrame();
  }
}

function ensureVisibilityListener(): void {
  if (visibilityBound || typeof document === 'undefined') return;
  visibilityBound = true;
  document.addEventListener('visibilitychange', handleVisibilityChange);
}

/**
 * Registers a per-frame callback in the given execution phase (`SIM` -> `CAMERA` -> `RENDER` -> `OVERLAY`).
 * Returns an idempotent unsubscribe function.
 */
export function subscribeMasterFrame(
  phase: MasterFramePhase,
  fn: (nowMs: number) => void
): () => void {
  ensureVisibilityListener();
  const priority = PHASE_PRIORITY[phase];
  const entry: Subscriber = { id: nextId++, priority, fn, active: true };

  // Insert sorted by priority while preserving registration order within a phase
  let insertIdx = subscribers.length;
  for (let i = 0; i < subscribers.length; i++) {
    if (subscribers[i].priority > priority) {
      insertIdx = i;
      break;
    }
  }
  subscribers.splice(insertIdx, 0, entry);
  scheduleNextFrame();

  return () => {
    if (!entry.active) return;
    entry.active = false;
    const idx = subscribers.indexOf(entry);
    if (idx !== -1) {
      subscribers.splice(idx, 1);
    }
    if (subscribers.length === 0 && rafId !== 0 && typeof window !== 'undefined') {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
}
