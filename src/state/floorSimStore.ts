import { useCallback, useRef, useSyncExternalStore } from 'react';
import { FloorSimState } from '../engine/floorSimHelpers';
import {
  getStartingPeriodHalfStep,
  queryTickDiscreteHint,
} from '../engine/floor/tickStatePool';
import { CookingTicket, CustomerParty, TableSlot } from '../types/game';

export interface FloorSimStore {
  getState: () => FloorSimState;
  getDiscreteState: () => FloorSimState;
  setState: (next: FloorSimState, forceDiscrete?: boolean) => void;
  subscribeDiscrete: (listener: () => void) => () => void;
  subscribeFrame: (listener: () => void) => () => void;
}

function slotChangedDiscrete(a: TableSlot, b: TableSlot): boolean {
  if (
    a.slotIndex !== b.slotIndex ||
    a.x !== b.x ||
    a.y !== b.y ||
    a.capacity !== b.capacity ||
    a.state !== b.state ||
    Boolean(a.isLocked) !== Boolean(b.isLocked) ||
    a.lockPrice !== b.lockPrice ||
    a.isDecorated !== b.isDecorated ||
    ((a.decorSetupTimerSec ?? 0) > 0) !== ((b.decorSetupTimerSec ?? 0) > 0) ||
    ((a.decorFinishTimerSec ?? 0) > 0) !== ((b.decorFinishTimerSec ?? 0) > 0)
  ) {
    return true;
  }
  const pa = a.party;
  const pb = b.party;
  if (!pa || !pb) return pa !== pb;
  if (
    pa.id !== pb.id ||
    pa.phase !== pb.phase ||
    pa.orderStatus !== pb.orderStatus ||
    pa.hearts !== pb.hearts ||
    pa.question.id !== pb.question.id ||
    (pa.questionStepIndex ?? 0) !== (pb.questionStepIndex ?? 0) ||
    (pa.questionQueue?.length ?? 0) !== (pb.questionQueue?.length ?? 0) ||
    Boolean(pa.dessertServed) !== Boolean(pb.dessertServed) ||
    Boolean(pa.tapasServed) !== Boolean(pb.tapasServed) ||
    Boolean(pa.hadWrongAnswer) !== Boolean(pb.hadWrongAnswer) ||
    ((pa.calmFreezeSec ?? 0) > 0) !== ((pb.calmFreezeSec ?? 0) > 0)
  ) {
    return true;
  }
  const sa = pa.seatedSlots;
  const sb = pb.seatedSlots;
  if (Boolean(sa) !== Boolean(sb)) return true;
  if (sa && sb) {
    if (sa.length !== sb.length) return true;
    for (let i = 0; i < sa.length; i++) {
      if ((sa[i]?.id ?? null) !== (sb[i]?.id ?? null)) return true;
    }
  }
  return false;
}

function waitingChangedDiscrete(a: CustomerParty[], b: CustomerParty[]): boolean {
  if (a.length !== b.length) return true;
  for (let i = 0; i < a.length; i++) {
    const pa = a[i];
    const pb = b[i];
    if (
      pa.id !== pb.id ||
      pa.hearts !== pb.hearts ||
      ((pa.calmFreezeSec ?? 0) > 0) !== ((pb.calmFreezeSec ?? 0) > 0) ||
      ((pa.happyTimerSec ?? 0) > 0) !== ((pb.happyTimerSec ?? 0) > 0)
    ) {
      return true;
    }
  }
  return false;
}

function passSlotsChangedDiscrete(
  a: Array<CookingTicket | null>,
  b: Array<CookingTicket | null>
): boolean {
  if (a.length !== b.length) return true;
  for (let i = 0; i < a.length; i++) {
    const ta = a[i];
    const tb = b[i];
    if ((ta?.id ?? null) !== (tb?.id ?? null) || Boolean(ta?.ready) !== Boolean(tb?.ready)) {
      return true;
    }
  }
  return false;
}

/**
 * Pure comparator deciding whether a new FloorSimState tick contains any discrete UI
 * change (counts, phases, readiness, selections, popups visibility or outage) versus
 * high-frequency movement/timer/particle interpolation.
 */
