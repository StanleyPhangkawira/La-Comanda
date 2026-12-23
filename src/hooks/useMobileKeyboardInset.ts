import React, { useCallback, useEffect, useRef, useState } from 'react';

const KEYBOARD_MIN_INSET_PX = 80;
const KEYBOARD_CLEARANCE_PX = 12;

export const NATIVE_IME_INSET_EVENT = 'la-comanda-ime-inset';

interface LaComandaWindow extends Window {
  __LA_COMANDA_IME_INSET__?: number;
}

interface NavigatorWithVirtualKeyboard extends Navigator {
  virtualKeyboard?: EventTarget & {
    overlaysContent?: boolean;
    boundingRect?: { height?: number };
  };
}

export interface MobileKeyboardInsetResult {
  keyboardInsetPx: number;
  isKeyboardLifted: boolean;
  isCompactKeyboardOpen: boolean;
  answerBoxRef: React.RefObject<HTMLDivElement | null>;
  drawerKeyboardStyle: React.CSSProperties | undefined;
  handleInputFocus: (e: React.FocusEvent<HTMLInputElement>) => void;
  handleInputBlur: () => void;
  handleInputActivity: () => void;
}

function resetDocumentScroll(): void {
  if (typeof window === 'undefined') return;
  if (window.scrollY !== 0 || window.scrollX !== 0) {
    window.scrollTo(0, 0);
  }
  if (typeof document !== 'undefined') {
    if (document.documentElement && document.documentElement.scrollTop !== 0) {
      document.documentElement.scrollTop = 0;
    }
    if (document.body && document.body.scrollTop !== 0) {
      document.body.scrollTop = 0;
    }
  }
}

function isTouchMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse =
    window.matchMedia?.('(pointer: coarse)')?.matches ||
    (typeof navigator !== 'undefined' && (navigator.maxTouchPoints ?? 0) > 0);
  const shortEdge = Math.min(window.innerWidth || 0, window.innerHeight || 0);
  return Boolean(coarse && shortEdge > 0 && shortEdge <= 520);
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

export function computeDrawerKeyboardLiftPx(args: {
  viewportHeight: number;
  keyboardInsetPx: number;
  targetTop: number;
  targetBottom: number;
  currentLiftPx: number;
  clearancePx?: number;
}): number {
  const {
    viewportHeight,
    keyboardInsetPx,
    targetTop,
    targetBottom,
    currentLiftPx,
    clearancePx = KEYBOARD_CLEARANCE_PX,
  } = args;
  if (keyboardInsetPx <= 0 || viewportHeight <= 0) return 0;
  // Undo currently applied translateY so measurement is always relative to resting layout
  const unliftedBottom = targetBottom + currentLiftPx;
  const visibleBottomY = viewportHeight - keyboardInsetPx - clearancePx;
  const needed = Math.max(0, Math.ceil(unliftedBottom - visibleBottomY));
  const unliftedTop = targetTop + currentLiftPx;
  const maxSafeLift = Math.max(0, Math.floor(unliftedTop - 8));
  return Math.min(needed, maxSafeLift);
}

/**
 * Tracks mobile soft-keyboard occlusion across Web (`visualViewport` + `virtualKeyboard`)
 * and Capacitor Android (`la-comanda-ime-inset` native WindowInsets bridge), smoothly
 * sliding ONLY the vertical Order Ticket drawer upward so the focused text input (and the
 * live answer blank above it) sits cleanly above the keyboard. Keeping the focused input
 * above the keyboard prevents Android/Chromium's native IME caret-reveal from panning
 * the entire 3D restaurant map upward when the player starts typing.
 */
