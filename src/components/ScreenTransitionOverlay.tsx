import React from 'react';
import { ServerWorkerSVG } from './VoxelCustomerSVG';

export type ScreenTransitionPhase = 'IDLE' | 'FADING_IN' | 'HOLDING' | 'FADING_OUT';

interface ScreenTransitionOverlayProps {
  phase: ScreenTransitionPhase;
  label?: string;
  showLoader?: boolean;
}

export const ScreenTransitionOverlay: React.FC<ScreenTransitionOverlayProps> = ({
  phase,
  label = 'Heading to the bistro...',
  showLoader = true,
}) => {
  if (phase === 'IDLE') return null;

  const isOpaque = phase === 'FADING_IN' || phase === 'HOLDING';

  return (
    <div
      aria-hidden={!isOpaque}
      className={`fixed inset-0 z-[90] bg-[#0B0609] flex flex-col items-end justify-end p-5 sm:p-8 desktop:p-10 transition-opacity duration-200 ${
        isOpaque ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      {/* Bottom-Right Walking Server & Loading Dock (shown only when entering/exiting shifts) */}
      {showLoader && (
        <div className="flex flex-col items-end gap-2">
          <div className="relative flex flex-col items-center justify-center">
            <div
              aria-hidden="true"
              className="w-24 h-24 rounded-full bg-[#F7BA55]/14 blur-xl absolute -top-2 pointer-events-none"
            />
            <svg viewBox="-64 -62 128 112" className="w-24 h-20 desktop:w-28 desktop:h-24 overflow-visible relative">
              {/* Subtle Bistro Tile Track Beneath Feet */}
              <rect x="-56" y="34" width="112" height="8" rx="4" fill="#2A1824" />
              <rect x="-44" y="35.5" width="16" height="5" rx="2.5" fill="#4B303D" />
              <rect x="-12" y="35.5" width="20" height="5" rx="2.5" fill="#5E3E4D" />
              <rect x="22" y="35.5" width="18" height="5" rx="2.5" fill="#4B303D" />
              <ServerWorkerSVG
                x={0}
                y={0}
                direction="right"
                isMoving={true}
                heldTrays={[]}
                isTakingPhoto={false}
              />
            </svg>
          </div>

          <div className="flex items-center gap-2 text-xs desktop:text-sm font-display font-bold tracking-wide text-[#FDE68A]/90">
            <span>{label}</span>
            <span className="inline-flex gap-1" aria-hidden="true">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F7BA55] animate-pulse" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#F7BA55] animate-pulse [animation-delay:150ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#F7BA55] animate-pulse [animation-delay:300ms]" />
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