export function hasDiscreteFloorUiChange(prev: FloorSimState, next: FloorSimState): boolean {
  if (prev === next) return false;
  if (
    prev.shiftCash !== next.shiftCash ||
    prev.inLevelUpgrades !== next.inLevelUpgrades ||
    prev.angryDepartures !== next.angryDepartures ||
    prev.pendingParties.length !== next.pendingParties.length ||
    prev.pendingPhoneCalls !== next.pendingPhoneCalls ||
    prev.totalTableParties !== next.totalTableParties ||
    prev.coolerReady !== next.coolerReady ||
    prev.podiumReady !== next.podiumReady ||
    (prev.podiumActiveSec > 0) !== (next.podiumActiveSec > 0) ||
    prev.vinylUsesRemaining !== next.vinylUsesRemaining ||
    (prev.vinylActiveSec > 0) !== (next.vinylActiveSec > 0) ||
    (prev.vinylCooldownSec > 0) !== (next.vinylCooldownSec > 0) ||
    prev.stylistAvailable !== next.stylistAvailable ||
    prev.stylistUsedCount !== next.stylistUsedCount ||
    prev.electricityOutage !== next.electricityOutage ||
    prev.hasIndoorPatio !== next.hasIndoorPatio ||
    prev.patioWeather !== next.patioWeather ||
    (prev.awningExtendedSec > 0) !== (next.awningExtendedSec > 0) ||
    (prev.awningCooldownSec > 0) !== (next.awningCooldownSec > 0) ||
    (prev.startingPeriodSec > 0) !== (next.startingPeriodSec > 0) ||
    getStartingPeriodHalfStep(prev.startingPeriodSec) !==
      getStartingPeriodHalfStep(next.startingPeriodSec) ||
    prev.actionChain.type !== next.actionChain.type ||
    prev.actionChain.count !== next.actionChain.count ||
    (prev.actionChain.visibleSec > 0) !== (next.actionChain.visibleSec > 0)
  ) {
    return true;
  }

  if ((prev.activePhoneCall?.id ?? null) !== (next.activePhoneCall?.id ?? null)) return true;
  if (
    prev.activePhoneCall &&
    next.activePhoneCall &&
    (prev.activePhoneCall.stage !== next.activePhoneCall.stage ||
      prev.activePhoneCall.hearts !== next.activePhoneCall.hearts)
  ) {
    return true;
  }
  if ((prev.packagingSlot?.id ?? null) !== (next.packagingSlot?.id ?? null)) {
    return true;
  }

  if (
    prev.chef.state !== next.chef.state ||
    (prev.chef.activeOrder?.id ?? null) !== (next.chef.activeOrder?.id ?? null) ||
    (prev.chef.carryingOrder?.id ?? null) !== (next.chef.carryingOrder?.id ?? null) ||
    prev.chef.orderQueue.length !== next.chef.orderQueue.length ||
    prev.chef.targetPassSlot !== next.chef.targetPassSlot
  ) {
    return true;
  }

  const sa = prev.server;
  const sb = next.server;
  if (
    sa.carryingDrink !== sb.carryingDrink ||
    sa.carryingDessert !== sb.carryingDessert ||
    sa.carryingTapas !== sb.carryingTapas ||
    sa.heldTrays.length !== sb.heldTrays.length ||
    (sa.activeTask?.type ?? null) !== (sb.activeTask?.type ?? null) ||
    sa.taskQueue.length !== sb.taskQueue.length ||
    (sa.cameraFlashSec > 0) !== (sb.cameraFlashSec > 0)
  ) {
    return true;
  }
  for (let i = 0; i < sa.heldTrays.length; i++) {
    if (sa.heldTrays[i].id !== sb.heldTrays[i].id) return true;
  }

  if (prev.slots.length !== next.slots.length) return true;
  for (let i = 0; i < prev.slots.length; i++) {
    if (slotChangedDiscrete(prev.slots[i], next.slots[i])) return true;
  }
  if (waitingChangedDiscrete(prev.waitingQueue, next.waitingQueue)) return true;
  if (passSlotsChangedDiscrete(prev.passSlots, next.passSlots)) return true;

  return false;
}

/**
 * External ref-backed simulation store decoupling the 60fps Three.js/SVG simulation loop
 * from top-level React re-renders.
 */
export function createFloorSimStore(initialState: FloorSimState): FloorSimStore {
  let state = initialState;
  let discreteState = initialState;
  const discreteListeners = new Set<() => void>();
  const frameListeners = new Set<() => void>();

  return {
    getState: () => state,
    getDiscreteState: () => discreteState,
    setState: (next: FloorSimState, forceDiscrete = false) => {
      const prev = state;
      state = next;
      let shouldNotifyDiscrete = forceDiscrete || prev === next;
      if (!shouldNotifyDiscrete) {
        const hint = queryTickDiscreteHint(discreteState, next);
        shouldNotifyDiscrete =
          hint !== undefined ? hint : hasDiscreteFloorUiChange(discreteState, next);
      }
      if (shouldNotifyDiscrete) {
        discreteState = next;
        discreteListeners.forEach((fn) => fn());
      }
      frameListeners.forEach((fn) => fn());
    },
    subscribeDiscrete: (listener: () => void) => {
      discreteListeners.add(listener);
      return () => {
        discreteListeners.delete(listener);
      };
    },
    subscribeFrame: (listener: () => void) => {
      frameListeners.add(listener);
      return () => {
        frameListeners.delete(listener);
      };
    },
  };
}

export function useFloorSimDiscrete(store: FloorSimStore): FloorSimState {
  return useSyncExternalStore(
    store.subscribeDiscrete,
    store.getDiscreteState,
    store.getDiscreteState
  );
}

export function useFloorSimFrame(store: FloorSimStore): FloorSimState {
  return useSyncExternalStore(
    store.subscribeFrame,
    store.getState,
    store.getState
  );
}

