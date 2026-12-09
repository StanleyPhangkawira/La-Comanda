import React from 'react';
import { ReadingMenuBookSVG } from './ReadingMenuBookSVG';

interface CustomerSideArmSVGProps {
  showHappy: boolean;
  isReading: boolean;
  isEating: boolean;
  isCurrentTarget: boolean;
  served: boolean;
  hideReadingMenu: boolean;
  animDelay: string;
  shirtTop: string;
  shirtFront: string;
  skinTop: string;
}

/**
 * Two-layer side-facing front arm + held prop (open menu, fork, happy lift, or wave)
 * for VoxelCustomerSVG. Preserves the outer static translate + inner CSS animation class
 * structure required by the 3D paper-doll SVG layer splitter.
 */
export const CustomerSideArmSVG: React.FC<CustomerSideArmSVGProps> = ({
  showHappy,
  isReading,
  isEating,
  isCurrentTarget,
  served,
  hideReadingMenu,
  animDelay,
  shirtTop,
  shirtFront,
  skinTop,
}) => {
  if (showHappy) {
    return (
      <g transform="translate(2, 0.5)">
        <g className="animate-happy-arm">
          <rect x="-2" y="-3" width="13" height="7.5" rx="3.2" fill={shirtFront} />
          <rect x="-2" y="-3.5" width="13" height="5.5" rx="2.8" fill={shirtTop} />
          <rect x="9.5" y="-2.8" width="5.6" height="5.6" rx="2.4" fill={skinTop} />
        </g>
      </g>
    );
  }

  if (isReading) {
    return (
      <g transform="translate(1.5, 2.5)">
        <g className="animate-reading-menu" style={{ animationDelay: animDelay }}>
          {/* Bent forearm angled gently upward to cradle the menu at chest height */}
          <g transform="rotate(-14)">
            <rect x="-2.2" y="-2.6" width="9.8" height="6.2" rx="2.8" fill={shirtFront} />
            <rect x="-2.2" y="-3.1" width="9.8" height="4.6" rx="2.4" fill={shirtTop} />
          </g>
          {/* Foreshortened 3/4 Open Bistro Menu tilted toward the customer's eyes */}
          {!hideReadingMenu && <ReadingMenuBookSVG variant="side" />}
          {/* Hand wrapping over the menu's outer cover/spine */}
          <rect x="5.4" y="-3.2" width="4.6" height="4.4" rx="2" fill={skinTop} />
        </g>
      </g>
    );
  }

  if (isEating) {
    return (
      <g transform="translate(2, 3.5)">
        <g className="animate-eating-arm" style={{ animationDelay: animDelay }}>
          <rect x="-2" y="-2.5" width="10.5" height="6.5" rx="3" fill={shirtFront} />
          <rect x="-2" y="-3" width="10.5" height="4.8" rx="2.5" fill={shirtTop} />
          <rect x="7" y="-2" width="4.8" height="4.8" rx="2.1" fill={skinTop} />
          {/* Compact Silver Fork Aimed Forward Toward Plate (never overlapping eyes/glasses) */}
          <g transform="translate(10.5, 0.5) rotate(22)">
            <rect x="-1" y="-7.5" width="2" height="7.5" rx="0.9" fill="#CBD5E1" />
            <rect x="-2.2" y="-10.5" width="1.1" height="3.4" rx="0.5" fill="#94A3B8" />
            <rect x="-0.55" y="-10.5" width="1.1" height="3.4" rx="0.5" fill="#94A3B8" />
            <rect x="1.1" y="-10.5" width="1.1" height="3.4" rx="0.5" fill="#94A3B8" />
            <circle cx="0" cy="-10.2" r="2" fill="#E9973E" />
          </g>
        </g>
      </g>
    );
  }

  return (
    <g transform="translate(2, 3.5)">
      <g
        className={isCurrentTarget && !served ? 'animate-voxel-wave' : ''}
        style={{ transformOrigin: '-2px -2px' }}
      >
        <rect
          x="-3"
          y={isCurrentTarget && !served ? -8 : -2}
          width="12.5"
          height="7.5"
          rx="3.2"
          fill={shirtFront}
        />
        <rect
          x="-3"
          y={isCurrentTarget && !served ? -8.5 : -2.5}
          width="12.5"
          height="5.5"
          rx="2.8"
          fill={shirtTop}
        />
        <rect
          x="7.5"
          y={isCurrentTarget && !served ? -7.2 : -1.2}
          width="5.2"
          height="5.2"
          rx="2.2"
          fill={skinTop}
        />
      </g>
    </g>
  );
};