export function useMobileKeyboardInset(
  enabled: boolean,
  inputRef?: React.RefObject<HTMLInputElement | null>
): MobileKeyboardInsetResult {
  const [sensorInsetPx, setSensorInsetPx] = useState(0);
  const [isInputFocused, setIsInputFocused] = useState(false);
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
    resetDocumentScroll();
    const next = computeEffectiveKeyboardInsetPx();
    setSensorInsetPx((prev) => (prev === next ? prev : next));
  }, []);

  // Opt into VirtualKeyboard overlaysContent so Chromium exposes boundingRect without panning
  useEffect(() => {
    if (!enabled || typeof navigator === 'undefined') return;
    const vk = (navigator as NavigatorWithVirtualKeyboard).virtualKeyboard;
    if (vk && 'overlaysContent' in vk) {
      try {
        vk.overlaysContent = true;
      } catch {
        // Ignore on browsers that expose read-only virtualKeyboard
      }
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      clearFocusTimers();
      setSensorInsetPx(0);
      setIsInputFocused(false);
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
    window.addEventListener('scroll', resetDocumentScroll, { passive: true });

    return () => {
      clearFocusTimers();
      vv?.removeEventListener('resize', syncInset);
      vv?.removeEventListener('scroll', syncInset);
      vk?.removeEventListener('geometrychange', syncInset);
      window.removeEventListener(NATIVE_IME_INSET_EVENT, syncInset);
      window.removeEventListener('resize', syncInset);
      window.removeEventListener('scroll', resetDocumentScroll);
    };
  }, [enabled, syncInset, clearFocusTimers]);

  // Fallback estimate ONLY on touch mobile webviews without the native IME bridge when sensors report 0
  const hasNativeImeBridge =
    typeof window !== 'undefined' &&
    typeof (window as LaComandaWindow).__LA_COMANDA_IME_INSET__ === 'number';
  const fallbackInsetPx =
    enabled &&
    isInputFocused &&
    sensorInsetPx <= 0 &&
    !hasNativeImeBridge &&
    isTouchMobileViewport()
      ? Math.round(
          window.innerHeight * (window.innerWidth > window.innerHeight ? 0.56 : 0.38)
        )
      : 0;

  const keyboardInsetPx = Math.max(sensorInsetPx, fallbackInsetPx);

  // Lift ONLY the Order Ticket drawer so the focused <input> clears the keyboard top edge
  useEffect(() => {
    if (!enabled || keyboardInsetPx <= 0 || typeof window === 'undefined') {
      setLiftPx(0);
      return;
    }

    const measureLift = () => {
      resetDocumentScroll();
      const targetEl = inputRef?.current ?? answerBoxRef.current;
      if (!targetEl) return;
      const rect = targetEl.getBoundingClientRect();
      const clamped = computeDrawerKeyboardLiftPx({
        viewportHeight: window.innerHeight,
        keyboardInsetPx,
        targetTop: rect.top,
        targetBottom: rect.bottom,
        currentLiftPx: liftPxRef.current,
      });
      setLiftPx((prev) => (prev === clamped ? prev : clamped));
    };

    measureLift();
    const raf = window.requestAnimationFrame(measureLift);
    const t1 = window.setTimeout(measureLift, 110);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t1);
    };
  }, [enabled, keyboardInsetPx, isInputFocused, inputRef]);

  // Poll inset immediately as the soft keyboard animates in on tap (before first letter is typed)
  const handleInputFocus = useCallback(
    (_e: React.FocusEvent<HTMLInputElement>) => {
      if (typeof window === 'undefined') return;
      setIsInputFocused(true);
      clearFocusTimers();
      syncInset();
      for (const delay of [40, 110, 220, 360]) {
        const tid = window.setTimeout(syncInset, delay);
        focusTimersRef.current.push(tid);
      }
    },
    [syncInset, clearFocusTimers]
  );

  const handleInputBlur = useCallback(() => {
    clearFocusTimers();
    setIsInputFocused(false);
    resetDocumentScroll();
  }, [clearFocusTimers]);

  const handleInputActivity = useCallback(() => {
    resetDocumentScroll();
  }, []);

  // Always provide a transform value when enabled so CSS transitions smoothly slide the book
  const drawerKeyboardStyle: React.CSSProperties | undefined = enabled
    ? {
        transform: `translateY(-${liftPx}px)`,
        transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
      }
    : undefined;

  return {
    keyboardInsetPx,
    isKeyboardLifted: liftPx > 0,
    isCompactKeyboardOpen: false,
    answerBoxRef,
    drawerKeyboardStyle,
    handleInputFocus,
    handleInputBlur,
    handleInputActivity,
  };
}