function getOverlayUpdateIntervalMs(prev: FloorSimState, next: FloorSimState, forceFast: boolean): number {
  // Immediate 0ms flush when popups, puffs, or floor tap ring appear or disappear
  if (
    prev.floatingPopups.length !== next.floatingPopups.length ||
    prev.smokePuffs.length !== next.smokePuffs.length ||
    Boolean(prev.floorTapRing) !== Boolean(next.floorTapRing) ||
    (prev.floorTapRing && next.floorTapRing && prev.floorTapRing.elapsedSec > next.floorTapRing.elapsedSec)
  ) {
    return 0;
  }
  // Smooth ~30Hz cadence only while animated SVG popups, smoke, tap ring, scrubbing, or combo label are active
  if (
    forceFast ||
    next.floatingPopups.length > 0 ||
    next.smokePuffs.length > 0 ||
    next.floorTapRing !== null ||
    next.actionChain.visibleSec > 0 ||
    (next.server.activeTask?.type === 'BUS' && (next.server.taskWaitSec ?? 0) > 0)
  ) {
    return 32;
  }
  // ~12Hz cadence when only background cooldown gauges or stylist setup timers are ticking
  let hasSlowTimer =
    !next.coolerReady ||
    !next.podiumReady ||
    next.podiumActiveSec > 0 ||
    next.vinylActiveSec > 0 ||
    next.vinylCooldownSec > 0 ||
    next.awningExtendedSec > 0 ||
    next.awningCooldownSec > 0;
  if (!hasSlowTimer) {
    for (let i = 0; i < next.slots.length; i++) {
      if ((next.slots[i].decorSetupTimerSec ?? 0) > 0) {
        hasSlowTimer = true;
        break;
      }
    }
  }
  return hasSlowTimer ? 85 : Number.POSITIVE_INFINITY;
}

/**
 * Adaptive high-frequency frame subscription for the projected SVG HUD overlay over WebGL:
 * - 0ms instant flush on discrete gameplay events or popup/ring spawns
 * - ~30Hz when animated popups/smoke/tap-ring/scrubbing/combo badges are active
 * - ~12Hz when only station/patio/stylist cooldown gauges are ticking
 * - 0Hz (zero React reconciliations) when no animated SVG overlay elements are active
 */
export function useFloorSimOverlayFrame(
  store: FloorSimStore,
  forceFast = false
): FloorSimState {
  const lastEmitRef = useRef(0);
  const lastStoreRef = useRef<FloorSimStore>(store);
  const snapRef = useRef<FloorSimState>(store.getState());
  const forceFastRef = useRef(forceFast);
  forceFastRef.current = forceFast;

  if (lastStoreRef.current !== store) {
    lastStoreRef.current = store;
    snapRef.current = store.getState();
    lastEmitRef.current = 0;
  }

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const emit = () => {
        lastEmitRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now();
        snapRef.current = store.getState();
        onStoreChange();
      };
      const unsubDiscrete = store.subscribeDiscrete(emit);
      const unsubFrame = store.subscribeFrame(() => {
        const next = store.getState();
        const intervalMs = getOverlayUpdateIntervalMs(snapRef.current, next, forceFastRef.current);
        if (intervalMs === Number.POSITIVE_INFINITY) return;
        if (intervalMs === 0) {
          emit();
          return;
        }
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (now - lastEmitRef.current >= intervalMs) {
          emit();
        }
      });
      return () => {
        unsubDiscrete();
        unsubFrame();
      };
    },
    [store]
  );

  const getSnapshot = useCallback(() => snapRef.current, []);
  return useSyncExternalStore(subscribe, getSnapshot, store.getState);
}

/**
 * Throttled high-frequency frame subscription (default ~20Hz) for the projected SVG HUD
 * overlay over WebGL: immediately flushes on any discrete gameplay change while skipping
 * redundant 60fps React SVG reconciliations.
 */
export function useFloorSimFrameThrottled(
  store: FloorSimStore,
  minIntervalMs = 50
): FloorSimState {
  const lastEmitRef = useRef(0);
  const lastStoreRef = useRef<FloorSimStore>(store);
  const snapRef = useRef<FloorSimState>(store.getState());

  if (lastStoreRef.current !== store) {
    lastStoreRef.current = store;
    snapRef.current = store.getState();
    lastEmitRef.current = 0;
  }

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const emit = () => {
        lastEmitRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now();
        snapRef.current = store.getState();
        onStoreChange();
      };
      const unsubDiscrete = store.subscribeDiscrete(emit);
      const unsubFrame = store.subscribeFrame(() => {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (now - lastEmitRef.current >= minIntervalMs) {
          emit();
        }
      });
      return () => {
        unsubDiscrete();
        unsubFrame();
      };
    },
    [store, minIntervalMs]
  );

  const getSnapshot = useCallback(() => snapRef.current, []);
  return useSyncExternalStore(subscribe, getSnapshot, store.getState);
}

/** Shared cooldown progress percentage helper for drink cooler and host podium UI rings. */
export function computeStationCooldownProgress(
  hasStation: boolean,
  ready: boolean,
  remainingSec: number,
  durationSec: number
): number {
  if (!hasStation) return 0;
  if (ready || durationSec <= 0) return 100;
  return Math.max(0, Math.min(100, ((durationSec - remainingSec) / durationSec) * 100));
}
