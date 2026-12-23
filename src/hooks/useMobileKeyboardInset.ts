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
 * and Capacitor Android (`la-comanda-ime-inset` native WindowInsets bridge), lifting the
 * vertical Order Ticket drawer by ONLY the exact pixels needed so the live answer blank
 * box (`answerBoxRef`) sits cleanly above the keyboard on any phone/keyboard height.
 */
export function useMobileKeyboardInset(enabled: boolean): MobileKeyboardInsetResult {
  const [keyboardInsetPx, setKeyboardInsetPx] = useState(0);
  const [liftPx, setLiftPx] = useState(0);
  const liftPxRef = useRef(0);
  const answerBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    liftPxRef.current = liftPx;
  }, [liftPx]);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      setKeyboardInsetPx(0);
      setLiftPx(0);
      return;
    }

    const syncInset = () => {
      const next = computeEffectiveKeyboardInsetPx();
      setKeyboardInsetPx((prev) => (prev === next ? prev : next));
    };

    syncInset();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncInset);
    vv?.addEventListener('scroll', syncInset);

    const vk = (navigator as NavigatorWithVirtualKeyboard)?.virtualKeyboard;
    vk?.addEventListener('geometrychange', syncInset);

    const onNativeIme = () => syncInset();
    window.addEventListener(NATIVE_IME_INSET_EVENT, onNativeIme);
    window.addEventListener('resize', syncInset);

    return () => {
      vv?.removeEventListener('resize', syncInset);
      vv?.removeEventListener('scroll', syncInset);
      vk?.removeEventListener('geometrychange', syncInset);
      window.removeEventListener(NATIVE_IME_INSET_EVENT, onNativeIme);
      window.removeEventListener('resize', syncInset);
    };
  }, [enabled]);

  // Measure the live answer blank box and lift ONLY enough to clear the keyboard top edge
  useEffect(() => {
    if (!enabled || keyboardInsetPx <= 0 || typeof window === 'undefined') {
      setLiftPx(0);
      return;
    }

    const measureLift = () => {
      const box = answerBoxRef.current;
      if (!box) return;
      const rect = box.getBoundingClientRect();
      // Undo current applied translateY so measurement is always relative to resting layout
      const unliftedBottom = rect.bottom + liftPxRef.current;
      const visibleBottomY = window.innerHeight - keyboardInsetPx - KEYBOARD_CLEARANCE_PX;
      const needed = Math.max(0, Math.ceil(unliftedBottom - visibleBottomY));
      // Never lift so far that the answer box itself goes above the top of the screen
      const unliftedTop = rect.top + liftPxRef.current;
      const maxSafeLift = Math.max(0, Math.floor(unliftedTop - 8));
      const clamped = Math.min(needed, maxSafeLift);
      setLiftPx((prev) => (prev === clamped ? prev : clamped));
    };

    const raf = window.requestAnimationFrame(measureLift);
    const t1 = window.setTimeout(measureLift, 120);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t1);
    };
  }, [enabled, keyboardInsetPx]);

  const handleInputFocus = useCallback((_e: React.FocusEvent<HTMLInputElement>) => {
    // No forced scrollIntoView jump — drawer lift positions the answer box cleanly above IME
  }, []);

  const drawerKeyboardStyle: React.CSSProperties | undefined =
    liftPx > 0
      ? {
          transform: `translateY(-${liftPx}px)`,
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
