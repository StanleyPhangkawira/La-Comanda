import { useCallback, useRef, useSyncExternalStore } from 'react';
import type { FloorSimState } from '../engine/floorSimHelpers';
import type { FloorSimStore } from './floorSimStore';

/**
 * Shallow equality helper for small plain selector snapshot objects/arrays.
 */
export function shallowEqualRecord<T extends Record<string, unknown>>(a: T, b: T): boolean {
  if (Object.is(a, b)) return true;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (let i = 0; i < keysA.length; i++) {
    const k = keysA[i];
    if (!Object.is(a[k], b[k])) return false;
  }
  return true;
}

/**
 * Subscribes ONLY to discrete `FloorSimStore` updates and triggers a React re-render
 * strictly when the selected slice changes according to `isEqual`.
 */
export function useFloorSimDiscreteSelector<T>(
  store: FloorSimStore,
  selector: (state: FloorSimState) => T,
  isEqual: (a: T, b: T) => boolean = Object.is
): T {
  const selectorRef = useRef(selector);
  selectorRef.current = selector;
  const isEqualRef = useRef(isEqual);
  isEqualRef.current = isEqual;

  const storeRef = useRef(store);
  const snapRef = useRef<T>(selector(store.getDiscreteState()));

  if (storeRef.current !== store) {
    storeRef.current = store;
    snapRef.current = selector(store.getDiscreteState());
  }

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const check = () => {
        const next = selectorRef.current(store.getDiscreteState());
        if (!isEqualRef.current(snapRef.current, next)) {
          snapRef.current = next;
          onStoreChange();
        }
      };
      return store.subscribeDiscrete(check);
    },
    [store]
  );

  const getSnapshot = useCallback(() => snapRef.current, []);
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/**
 * Adaptive frame-level selector over `FloorSimStore`:
 * - Evaluates `getIntervalMs(lastEmittedState, nextState)` on every sim frame
 *   (`Infinity` = 0Hz idle, `0` = immediate flush, `N` = throttled N ms cadence).
 * - Immediately checks on discrete store notifications.
 * - Only notifies React when `isEqual(prevSlice, nextSlice)` is false.
 */
export function useFloorSimAdaptiveSelector<T>(
  store: FloorSimStore,
  selector: (state: FloorSimState) => T,
  getIntervalMs: (prevState: FloorSimState, nextState: FloorSimState) => number,
  isEqual: (a: T, b: T) => boolean = Object.is
): T {
  const selectorRef = useRef(selector);
  selectorRef.current = selector;
  const getIntervalRef = useRef(getIntervalMs);
  getIntervalRef.current = getIntervalMs;
  const isEqualRef = useRef(isEqual);
  isEqualRef.current = isEqual;

  const storeRef = useRef(store);
  const lastStateRef = useRef<FloorSimState>(store.getState());
  const snapRef = useRef<T>(selector(lastStateRef.current));
  const lastEmitMsRef = useRef<number>(0);

  if (storeRef.current !== store) {
    storeRef.current = store;
    lastStateRef.current = store.getState();
    snapRef.current = selector(lastStateRef.current);
    lastEmitMsRef.current = 0;
  }

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const tryEmit = (nextState: FloorSimState) => {
        const nextSlice = selectorRef.current(nextState);
        lastStateRef.current = nextState;
        lastEmitMsRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (!isEqualRef.current(snapRef.current, nextSlice)) {
          snapRef.current = nextSlice;
          onStoreChange();
        }
      };

      const unsubDiscrete = store.subscribeDiscrete(() => {
        tryEmit(store.getState());
      });

      const unsubFrame = store.subscribeFrame(() => {
        const nextState = store.getState();
        const intervalMs = getIntervalRef.current(lastStateRef.current, nextState);
        if (intervalMs === Number.POSITIVE_INFINITY) return;
        if (intervalMs <= 0) {
          tryEmit(nextState);
          return;
        }
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (now - lastEmitMsRef.current >= intervalMs) {
          tryEmit(nextState);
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
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
