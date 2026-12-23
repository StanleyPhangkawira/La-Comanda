import React, { useCallback, useEffect, useRef, useState } from 'react';

const KEYBOARD_MIN_INSET_PX = 80;
const KEYBOARD_CLEARANCE_PX = 10;

export const NATIVE_IME_INSET_EVENT = 'la-comanda-ime-inset';

interface LaComandaWindow extends Window {
  __LA_COMANDA_IME_INSET__?: number;
}

interface NavigatorWithVirtualKeyboard extends Navigator {
  virtualKeyboard?: EventTarget & {
    boundingRect?: { height?: number };
  };
}

export interface MobileKeyboardInsetResult {
  keyboardInsetPx: number;
  isCompactKeyboardOpen: boolean;
  answerBoxRef: React.RefObject<HTMLDivElement | null>;
  drawerKeyboardStyle: React.CSSProperties | undefined;
  handleInputFocus: (e: React.FocusEvent<HTMLInputElement>) => void;
}

export function computeEffectiveKeyboardInsetPx(): number {
  if (typeof window === 'undefined') return 0;

  let vvInset = 0;
  if (window.visualViewport) {
    const vv = window.visualViewport;
    vvInset = Math.round(window.innerHeight - vv.height - vv.offsetTop);
  }

  let vkInset = 0;
  const nav = typeof navigator !== 'undefined' ? (navigator as NavigatorWithVirtualKeyboard) : null;
  if (nav?.virtualKeyboard?.boundingRect?.height) {
    vkInset = Math.round(nav.virtualKeyboard.boundingRect.height);
  }

  const nativeRaw = (window as LaComandaWindow).__LA_COMANDA_IME_INSET__;
  const nativeInset =
    typeof nativeRaw === 'number' && Number.isFinite(nativeRaw) ? Math.round(nativeRaw) : 0;

  const maxOccluded = Math.max(vvInset, vkInset, nativeInset);
  return maxOccluded >= KEYBOARD_MIN_INSET_PX ? maxOccluded : 0;
}

/**
 * Tracks mobile soft-keyboard occlusion across Web (`visualViewport` + `virtualKeyboard`)
 * and Capacitor Android (`la-comanda-ime-inset` native WindowInsets bridge), smoothly
 * sliding ONLY the vertical Order Ticket drawer upward by the exact pixels needed so the
 * live answer blank box (`answerBoxRef`) sits cleanly above the keyboard without shifting
 * the 3D restaurant behind it.
 */
export function useMobileKeyboardInset(enabled: boolean): MobileKeyboardInsetResult {
  const [keyboardInsetPx, setKeyboardInsetPx] = useState(0);
  const [liftPx, setLiftPx] = useState(0);
  const liftPxRef = useRef(0);
  const answerBoxRef = useRef<HTMLDivElement | null>(null);
  const focusTimersRef = useRef<number[]>([]);

  useEffect(() => {
    liftPxRef.current = liftPx;
  }, [liftPx]);

  const clearFocusTimers = useCallback(() => {
    for (const id of focusTimersRef.current) {
      window.clearTimeout(id);
    }
    focusTimersRef.current = [];
  }, []);

  const syncInset = useCallback(() => {
    if (typeof window === 'undefined') return;
    // Prevent Android WebView from panning/lifting the whole viewport behind the drawer
    if (window.scrollY !== 0 || window.scrollX !== 0) {
      window.scrollTo(0, 0);
    }
    const next = computeEffectiveKeyboardInsetPx();
    setKeyboardInsetPx((prev) => (prev === next ? prev : next));
  }, []);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      clearFocusTimers();
      setKeyboardInsetPx(0);
      setLiftPx(0);
      return;
    }

    syncInset();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncInset);
    vv?.addEventListener('scroll', syncInset);

    const vk = (navigator as NavigatorWithVirtualKeyboard)?.virtualKeyboard;
    vk?.addEventListener('geometrychange', syncInset);

    window.addEventListener(NATIVE_IME_INSET_EVENT, syncInset);
    window.addEventListener('resize', syncInset);

    return () => {
      clearFocusTimers();
      vv?.removeEventListener('resize', syncInset);
      vv?.removeEventListener('scroll', syncInset);
      vk?.removeEventListener('geometrychange', syncInset);
      window.removeEventListener(NATIVE_IME_INSET_EVENT, syncInset);
      window.removeEventListener('resize', syncInset);
    };
  }, [enabled, syncInset, clearFocusTimers]);

  // Measure the live answer blank box immediately whenever keyboardInsetPx updates
  useEffect(() => {
    if (!enabled || keyboardInsetPx <= 0 || typeof window === 'undefined') {
      setLiftPx(0);
      return;
    }

    const measureLift = () => {
      if (window.scrollY !== 0 || window.scrollX !== 0) {
        window.scrollTo(0, 0);
      }
      const box = answerBoxRef.current;
      if (!box) return;
      const rect = box.getBoundingClientRect();
      // Undo current applied translateY so measurement is always relative to resting layout
      const unliftedBottom = rect.bottom + liftPxRef.current;
      const visibleBottomY = window.innerHeight - keyboardInsetPx - KEYBOARD_CLEARANCE_PX;
      const needed = Math.max(0, Math.ceil(unliftedBottom - visibleBottomY));
      const unliftedTop = rect.top + liftPxRef.current;
      const maxSafeLift = Math.max(0, Math.floor(unliftedTop - 8));
      const clamped = Math.min(needed, maxSafeLift);
      setLiftPx((prev) => (prev === clamped ? prev : clamped));
    };

    measureLift();
    const raf = window.requestAnimationFrame(measureLift);
    const t1 = window.setTimeout(measureLift, 110);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t1);
    };
  }, [enabled, keyboardInsetPx]);

  // Poll inset immediately as the soft keyboard animates in on tap (before first letter is typed)
  const handleInputFocus = useCallback(
    (_e: React.FocusEvent<HTMLInputElement>) => {
      if (typeof window === 'undefined') return;
      clearFocusTimers();
      syncInset();
      for (const delay of [40, 110, 220, 360]) {
        const tid = window.setTimeout(syncInset, delay);
        focusTimersRef.current.push(tid);
      }
    },
    [syncInset, clearFocusTimers]
  );

  // Always provide a transform value when enabled so CSS transitions smoothly slide the book
  const drawerKeyboardStyle: React.CSSProperties | undefined = enabled
    ? {
        transform: `translateY(-${liftPx}px)`,
        transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
      }
    : undefined;

  return {
    keyboardInsetPx,
    isCompactKeyboardOpen: false,
    answerBoxRef,
    drawerKeyboardStyle,
    handleInputFocus,
  };
}
