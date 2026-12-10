import React, { useCallback, useEffect, useState } from 'react';

const KEYBOARD_MIN_INSET_PX = 80;

export interface MobileKeyboardInsetResult {
  keyboardInsetPx: number;
  drawerKeyboardStyle: React.CSSProperties | undefined;
  handleInputFocus: (e: React.FocusEvent<HTMLInputElement>) => void;
}

/**
 * Tracks mobile soft-keyboard occlusion via `window.visualViewport` so the
 * Order Ticket drawer floats cleanly above the keyboard without ever resizing
 * the 3D WebGL stage behind it.
 */
export function useMobileKeyboardInset(enabled: boolean): MobileKeyboardInsetResult {
  const [keyboardInsetPx, setKeyboardInsetPx] = useState(0);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || !window.visualViewport) {
      setKeyboardInsetPx(0);
      return;
    }

    const vv = window.visualViewport;
    const syncInset = () => {
      const occluded = Math.round(window.innerHeight - vv.height - vv.offsetTop);
      const next = occluded >= KEYBOARD_MIN_INSET_PX ? occluded : 0;
      setKeyboardInsetPx((prev) => (prev === next ? prev : next));
    };

    syncInset();
    vv.addEventListener('resize', syncInset);
    vv.addEventListener('scroll', syncInset);
    return () => {
      vv.removeEventListener('resize', syncInset);
      vv.removeEventListener('scroll', syncInset);
    };
  }, [enabled]);

  const handleInputFocus = useCallback((e: React.FocusEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    if (typeof window === 'undefined') return;
    window.setTimeout(() => {
      inputEl?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    }, 180);
  }, []);

  const drawerKeyboardStyle: React.CSSProperties | undefined =
    keyboardInsetPx > 0
      ? {
          bottom: `${keyboardInsetPx + 8}px`,
          maxHeight: `calc(100% - ${keyboardInsetPx + 16}px)`,
        }
      : undefined;

  return { keyboardInsetPx, drawerKeyboardStyle, handleInputFocus };
}
