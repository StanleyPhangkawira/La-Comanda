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

export const PowerOutageOverlay: React.FC<PowerOutageOverlayProps> = ({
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

  const blackoutDivRef = useRef<HTMLDivElement | null>(null);
  const beamGlowRef = useRef<SVGCircleElement | null>(null);
  const beamRingRef = useRef<SVGCircleElement | null>(null);
  const beamCenterRef = useRef<SVGCircleElement | null>(null);
  const rafPendingRef = useRef(false);

  const beamRadius = Math.max(145, Math.min(235, Math.min(viewport.w, viewport.h) * 0.27));
  const s = panelAnchor?.scale ?? 1;

  const buildBlackoutGradient = (x: number, y: number) => {
    const layers: string[] = [];
    if (!wiringModalOpen) {
      const r = beamRadius.toFixed(1);
      const px = x.toFixed(1);
      const py = y.toFixed(1);
      layers.push(
        `radial-gradient(circle ${r}px at ${px}px ${py}px, rgba(2,1,8,0) 0%, rgba(2,1,8,0.03) 42%, rgba(2,1,8,0.3) 68%, rgba(2,1,8,0.78) 88%, rgba(2,1,8,0.985) 100%)`
      );
    }
    if (panelAnchor) {
      const ax = (panelAnchor.x - 4 * s).toFixed(1);
      const ay = (panelAnchor.y - 20 * s).toFixed(1);
      const ar = (68 * s).toFixed(1);
      layers.push(
        `radial-gradient(circle ${ar}px at ${ax}px ${ay}px, rgba(2,1,8,0.08) 0%, rgba(2,1,8,0.28) 38%, rgba(2,1,8,0.72) 72%, rgba(2,1,8,0.985) 100%)`
      );
    }
    if (layers.length === 0) return 'rgba(2, 1, 8, 0.985)';
    if (layers.length === 1) return layers[0];
    return `${layers.join(', ')}`;
  };

  const syncBeamDom = () => {
    const { x, y } = pointerPosRef.current;
    const xStr = x.toFixed(1);
    const yStr = y.toFixed(1);
    if (blackoutDivRef.current) {
      blackoutDivRef.current.style.background = buildBlackoutGradient(x, y);
    }
    if (beamGlowRef.current) {
      beamGlowRef.current.setAttribute('cx', xStr);
      beamGlowRef.current.setAttribute('cy', yStr);
    }
    if (beamRingRef.current) {
      beamRingRef.current.setAttribute('cx', xStr);
      beamRingRef.current.setAttribute('cy', yStr);
    }
    if (beamCenterRef.current) {
      beamCenterRef.current.setAttribute('cx', xStr);
      beamCenterRef.current.setAttribute('cy', yStr);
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

    window.addEventListener('resize', handleResize);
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
  }, [active, wiringModalOpen, viewport.w, viewport.h, panelAnchor?.x, panelAnchor?.y, panelAnchor?.scale]);

  if (!active) return null;

  const initX = pointerPosRef.current.x;
  const initY = pointerPosRef.current.y;

  return (
    <div
      className="fixed inset-0 z-[25] pointer-events-none select-none overflow-hidden"
      aria-hidden="true"
    >
      {/* GPU-composited blackout layer with radial cutouts (zero SVG mask CPU rasterization) */}
      <div
        ref={blackoutDivRef}
        className="absolute inset-0"
        style={{
          background: buildBlackoutGradient(initX, initY),
          backgroundBlendMode: panelAnchor && !wiringModalOpen ? 'darken' : undefined,
        }}
      />
      <svg
        width={viewport.w}
        height={viewport.h}
        viewBox={`0 0 ${viewport.w} ${viewport.h}`}
        className="relative w-full h-full block"
      >
        <defs>
          {/* Warm Tungsten Flashlight Beam Tint */}
          <radialGradient id="flashlightWarmBeam" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.16" />
            <stop offset="44%" stopColor="#FDE68A" stopOpacity="0.09" />
            <stop offset="76%" stopColor="#F59E0B" stopOpacity="0.03" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>

          {/* Electric Current Ambient Corona */}
          <radialGradient id="electricCoronaGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.46" />
            <stop offset="35%" stopColor="#38BDF8" stopOpacity="0.22" />
            <stop offset="72%" stopColor="#0284C7" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* LIVE ELECTRIC CURRENT LAYER (Pierces Directly Through The Darkness) */}
        {panelAnchor && (
          <g transform={`translate(${panelAnchor.x}, ${panelAnchor.y}) scale(${s})`}>
            {/* Subtle Electric Corona Centered on Breaker */}
            <circle
              cx="-4"
              cy="-20"
              r="58"
              fill="url(#electricCoronaGrad)"
              className="animate-spark-flicker"
            />

            {/* Energized Copper Conduit Current Flow (Strictly Along Actual Conduit Pipes y=-82..34) */}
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

              {/* Lower Conduit Live Current */}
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

            {/* Upper Conduit Short-Circuit Snap */}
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

            {/* Primary Left Breaker Terminal Plasma Arc */}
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
              {/* Fork Spark Branch */}
              <path
                d="M -30 -18 L -43 -25 L -50 -21"
                fill="none"
                stroke="#7DD3FC"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Secondary Right Short-Circuit Arc */}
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

            {/* Cross-Latch Snap Arc */}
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

            {/* Glowing Tripped Breaker Diode & Lightning Emblem */}
            <g>
              <circle
                cx="-4"
                cy="-31.4"
                r="5.2"
                fill="#FB7185"
                className="animate-spark-flicker"
              />
              <circle cx="-4" cy="-31.4" r="2.3" fill="#FFF1F2" />
              <path
                d="M -2 -22 L -10 -10 L -3 -10 L -6 1 L 4 -12 L -3 -12 Z"
                fill="#FACC15"
                stroke="#FEF9C3"
                strokeWidth="0.9"
                strokeLinejoin="round"
              />
            </g>

            {/* Crisp Four-Point Electric Spark Motes */}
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

            {/* Subtle Breaker Outline Pulse */}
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

        {/* CURSOR FLASHLIGHT WARM BEAM & LENS RING */}
        {!wiringModalOpen && (
          <g>
            <circle
              ref={beamGlowRef}
              cx={initX}
              cy={initY}
              r={beamRadius}
              fill="url(#flashlightWarmBeam)"
            />
            <circle
              ref={beamRingRef}
              cx={initX}
              cy={initY}
              r={beamRadius * 0.62}
              fill="none"
              stroke="#FDE68A"
              strokeOpacity="0.16"
              strokeWidth="1.5"
              strokeDasharray="6 5"
            />
            <circle
              ref={beamCenterRef}
              cx={initX}
              cy={initY}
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
};
