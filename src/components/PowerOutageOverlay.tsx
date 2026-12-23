import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface PanelScreenAnchor {
  x: number;
  y: number;
  scale: number;
}

interface PowerOutageOverlayProps {
  active: boolean;
  wiringModalOpen: boolean;
  panelAnchor: PanelScreenAnchor | null;
}

/**
 * GPU-composited blackout & cursor-flashlight overlay:
 * Uses a single oversized static radial-gradient mask shifted exclusively via
 * `translate3d(x, y, 0)` (zero 60fps CSS background/gradient repaints on pointermove!).
 */
export const PowerOutageOverlay: React.FC<PowerOutageOverlayProps> = React.memo(({
  active,
  wiringModalOpen,
  panelAnchor,
}) => {
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1280, h: 720 }
  );

  const pointerPosRef = useRef<{ x: number; y: number }>({
    x: typeof window !== 'undefined' ? window.innerWidth * 0.5 : 640,
    y: typeof window !== 'undefined' ? window.innerHeight * 0.5 : 360,
  });

  const flashlightMaskRef = useRef<HTMLDivElement | null>(null);
  const beamGroupRef = useRef<SVGGElement | null>(null);
  const rafPendingRef = useRef(false);

  const beamRadius = Math.max(145, Math.min(235, Math.min(viewport.w, viewport.h) * 0.27));
  const maskSpanPx = Math.max(viewport.w, viewport.h) * 2 + Math.ceil(beamRadius * 2) + 120;
  const maskHalfPx = Math.ceil(maskSpanPx * 0.5);
  const s = panelAnchor?.scale ?? 1;

  const syncBeamDom = () => {
    const { x, y } = pointerPosRef.current;
    const xStr = x.toFixed(1);
    const yStr = y.toFixed(1);
    if (flashlightMaskRef.current) {
      flashlightMaskRef.current.style.transform = `translate3d(${xStr}px, ${yStr}px, 0)`;
    }
    if (beamGroupRef.current) {
      beamGroupRef.current.setAttribute('transform', `translate(${xStr}, ${yStr})`);
    }
  };

  useEffect(() => {
    if (!active) return;
    const handleResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    const updatePointer = (e: PointerEvent) => {
      pointerPosRef.current = { x: e.clientX, y: e.clientY };
      if (!rafPendingRef.current) {
        rafPendingRef.current = true;
        window.requestAnimationFrame(() => {
          rafPendingRef.current = false;
          syncBeamDom();
        });
      }
    };

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('pointermove', updatePointer, { passive: true });
    window.addEventListener('pointerdown', updatePointer, { passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', updatePointer);
      window.removeEventListener('pointerdown', updatePointer);
    };
  }, [active]);

  useLayoutEffect(() => {
    if (active) {
      syncBeamDom();
    }
  }, [active, wiringModalOpen, viewport.w, viewport.h]);

  if (!active) return null;

  const initX = pointerPosRef.current.x;
  const initY = pointerPosRef.current.y;
  const rFixed = beamRadius.toFixed(1);

  return (
    <div
      className="fixed inset-0 z-[25] pointer-events-none select-none overflow-hidden"
      aria-hidden="true"
    >
      {/* Pure GPU-composited blackout mask: static radial gradient translated via translate3d */}
      {wiringModalOpen ? (
        <div className="absolute inset-0 bg-[#020108]/98" />
      ) : (
        <div
          ref={flashlightMaskRef}
          className="absolute top-0 left-0 will-change-transform"
          style={{
            width: `${maskSpanPx}px`,
            height: `${maskSpanPx}px`,
            marginLeft: `-${maskHalfPx}px`,
            marginTop: `-${maskHalfPx}px`,
            transform: `translate3d(${initX.toFixed(1)}px, ${initY.toFixed(1)}px, 0)`,
            background: `radial-gradient(circle ${rFixed}px at 50% 50%, rgba(2,1,8,0) 0%, rgba(2,1,8,0.03) 42%, rgba(2,1,8,0.3) 68%, rgba(2,1,8,0.78) 88%, rgba(2,1,8,0.985) 100%)`,
          }}
        />
      )}

      <svg
        width={viewport.w}
        height={viewport.h}
        viewBox={`0 0 ${viewport.w} ${viewport.h}`}
        className="relative w-full h-full block"
      >
        <defs>
          <radialGradient id="flashlightWarmBeam" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.16" />
            <stop offset="44%" stopColor="#FDE68A" stopOpacity="0.09" />
            <stop offset="76%" stopColor="#F59E0B" stopOpacity="0.03" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="electricCoronaGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.52" />
            <stop offset="35%" stopColor="#38BDF8" stopOpacity="0.26" />
            <stop offset="72%" stopColor="#0284C7" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* LIVE ELECTRIC CURRENT LAYER (Pierces Directly Through The Darkness) */}
        {panelAnchor && (
          <g transform={`translate(${panelAnchor.x.toFixed(1)}, ${panelAnchor.y.toFixed(1)}) scale(${s.toFixed(3)})`}>
            <circle
              cx="-4"
              cy="-20"
              r="64"
              fill="url(#electricCoronaGrad)"
              className="animate-spark-flicker"
            />

            <g>
              <path
                d="M -3 -82 L -3 -46"
                fill="none"
                stroke="#0EA5E9"
                strokeOpacity="0.52"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <path
                d="M -3 -82 L -3 -46"
                fill="none"
                stroke="#7DD3FC"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray="8 10"
                className="animate-electric-flow"
              />
              <path
                d="M -3 -82 L -3 -46"
                fill="none"
                stroke="#FEF08A"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeDasharray="5 16"
                className="animate-electric-flow-fast"
              />
              <path
                d="M -3 10 L -3 34"
                fill="none"
                stroke="#0EA5E9"
                strokeOpacity="0.45"
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              <path
                d="M -3 10 L -3 34"
                fill="none"
                stroke="#7DD3FC"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray="6 10"
                className="animate-electric-flow"
              />
            </g>

            <g className="animate-electric-arc-b">
              <path
                d="M -3 -70 L -16 -62 L -10 -53 L -22 -45"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M -3 -70 L -16 -62 L -10 -53 L -22 -45"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            <g className="animate-electric-arc-a">
              <path
                d="M -21 -26 L -36 -33 L -30 -18 L -46 -11 L -35 0 L -44 10"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="4.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M -21 -26 L -36 -33 L -30 -18 L -46 -11 L -35 0 L -44 10"
                fill="none"
                stroke="#FACC15"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M -21 -26 L -36 -33 L -30 -18 L -46 -11 L -35 0 L -44 10"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M -30 -18 L -43 -25 L -50 -21"
                fill="none"
                stroke="#7DD3FC"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            <g className="animate-electric-arc-c">
              <path
                d="M 12 -36 L 23 -44 L 17 -26 L 27 -17 L 15 -6"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="3.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 12 -36 L 23 -44 L 17 -26 L 27 -17 L 15 -6"
                fill="none"
                stroke="#FEF08A"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 12 -36 L 23 -44 L 17 -26 L 27 -17 L 15 -6"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            <g className="animate-electric-arc-b">
              <path
                d="M -18 4 L -6 -4 L 4 8 L 16 -2"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M -18 4 L -6 -4 L 4 8 L 16 -2"
                fill="none"
                stroke="#FFFDF7"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            <g>
              <circle cx="-4" cy="-31.4" r="5.2" fill="#FB7185" className="animate-spark-flicker" />
              <circle cx="-4" cy="-31.4" r="2.3" fill="#FFF1F2" />
              <path
                d="M -2 -22 L -10 -10 L -3 -10 L -6 1 L 4 -12 L -3 -12 Z"
                fill="#FACC15"
                stroke="#FEF9C3"
                strokeWidth="0.9"
                strokeLinejoin="round"
              />
            </g>

            <g className="animate-spark-flicker">
              <path
                d="M -40 -40 L -38.5 -35 L -33.5 -33.5 L -38.5 -32 L -40 -27 L -41.5 -32 L -46.5 -33.5 L -41.5 -35 Z"
                fill="#FEF08A"
              />
              <path
                d="M 21 -48 L 22.3 -44.5 L 25.8 -43.2 L 22.3 -41.9 L 21 -38.4 L 19.7 -41.9 L 16.2 -43.2 L 19.7 -44.5 Z"
                fill="#7DD3FC"
              />
              <circle cx="-26" cy="14" r="2" fill="#FFFFFF" />
              <circle cx="22" cy="4" r="1.7" fill="#FACC15" />
            </g>

            <rect
              x="-27"
              y="-50"
              width="46"
              height="62"
              rx="10"
              fill="none"
              stroke="#38BDF8"
              strokeOpacity="0.55"
              strokeWidth="1.8"
              strokeDasharray="6 4"
              className="animate-electric-flow"
            />
          </g>
        )}

        {/* CURSOR FLASHLIGHT WARM BEAM & LENS RING (single group transform mutation) */}
        {!wiringModalOpen && (
          <g ref={beamGroupRef} transform={`translate(${initX.toFixed(1)}, ${initY.toFixed(1)})`}>
            <circle cx="0" cy="0" r={beamRadius} fill="url(#flashlightWarmBeam)" />
            <circle
              cx="0"
              cy="0"
              r={beamRadius * 0.62}
              fill="none"
              stroke="#FDE68A"
              strokeOpacity="0.16"
              strokeWidth="1.5"
              strokeDasharray="6 5"
            />
            <circle
              cx="0"
              cy="0"
              r="9"
              fill="none"
              stroke="#FFFBEB"
              strokeOpacity="0.34"
              strokeWidth="1.2"
            />
          </g>
        )}
      </svg>
    </div>
  );
});
