import { useEffect, useState } from 'react';

export const MOBILE_MEDIA_QUERY =
  '(max-width: 767px), (max-height: 520px) and (max-width: 1023px)';

export function getIsMobileViewport(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

export function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => getIsMobileViewport());

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia(MOBILE_MEDIA_QUERY);
    const update = () => setIsMobile(mq.matches);
    update();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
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
