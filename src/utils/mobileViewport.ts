import { useEffect, useRef, useState } from 'react';

export const MOBILE_MEDIA_QUERY =
  '(max-width: 767px), (max-height: 520px) and (max-width: 1023px)';

const NON_TEXT_INPUT_TYPES = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'hidden',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
]);

let lastTextInputBlurAtMs = -Infinity;
let blurTrackerInstalled = false;

export function isTextInputElement(el: Element | null | undefined): boolean {
  if (!el || typeof el !== 'object') return false;
  const tag = el.tagName?.toUpperCase();
  if (tag === 'TEXTAREA') return true;
  if (tag === 'INPUT') {
    const type = ((el as HTMLInputElement).type || 'text').toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(type);
  }
  return Boolean((el as HTMLElement).isContentEditable);
}

export function ensureTextInputBlurTracker(): void {
  if (blurTrackerInstalled || typeof document === 'undefined') return;
  blurTrackerInstalled = true;
  document.addEventListener(
    'focusout',
    (event) => {
      if (isTextInputElement(event.target as Element | null)) {
        lastTextInputBlurAtMs =
          typeof performance !== 'undefined' ? performance.now() : Date.now();
      }
    },
    { capture: true, passive: true }
  );
}

export function isTextInputFocusedOrSettling(graceMs = 650): boolean {
  ensureTextInputBlurTracker();
  if (typeof document !== 'undefined' && isTextInputElement(document.activeElement)) {
    return true;
  }
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return now - lastTextInputBlurAtMs <= graceMs;
}

/**
 * Returns true when a viewport/stage resize looks like a mobile soft keyboard
 * shrinking only the height while a text input is focused (or just blurred).
 * Genuine orientation changes (width changes) and desktop window resizes return false.
 */
export function isSoftKeyboardViewportResize(
  prevWidth: number,
  prevHeight: number,
  nextWidth: number,
  nextHeight: number,
  opts?: { activeElement?: Element | null; withinBlurGrace?: boolean }
): boolean {
  if (prevWidth <= 0 || prevHeight <= 0 || nextWidth <= 0 || nextHeight <= 0) {
    return false;
  }
  const widthDelta = Math.abs(nextWidth - prevWidth);
  const heightDrop = prevHeight - nextHeight;
  if (widthDelta > 4 || heightDrop < 60) {
    return false;
  }
  if (opts?.activeElement !== undefined || opts?.withinBlurGrace !== undefined) {
    return isTextInputElement(opts.activeElement) || Boolean(opts.withinBlurGrace);
  }
  return isTextInputFocusedOrSettling();
}

export function getIsMobileViewport(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

export function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => getIsMobileViewport());
  const stableSizeRef = useRef<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 720,
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    ensureTextInputBlurTracker();
    const mq = window.matchMedia(MOBILE_MEDIA_QUERY);
    const syncStable = () => {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      const prev = stableSizeRef.current;
      if (isSoftKeyboardViewportResize(prev.width, prev.height, nextW, nextH)) {
        return;
      }
      stableSizeRef.current = { width: nextW, height: nextH };
      setIsMobile(mq.matches);
    };
    syncStable();
    const onResize = () => syncStable();
    window.addEventListener('resize', onResize, { passive: true });
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', syncStable);
      return () => {
        window.removeEventListener('resize', onResize);
        mq.removeEventListener('change', syncStable);
      };
    }
    mq.addListener(syncStable);
    return () => {
      window.removeEventListener('resize', onResize);
      mq.removeListener(syncStable);
    };
  }, []);

  return isMobile;
}

/**
 * Attaches a passive capture-phase scroll listener so any `.bistro-scroll-transient`
 * container displays its stylized scrollbar briefly while scrolling, then fades out.
 */
export function useTransientScrollListener(): void {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const timers = new WeakMap<HTMLElement, number>();

    const handleScroll = (event: Event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (!target.classList.contains('bistro-scroll-transient')) return;

      target.setAttribute('data-scrolling', 'true');
      const prevTimer = timers.get(target);
      if (prevTimer !== undefined) {
        window.clearTimeout(prevTimer);
      }
      const nextTimer = window.setTimeout(() => {
        target.removeAttribute('data-scrolling');
        timers.delete(target);
      }, 850);
      timers.set(target, nextTimer);
    };

    document.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    return () => {
      document.removeEventListener('scroll', handleScroll, { capture: true });
    };
  }, []);
}
