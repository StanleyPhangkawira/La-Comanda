import React, { useEffect, useRef } from 'react';

interface MainMenuSceneBackdropProps {
  /** Subtle mouse-driven camera parallax (desktop only). */
  enableParallax?: boolean;
}

const WARM_MOTES = [
  { left: '14%', top: '26%', size: 5, delay: '0s', duration: '9s', opacity: 0.45 },
  { left: '28%', top: '62%', size: 4, delay: '1.8s', duration: '11s', opacity: 0.35 },
  { left: '46%', top: '20%', size: 6, delay: '0.6s', duration: '10s', opacity: 0.5 },
  { left: '61%', top: '44%', size: 5, delay: '2.4s', duration: '12s', opacity: 0.4 },
  { left: '74%', top: '28%', size: 7, delay: '1.1s', duration: '9.5s', opacity: 0.45 },
  { left: '84%', top: '58%', size: 4, delay: '3.2s', duration: '11.5s', opacity: 0.35 },
  { left: '53%', top: '76%', size: 5, delay: '0.4s', duration: '10.5s', opacity: 0.38 },
  { left: '91%', top: '22%', size: 5, delay: '2.1s', duration: '8.8s', opacity: 0.42 },
];

export const MainMenuSceneBackdrop: React.FC<MainMenuSceneBackdropProps> = ({
  enableParallax = true,
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!enableParallax) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = 0;

    const tick = () => {
      rafId = 0;
      currentX += (targetX - currentX) * 0.06;
      currentY += (targetY - currentY) * 0.06;
      const settled = Math.abs(targetX - currentX) < 0.04 && Math.abs(targetY - currentY) < 0.04;
      if (settled) {
        currentX = targetX;
        currentY = targetY;
      }
      if (imgRef.current) {
        imgRef.current.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0) scale(1.06)`;
      }
      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
      targetX = -nx * 16;
      targetY = -ny * 10;
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [enableParallax]);

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden pointer-events-none select-none"
    >
      {/* Full-bleed sunlit voxel bistro illustration with gentle parallax */}
      <picture>
        <source srcSet="./assets/aistudio/menu-backdrop.webp" type="image/webp" />
        <img
          ref={imgRef}
          src="./assets/aistudio/Gemini_Generated_Image_mokrxxmokrxxmokr_d821ef47.jpg"
          alt=""
          decoding="async"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-[62%_center] will-change-transform"
          style={{ transform: 'translate3d(0px, 0px, 0) scale(1.06)' }}
        />
      </picture>

      {/* Cinematic directional scrim: anchors left menu rail & top/bottom HUD while keeping the bistro bright */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(95deg, rgba(28,15,24,0.82) 0%, rgba(28,15,24,0.52) 30%, rgba(28,15,24,0.14) 56%, rgba(28,15,24,0.06) 100%), linear-gradient(180deg, rgba(28,15,24,0.52) 0%, rgba(28,15,24,0) 20%, rgba(28,15,24,0) 80%, rgba(24,12,20,0.62) 100%)',
        }}
      />

      {/* Warm golden sunlight bloom from the upper-right bistro windows */}
      <div
        className="absolute -top-24 right-[8%] w-[520px] h-[420px] rounded-full blur-3xl opacity-25"
        style={{
          background: 'radial-gradient(circle, rgba(254,230,138,0.85) 0%, rgba(247,186,85,0) 70%)',
        }}
      />

      {/* Floating warm sunlit dust motes */}
      {WARM_MOTES.map((mote, idx) => (
        <span
          key={idx}
          className="absolute rounded-full bg-[#FEF3C7] menu-mote-float"
          style={{
            left: mote.left,
            top: mote.top,
            width: `${mote.size}px`,
            height: `${mote.size}px`,
            opacity: mote.opacity,
            boxShadow: '0 0 10px rgba(253, 230, 138, 0.75)',
            animationDelay: mote.delay,
            animationDuration: mote.duration,
          }}
        />
      ))}
    </div>
  );
};
