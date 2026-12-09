import React from 'react';

interface ReadingMenuBookSVGProps {
  /** 'side' for VoxelCustomerSVG (arm/hand holding open menu), 'back' for CustomerBackSpriteSVG */
  variant: 'side' | 'back';
  animDelay?: string;
}

/**
 * 2D paper-doll sprite for a seated customer holding an open bistro menu:
 * burgundy/maroon outer cover, cream inner pages, warm gold/tan horizontal band,
 * and printed menu lines, held in the customer's hand(s) in front of their face.
 */
export const ReadingMenuBookSVG: React.FC<ReadingMenuBookSVGProps> = ({
  variant,
  animDelay,
}) => {
  if (variant === 'back') {
    return (
      <g transform="translate(0, -14)">
        <g className="animate-reading-menu" style={{ animationDelay: animDelay }}>
          {/* Burgundy outer cover */}
          <rect x="-11" y="-11" width="22" height="15" rx="2.6" fill="#82243A" />
          {/* Cream inner pages */}
          <rect x="-9.5" y="-9.5" width="8.5" height="12" rx="1.2" fill="#FFFDF7" />
          <rect x="1" y="-9.5" width="8.5" height="12" rx="1.2" fill="#FFFDF7" />
          {/* Warm gold/tan center spine & horizontal band */}
          <rect x="-1" y="-11" width="2" height="15" fill="#D4A548" />
          <rect x="-9.5" y="-4.5" width="19" height="2" fill="#D4A548" />
        </g>
      </g>
    );
  }

  // 'side' variant: foreshortened 3/4 side-profile open menu tilted toward the customer's
  // downward gaze, tucked at chest height so it never covers the eyes or clips into the 3D table.
  return (
    <g transform="translate(8.4, -4.2) rotate(18) scale(0.84)">
      {/* Inner cream page wedge facing the customer's eyes (-X side) */}
      <path
        d="M -3.4 -7.4 L 0.2 -8.2 L 0.2 6.8 L -3.0 6.2 Z"
        fill="#FFFDF7"
      />
      {/* Subtle page-fold shadow line */}
      <rect x="-1.6" y="-7.6" width="1.1" height="14.2" rx="0.5" fill="#E7DCC8" />
      {/* Burgundy/maroon outer cover facing outward (+X side) */}
      <rect x="-0.4" y="-8.6" width="5.8" height="16.4" rx="1.8" fill="#82243A" />
      {/* Deeper spine bevel along outer edge */}
      <rect x="3.5" y="-8.2" width="1.9" height="15.6" rx="0.9" fill="#65182B" />
      {/* Warm gold/tan decorative band across the cover */}
      <rect x="-0.4" y="-1.6" width="5.8" height="2.2" fill="#D4A548" />
      {/* Small gold emblem dot on upper cover */}
      <rect x="1.2" y="-5.2" width="2.4" height="1.5" rx="0.7" fill="#F3D078" />
    </g>
  );
};
