import React, { useCallback, useEffect, useState } from 'react';

const KEYBOARD_MIN_INSET_PX = 80;
/**
 * When the visible vertical band above the keyboard is at most this tall (e.g. phones in
 * landscape where Gboard occupies 55–65% of a 360–420px screen), switch OrderTicketDrawer
 * into a wide single-band compact typing bar pinned cleanly above the keyboard.
 */
const COMPACT_KEYBOARD_BAND_MAX_PX = 285;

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
  const nativeInset = typeof nativeRaw === 'number' && Number.isFinite(nativeRaw) ? Math.round(nativeRaw) : 0;

  const maxOccluded = Math.max(vvInset, vkInset, nativeInset);
  return maxOccluded >= KEYBOARD_MIN_INSET_PX ? maxOccluded : 0;
}

/**
 * Tracks mobile soft-keyboard occlusion across Web (`visualViewport` + `virtualKeyboard`)
 * and Capacitor Android (`la-comanda-ime-inset` native WindowInsets bridge) so the Order
 * Ticket drawer floats cleanly above the keyboard without resizing the 3D WebGL stage.
 */
export function useMobileKeyboardInset(enabled: boolean): MobileKeyboardInsetResult {
  const [keyboardInsetPx, setKeyboardInsetPx] = useState(0);
  const [viewportHeight, setViewportHeight] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerHeight : 800
  );

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      setKeyboardInsetPx(0);
      return;
    }

    const syncInset = () => {
      const next = computeEffectiveKeyboardInsetPx();
      setViewportHeight(window.innerHeight);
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

  // Re-scroll focused input into view once the keyboard finishes animating into place
  useEffect(() => {
    if (!enabled || keyboardInsetPx <= 0 || typeof document === 'undefined') return;
    const scrollActiveInput = () => {
      const el = document.activeElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
        el.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
      }
    };
    const t1 = window.setTimeout(scrollActiveInput, 60);
    const t2 = window.setTimeout(scrollActiveInput, 260);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [enabled, keyboardInsetPx]);

  const handleInputFocus = useCallback((e: React.FocusEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    if (typeof window === 'undefined') return;
    window.setTimeout(() => {
      inputEl?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    }, 220);
  }, []);

  const availableHeightPx = Math.max(0, viewportHeight - keyboardInsetPx);
  const isCompactKeyboardOpen =
    enabled && keyboardInsetPx > 0 && availableHeightPx <= COMPACT_KEYBOARD_BAND_MAX_PX;

  const drawerKeyboardStyle: React.CSSProperties | undefined =
    keyboardInsetPx > 0
      ? isCompactKeyboardOpen
        ? {
            top: '4px',
            bottom: `${keyboardInsetPx + 4}px`,
            left: '8px',
            right: '8px',
            width: 'auto',
            maxWidth: '720px',
            maxHeight: 'none',
            marginLeft: 'auto',
            marginRight: 'auto',
          }
        : {
            bottom: `${keyboardInsetPx + 6}px`,
            maxHeight: `calc(100% - ${keyboardInsetPx + 12}px)`,
          }
      : undefined;

  return { keyboardInsetPx, isCompactKeyboardOpen, drawerKeyboardStyle, handleInputFocus };
}
