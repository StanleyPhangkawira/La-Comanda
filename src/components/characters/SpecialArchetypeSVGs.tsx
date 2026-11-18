import React, { useId } from 'react';
import { EYE_INK, SHADOW_INK } from './characterPalettes';

/**
 * Detailed lineless 2.5D overlays for reworked Special Archetypes & Couple outfits,
 * plus the standalone draggable Bistro Stylist NPC (no patience bar).
 */

export const WriterFrontTorsoDetails: React.FC = () => (
  <g>
    {/* Chunky knit cardigan front + ribbed scarf drape + fountain pen in pocket */}
    <rect x="-13" y="-4.5" width="7" height="17.5" rx="3" fill="#2A5B4B" fillOpacity="0.48" />
    <rect x="6" y="-4.5" width="7" height="17.5" rx="3" fill="#2A5B4B" fillOpacity="0.48" />
    {/* Soft Cream Turtleneck Under-Layer */}
    <rect x="-5.5" y="-5" width="11" height="17.5" rx="2.5" fill="#FBF5E9" />
    {/* Cozy Striped Knit Scarf Loop & Hanging Tail */}
    <path
      d="M -7.5 -5.5 Q 0 -1.5 7.5 -5.5 L 6.5 -1.2 Q 0 2.5 -6.5 -1.2 Z"
      fill="#C2410C"
    />
    <rect x="1.8" y="-1.5" width="4.8" height="10.5" rx="2" fill="#EA580C" />
    <rect x="1.8" y="4.5" width="4.8" height="1.8" rx="0.8" fill="#FDE68A" />
    {/* Moleskine Pocket Notebook & Gold Fountain Pen */}
    <rect x="-10" y="3.2" width="5.2" height="6.8" rx="1.2" fill="#3B2F2F" />
    <rect x="-9.4" y="3.8" width="4" height="5.4" rx="0.8" fill="#574747" />
    <rect x="-7.4" y="0.5" width="1.7" height="4.8" rx="0.7" fill="#FACC15" />
  </g>
);

export const WriterSideTorsoDetails: React.FC = () => (
  <g>
    {/* Knit cardigan flap + warm cream turtleneck + scarf tail + pen */}
    <rect x="3" y="-4.5" width="7.2" height="16.5" rx="2.5" fill="#FBF5E9" />
    <path d="M -2 -4.5 Q 5 0.5 10.5 -3 L 9.5 1.8 Q 4 4.5 -2 0.2 Z" fill="#C2410C" />
    <rect x="4" y="0" width="4.5" height="9.2" rx="1.8" fill="#EA580C" />
    <rect x="4" y="5.5" width="4.5" height="1.6" rx="0.7" fill="#FDE68A" />
    <rect x="-3.5" y="4.2" width="4.8" height="6" rx="1.1" fill="#3B2F2F" />
    <rect x="-1.5" y="1.6" width="1.6" height="4.2" rx="0.6" fill="#FACC15" />
  </g>
);

export const WriterFrontHeadAccessory: React.FC<{ hairTop: string }> = ({ hairTop }) => (
  <g>
    {/* Subtle messy curls peeking beneath knit beanie */}
    <rect x="-13.6" y="-8" width="4.5" height="5.5" rx="2.2" fill={hairTop} />
    <rect x="9.1" y="-8" width="4.5" height="5.5" rx="2.2" fill={hairTop} />
    {/* Mustard-Ochre Ribbed Knit Beanie Crown + Folded Cuff + Pom */}
    <ellipse cx="0" cy="-21.5" rx="4.6" ry="3.8" fill="#FEF3C7" />
    <rect x="-13.8" y="-20" width="27.6" height="12" rx="6" fill="#D97706" />
    <rect x="-12.5" y="-19.5" width="25" height="7" rx="4" fill="#F59E0B" />
    {/* Knit Rib Grooves */}
    <line x1="-6" y1="-19" x2="-7" y2="-12" stroke="#B45309" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
    <line x1="0" y1="-19.5" x2="0" y2="-12" stroke="#B45309" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
    <line x1="6" y1="-19" x2="7" y2="-12" stroke="#B45309" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
    {/* Thick Folded Beanie Cuff */}
    <rect x="-15" y="-12.2" width="30" height="5.8" rx="2.8" fill="#B45309" />
    <rect x="-15" y="-12.8" width="30" height="4.2" rx="2.1" fill="#FBBF24" fillOpacity="0.88" />
    {/* Round Tortoiseshell Writer Spectacles */}
    <circle cx="-5.5" cy="-1.2" r="4.3" fill="#FFFBEB" fillOpacity="0.18" stroke="#451A03" strokeWidth="1.7" />
    <circle cx="5.5" cy="-1.2" r="4.3" fill="#FFFBEB" fillOpacity="0.18" stroke="#451A03" strokeWidth="1.7" />
    <line x1="-1.2" y1="-1.2" x2="1.2" y2="-1.2" stroke="#451A03" strokeWidth="1.7" />
    <line x1="-7.6" y1="-3.2" x2="-6.2" y2="-1.8" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" opacity="0.65" />
    <line x1="3.4" y1="-3.2" x2="4.8" y2="-1.8" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" opacity="0.65" />
  </g>
);

export const WriterSideHeadAccessory: React.FC<{ hairFront: string }> = ({ hairFront }) => (
  <g>
    <rect x="-13.4" y="-8.5" width="6.5" height="9" rx="3" fill={hairFront} />
    <circle cx="-1.8" cy="-21.5" r="4" fill="#FEF3C7" />
    <rect x="-13.2" y="-19.8" width="24.5" height="11.5" rx="5.5" fill="#D97706" />
    <rect x="-11.5" y="-19.2" width="21" height="6.5" rx="3.5" fill="#F59E0B" />
    <line x1="-4" y1="-19" x2="-5" y2="-12" stroke="#B45309" strokeWidth="1.3" opacity="0.55" />
    <line x1="3" y1="-19" x2="3.8" y2="-12" stroke="#B45309" strokeWidth="1.3" opacity="0.55" />
    <rect x="-14.2" y="-12.2" width="26.5" height="5.4" rx="2.6" fill="#B45309" />
    <rect x="-14.2" y="-12.8" width="26.5" height="3.8" rx="1.9" fill="#FBBF24" fillOpacity="0.88" />
    {/* Tortoiseshell Round Frame + Temple Arm */}
    <circle cx="6.1" cy="-1.2" r="4.1" fill="#FFFBEB" fillOpacity="0.18" stroke="#451A03" strokeWidth="1.6" />
    <line x1="-10" y1="-2.2" x2="2" y2="-1.2" stroke="#451A03" strokeWidth="1.5" />
  </g>
);

export const NerdFrontTorsoDetails: React.FC = () => (
  <g>
    {/* Crisp White Shirt V + Sweater Vest + Diamond Argyle + Bowtie + Pocket Protector */}
    <path d="M -6.8 -4.8 L 0 5.5 L 6.8 -4.8 Z" fill="#FFFDF7" />
    {/* Sweater Vest V-Neck Trim */}
    <path d="M -8.2 -4.8 L 0 7.2 L 8.2 -4.8" fill="none" stroke="#1E1B4B" strokeWidth="2.1" strokeLinecap="round" />
    {/* Argyle Diamond Accent */}
    <polygon points="0,7.5 3.6,11.5 0,15.5 -3.6,11.5" fill="#818CF8" fillOpacity="0.65" />
    {/* Crimson Preppy Bowtie */}
    <polygon points="0,-1.8 -5,-4.4 -5,0.8" fill="#E11D48" />
    <polygon points="0,-1.8 5,-4.4 5,0.8" fill="#F43F5E" />
    <circle cx="0" cy="-1.8" r="1.6" fill="#9F1239" />
    {/* Pocket Protector with Twin Pens */}
    <rect x="4.6" y="4.5" width="5.6" height="6.2" rx="1.2" fill="#E0F2FE" />
    <rect x="5.4" y="1.8" width="1.5" height="4" rx="0.6" fill="#0284C7" />
    <rect x="7.8" y="2.2" width="1.5" height="3.6" rx="0.6" fill="#E11D48" />
  </g>
);

export const NerdSideTorsoDetails: React.FC = () => (
  <g>
    <path d="M 3.5 -4.5 L 10.5 1.5 L 5 6.5 Z" fill="#FFFDF7" />
    <path d="M 2.5 -4.2 L 10.5 2 L 6.2 7.2" fill="none" stroke="#1E1B4B" strokeWidth="1.9" strokeLinecap="round" />
    {/* Side Bowtie */}
    <polygon points="9.2,-1.6 12.6,-3.6 12.6,0.4" fill="#E11D48" />
    <circle cx="8.8" cy="-1.6" r="1.5" fill="#9F1239" />
    {/* Pocket Protector & Pen */}
    <rect x="-1.5" y="4.6" width="5.2" height="5.8" rx="1.1" fill="#E0F2FE" />
    <rect x="-0.2" y="2" width="1.5" height="3.8" rx="0.6" fill="#0284C7" />
  </g>
);

export const NerdFrontHeadAccessory: React.FC<{ hairTop: string; hairFront: string; hairHighlight: string }> = ({
  hairTop,
  hairFront,
  hairHighlight,
}) => (
  <g>
    {/* Side-Parted Hair with Expressive Cowlick */}
    <rect x="-13.8" y="-15.5" width="27.6" height="9" rx="4.2" fill={hairFront} />
    <rect x="-13.2" y="-16" width="26.4" height="7" rx="3.8" fill={hairTop} />
    <path d="M -2 -16 Q 1 -22 5.5 -17.5 Q 2.5 -16.5 1.5 -15 Z" fill={hairTop} />
    <rect x="-9" y="-14.2" width="14" height="2" rx="1" fill={hairHighlight} />
    {/* Bold Dark Acetate Square Horn-Rimmed Spectacles */}
    <rect x="-10.6" y="-5.6" width="8.8" height="7.6" rx="2.2" fill="#E0F2FE" fillOpacity="0.24" stroke="#1E293B" strokeWidth="2" />
    <rect x="1.8" y="-5.6" width="8.8" height="7.6" rx="2.2" fill="#E0F2FE" fillOpacity="0.24" stroke="#1E293B" strokeWidth="2" />
    <rect x="-1.8" y="-3.2" width="3.6" height="2" rx="0.8" fill="#1E293B" />
    <line x1="-9" y1="-4" x2="-6.5" y2="-1.5" stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" opacity="0.72" />
    <line x1="3.4" y1="-4" x2="5.9" y2="-1.5" stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" opacity="0.72" />
  </g>
);

export const NerdSideHeadAccessory: React.FC<{ hairTop: string; hairFront: string }> = ({ hairTop, hairFront }) => (
  <g>
    <rect x="-13" y="-15" width="23" height="8.5" rx="4" fill={hairFront} />
    <rect x="-12" y="-15.5" width="21" height="6.8" rx="3.5" fill={hairTop} />
    <path d="M 0 -15.5 Q 3.5 -21.5 7.5 -16.8 Q 4.5 -15.8 3.5 -14.5 Z" fill={hairTop} />
    {/* Bold Square Frame Profile + Temple Arm */}
    <rect x="2.2" y="-5.6" width="8.2" height="7.4" rx="2.1" fill="#E0F2FE" fillOpacity="0.24" stroke="#1E293B" strokeWidth="1.9" />
    <line x1="-10" y1="-2.4" x2="2.2" y2="-2.4" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
    <line x1="3.8" y1="-4" x2="6.2" y2="-1.6" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" opacity="0.72" />
  </g>
);

export const ArtistFrontTorsoDetails: React.FC = () => (
  <g>
    {/* Breton Marinière Stripes Peeking Above Paint-Splattered Canvas Painter Smock */}
    <rect x="-9" y="-3" width="18" height="2.2" rx="1" fill="#1E293B" fillOpacity="0.45" />
    {/* Smock Bib & Straps */}
    <rect x="-8.5" y="0" width="17" height="14.5" rx="3.2" fill="#FBF5E9" />
    <rect x="-8.5" y="0" width="17" height="3.2" rx="1.4" fill="#EADBC0" />
    <rect x="-8" y="-4.5" width="3.2" height="6" rx="1.2" fill="#EADBC0" />
    <rect x="4.8" y="-4.5" width="3.2" height="6" rx="1.2" fill="#EADBC0" />
    {/* Crimson Silk Neckerchief Knot */}
    <path d="M -5.5 -4.5 L 0 2 L 5.5 -4.5 Z" fill="#E11D48" />
    <circle cx="0" cy="1.2" r="2.1" fill="#BE123C" />
    {/* Playful Painter's Palette Dabs on Smock */}
    <circle cx="-4.2" cy="6.2" r="1.6" fill="#3B82F6" />
    <circle cx="3.8" cy="9.5" r="1.8" fill="#F59E0B" />
    <circle cx="-1.5" cy="11.2" r="1.4" fill="#EC4899" />
    {/* Wooden Brush Peeking From Pocket */}
    <rect x="3.5" y="2.2" width="1.9" height="6.2" rx="0.8" transform="rotate(14 4.4 5)" fill="#78350F" />
    <ellipse cx="5.2" cy="1.8" rx="1.5" ry="2" fill="#38BDF8" />
  </g>
);

export const ArtistSideTorsoDetails: React.FC = () => (
  <g>
    <rect x="-3" y="0" width="12.5" height="14" rx="2.8" fill="#FBF5E9" />
    <rect x="2" y="-4.5" width="3.2" height="5.5" rx="1.1" fill="#EADBC0" />
    <path d="M 2 -4.2 L 9.5 1 L 4.5 4.2 Z" fill="#E11D48" />
    <circle cx="1.2" cy="6.4" r="1.5" fill="#3B82F6" />
    <circle cx="5.8" cy="10.2" r="1.6" fill="#F59E0B" />
    <rect x="4.2" y="1.5" width="1.8" height="5.6" rx="0.7" transform="rotate(12 5 4)" fill="#78350F" />
    <ellipse cx="5.6" cy="1.1" rx="1.4" ry="1.8" fill="#38BDF8" />
  </g>
);

export const ArtistFrontHeadAccessory: React.FC<{ hairTop: string; hairFront: string }> = ({
  hairTop,
  hairFront,
}) => (
  <g>
    {/* Wavy Auburn Side Sweeps */}
    <rect x="-14.4" y="-9.5" width="4.5" height="10" rx="2.2" fill={hairFront} />
    <rect x="9.9" y="-9.5" width="4.5" height="10" rx="2.2" fill={hairFront} />
    <rect x="-13.5" y="-11.5" width="27" height="5.5" rx="2.6" fill={hairTop} />
    {/* Tilted Classic Parisian Crimson Velvet Beret */}
    <g transform="rotate(-8 0 -13)">
      <rect x="-14" y="-12.5" width="28" height="4" rx="2" fill="#7F1D1D" />
      <ellipse cx="1" cy="-14.5" rx="17" ry="6.8" fill="#B91C1C" />
      <ellipse cx="1.5" cy="-16.2" rx="15.8" ry="5.6" fill="#EF4444" />
      <ellipse cx="-2" cy="-17.8" rx="7.5" ry="2.2" fill="#FCA5A5" fillOpacity="0.45" />
      <rect x="-0.5" y="-23.2" width="3.4" height="3.2" rx="1.4" fill="#991B1B" />
    </g>
  </g>
);

export const ArtistSideHeadAccessory: React.FC<{ hairTop: string; hairFront: string }> = ({
  hairTop,
  hairFront,
}) => (
  <g>
    <rect x="-13.6" y="-11" width="10.5" height="13" rx="4.5" fill={hairFront} />
    <rect x="-12.5" y="-11.5" width="14" height="5" rx="2.5" fill={hairTop} />
    <g transform="rotate(-9 0 -13)">
      <ellipse cx="-1" cy="-14" rx="16" ry="6.2" fill="#B91C1C" />
      <ellipse cx="-1.5" cy="-15.6" rx="14.8" ry="5" fill="#EF4444" />
      <ellipse cx="-4" cy="-17" rx="6.8" ry="2" fill="#FCA5A5" fillOpacity="0.45" />
      <rect x="-2.8" y="-22" width="3.2" height="3" rx="1.3" fill="#991B1B" />
    </g>
  </g>
);

/**
 * Date-Night Couple Silhouettes (Man & Woman Pair)
 */
export const CoupleFrontDetails: React.FC<{ gender: 'man' | 'woman' }> = ({ gender }) =>
  gender === 'man' ? (
    <g>
      <path d="M -5.5 -4.5 L 0 3.2 L 5.5 -4.5 Z" fill="#FFFDF7" />
      <path d="M -2.2 -1 L 2.2 -1 L 2.6 8.5 L 0 11.5 L -2.6 8.5 Z" fill="#BE123C" />
      <rect x="4.5" y="3.5" width="4.4" height="2" rx="0.8" fill="#FDE68A" />
    </g>
  ) : (
    <g>
      {/* Draped Evening Sweetheart Trim + Gold Pendant */}
      <path d="M -7.5 -4.5 Q 0 3 7.5 -4.5 L 5 -4.5 Q 0 0 -5 -4.5 Z" fill="#FDE68A" />
      <circle cx="0" cy="2.6" r="1.8" fill="#FACC15" />
      <circle cx="0" cy="2.6" r="0.8" fill="#FFFBEB" />
    </g>
  );

export const CoupleSideDetails: React.FC<{ gender: 'man' | 'woman' }> = ({ gender }) =>
  gender === 'man' ? (
    <g>
      <path d="M 3 -4 L 10 1.5 L 5 6 Z" fill="#FFFDF7" />
      <path d="M 5.5 -1 L 9.2 5 L 7 10.5 L 4.5 5 Z" fill="#BE123C" />
    </g>
  ) : (
    <g>
      <path d="M 2.5 -4 Q 7 2 10.2 -1.5 L 8.5 1 Q 5.5 3.5 1.8 -1.5 Z" fill="#FDE68A" />
      <circle cx="7.2" cy="3.2" r="1.6" fill="#FACC15" />
    </g>
  );

export const CoupleHeadHair: React.FC<{
  gender: 'man' | 'woman';
  facing: 'front' | 'side';
  hairTop: string;
  hairFront: string;
  hairHighlight: string;
}> = ({ gender, facing, hairTop, hairFront, hairHighlight }) => {
  if (facing === 'front') {
    return gender === 'man' ? (
      <g>
        {/* Clean Tapered Evening Sweep */}
        <rect x="-13.5" y="-15.5" width="27" height="8.5" rx="4" fill={hairFront} />
        <rect x="-11.5" y="-17.5" width="22" height="6" rx="3" fill={hairTop} />
        <rect x="-8" y="-16" width="12" height="2" rx="1" fill={hairHighlight} />
      </g>
    ) : (
      <g>
        {/* Soft Layered Shoulder-Length Hair + Pearl Studs */}
        <rect x="-15.4" y="-12" width="4.6" height="17.5" rx="2.2" fill={hairFront} />
        <rect x="10.8" y="-12" width="4.6" height="17.5" rx="2.2" fill={hairFront} />
        <rect x="-14" y="-16" width="28" height="9.2" rx="4.5" fill={hairTop} />
        <rect x="-8" y="-14.5" width="14" height="2" rx="1" fill={hairHighlight} />
        <circle cx="-13.5" cy="3.5" r="1.5" fill="#FDE68A" />
        <circle cx="13.5" cy="3.5" r="1.5" fill="#FDE68A" />
      </g>
    );
  }
  return gender === 'man' ? (
    <g>
      <rect x="-13" y="-15" width="23.5" height="8" rx="3.8" fill={hairFront} />
      <rect x="-9" y="-17" width="18" height="5.2" rx="2.6" fill={hairTop} />
      <rect x="-13" y="-10" width="4.5" height="10" rx="2" fill={hairFront} />
    </g>
  ) : (
    <g>
      <rect x="-15" y="-14" width="11.5" height="20.5" rx="5.2" fill={hairFront} />
      <rect x="-13.5" y="-15" width="23" height="8.2" rx="4" fill={hairTop} />
      <circle cx="-11.2" cy="4.4" r="1.6" fill="#FDE68A" />
    </g>
  );
};

/**
 * Draggable Bistro Stylist NPC (Stands beside bottom-left plant near door; NO patience bar).
 * Supports 4-directional facings ('down' | 'up' | 'left' | 'right'), a waving idle ready pose,
 * and working pose while orbiting/teleporting around a table.
 */
export const BistroStylistSVG: React.FC<{
  x: number;
  y: number;
  scale?: number;
  facing?: 'down' | 'up' | 'left' | 'right';
  isWaving?: boolean;
  isWorking?: boolean;
  isCelebrating?: boolean;
  isHovered?: boolean;
  isDragging?: boolean;
  highlightUnlock?: boolean;
  onPointerDown?: (e: React.PointerEvent) => void;
}> = ({
  x,
  y,
  scale = 1.24,
  facing = 'down',
  isWaving = false,
  isWorking = false,
  isCelebrating = false,
  isHovered = false,
  isDragging = false,
  highlightUnlock = false,
  onPointerDown,
}) => {
  const shadowId = `stylist-shadow-${useId().replace(/:/g, '')}`;
  const isSide = facing === 'left' || facing === 'right';
  const dirSign = facing === 'left' ? -1 : 1;

  const renderTray = (tx: number, ty: number) => (
    <g transform={`translate(${tx}, ${ty})`}>
      <ellipse cx="0" cy="4.2" rx="11.5" ry="4.2" fill="#92400E" />
      <ellipse cx="0" cy="2.6" rx="11.5" ry="4.2" fill="#FACC15" />
      <ellipse cx="0" cy="2.4" rx="8.6" ry="2.8" fill="#FEF08A" />
      {/* Folded Crimson Velvet & Linen Cloth */}
      <rect x="-7.5" y="-1" width="6.5" height="4" rx="1.4" fill="#E11D48" />
      <rect x="-6.5" y="-2.2" width="4.8" height="2.4" rx="1" fill="#FFFDF7" />
      {/* Glowing Beeswax Candle */}
      <rect x="1.2" y="-8.5" width="4.4" height="10.5" rx="1.6" fill="#FFFBEB" />
      <rect x="1.2" y="-8.5" width="4.4" height="3" rx="1.2" fill="#FEF3C7" />
      <g className="animate-spark-flicker">
        <circle cx="3.4" cy="-12" r="5.5" fill="#FDE047" fillOpacity="0.34" />
        <path d="M 3.4 -9.5 C 1.6 -9.5 1.6 -12.6 3.4 -14.2 C 5.2 -12.6 5.2 -9.5 3.4 -9.5 Z" fill="#F97316" />
        <circle cx="3.4" cy="-11.2" r="1.1" fill="#FEF9C3" />
      </g>
    </g>
  );

  const bodyAnimClass = isCelebrating
    ? 'animate-stylist-proud-jump'
    : isWorking
      ? 'animate-server-clean-body'
      : 'animate-voxel-bob';

  return (
    <g
      transform={`translate(${x}, ${y}) scale(${scale})`}
      onPointerDown={onPointerDown}
      className={onPointerDown ? 'cursor-grab active:cursor-grabbing' : ''}
      opacity={isDragging ? 0.42 : 1}
    >
      <defs>
        <radialGradient id={shadowId} cx="42%" cy="42%" r="60%">
          <stop offset="0%" stopColor={SHADOW_INK} stopOpacity="0.34" />
          <stop offset="65%" stopColor={SHADOW_INK} stopOpacity="0.14" />
          <stop offset="100%" stopColor={SHADOW_INK} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Optional Hover / Unlock / Ready / Celebration Golden Glow */}
      {(highlightUnlock || isHovered || isWaving || isCelebrating) && (
        <g
          className={isWaving && !highlightUnlock && !isHovered ? 'animate-station-ready' : ''}
          pointerEvents="none"
        >
          <ellipse
            cx="0"
            cy="14"
            rx={highlightUnlock || isHovered || isCelebrating ? 34 : 30}
            ry={highlightUnlock || isHovered || isCelebrating ? 16 : 14}
            fill="url(#stationGoldenOuterGrad)"
          />
          <ellipse
            cx="0"
            cy="14"
            rx={highlightUnlock || isHovered || isCelebrating ? 26 : 22}
            ry={highlightUnlock || isHovered || isCelebrating ? 11.5 : 9.5}
            fill="url(#stationGoldenGlowGrad)"
          />
        </g>
      )}

      {/* Ground Shadow */}
      <ellipse cx="3" cy="24.5" rx="20" ry="7.4" fill={`url(#${shadowId})`} pointerEvents="none" />

      <g className={bodyAnimClass}>
        {facing === 'up' && (
          <g>
            {/* Shoes (Back View) */}
            <rect x="-10" y="15.5" width="8" height="7" rx="2.5" fill="#5C2D24" />
            <rect x="2" y="15.5" width="8" height="7" rx="2.5" fill="#5C2D24" />

            {/* Right Arm + Candle Tray Peeking Ahead */}
            <g transform="translate(13, -1)">
              <rect x="-2" y="-2" width="6.2" height="12" rx="2.6" fill="#C26D53" />
              {renderTray(5, -2)}
            </g>

            {/* Back of Terracotta Linen Blouse + Tied Cream Apron Bow */}
            <rect x="-13" y="-4" width="26" height="21" rx="5.8" fill="#9E4735" />
            <rect x="-13" y="-4.5" width="26" height="17" rx="5.8" fill="#C26D53" />
            <rect x="-11" y="1" width="22" height="3.5" rx="1.6" fill="#FFFDF7" />
            {/* Apron Waist Bow */}
            <polygon points="0,3 -6.5,0 -6.5,6" fill="#FFFDF7" />
            <polygon points="0,3 6.5,0 6.5,6" fill="#FFFDF7" />
            <path d="M -2 4 L -5 12 M 2 4 L 5 12" stroke="#EADBC0" strokeWidth="2.4" strokeLinecap="round" />

            {/* Left Working Arm */}
            <rect x="-17.5" y="-2" width="6" height="12.5" rx="2.6" fill="#C26D53" />
            <rect x="-17" y="9" width="5" height="4.4" rx="1.8" fill="#FFE2CC" />

            {/* Head Back View + Chestnut Hair & Low/Top Chignon Bun + Gold Pin */}
            <g transform="translate(0, -18.5)">
              <rect x="-13" y="-13" width="26" height="24" rx="7" fill="#5D3127" />
              <rect x="-12" y="-13" width="24" height="19" rx="6.5" fill="#6D392E" />
              <ellipse cx="0" cy="-4" rx="8" ry="6" fill="#7D4337" fillOpacity="0.45" />
              <circle cx="0" cy="-18.5" r="6.8" fill="#5D3127" />
              <circle cx="0" cy="-19.2" r="5" fill="#7D4337" />
              <line x1="-8" y1="-20.5" x2="8" y2="-16.5" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" />
            </g>
          </g>
        )}

        {isSide && (
          <g transform={`scale(${dirSign}, 1)`}>
            {/* Profile Legs & Shoes */}
            <rect x="-6.5" y="15.5" width="8.5" height="7" rx="2.5" fill="#5C2D24" />
            <rect x="-1.5" y="15.5" width="9" height="7" rx="2.5" fill="#72362B" />
            <rect x="-1.5" y="14.5" width="9" height="4.8" rx="2.2" fill="#8D4539" />

            {/* Side Torso & Cream Apron */}
            <rect x="-9.5" y="-4" width="19" height="21" rx="5.5" fill="#9E4735" />
            <rect x="-9.5" y="-4.5" width="19" height="17" rx="5.5" fill="#C26D53" />
            <rect x="-8.5" y="-5" width="17" height="11" rx="4.8" fill="#E08B70" />
            {/* Side Apron Panel + Gold Belt */}
            <rect x="0.5" y="0.5" width="9.5" height="16" rx="3" fill="#FFFDF7" />
            <rect x="-9.2" y="1" width="19.5" height="2.8" rx="1.4" fill="#D97706" />
            <rect x="3" y="0.8" width="3.5" height="3.2" rx="1" fill="#FACC15" />

            {/* Side Head Rig Facing +X */}
            <g transform="translate(0, -18.5)">
              <rect x="-10.5" y="-12" width="21" height="23" rx="6" fill="#DC9F77" />
              <rect x="-10" y="-12.5" width="20.5" height="19.5" rx="6" fill="#F3C19D" />
              <rect x="-9" y="-13" width="19.5" height="15" rx="5.5" fill="#FFE2CC" />
              {/* Hair Sweep + Back Chignon Bun w/ Gold Pin */}
              <circle cx="-11.5" cy="-12" r="5.8" fill="#5D3127" />
              <circle cx="-12" cy="-12.6" r="4.2" fill="#7D4337" />
              <line x1="-16" y1="-17" x2="-6" y2="-7.5" stroke="#FACC15" strokeWidth="1.8" strokeLinecap="round" />
              <rect x="-11.5" y="-15" width="22" height="8" rx="4" fill="#6D392E" />
              <rect x="-12" y="-10" width="9" height="13" rx="3.2" fill="#5D3127" />
              {/* Profile Ear & Gold Hoop */}
              <rect x="-4.5" y="-1" width="3.6" height="5.4" rx="1.6" fill="#F3C19D" />
              <circle cx="-2.8" cy="4.8" r="1.5" fill="#FACC15" />
              {/* Sparkling Front Eye & Rosy Cheek */}
              <ellipse cx="4.2" cy="3.2" rx="2.2" ry="1.3" fill="#F28482" opacity="0.72" />
              <g className="animate-voxel-blink">
                <rect x="4.5" y="-3" width="3.4" height="4.8" rx="1.4" fill={EYE_INK} />
                <circle cx="6.6" cy="-1.7" r="0.95" fill="#FFFFFF" />
              </g>
              <path d="M 6 5 Q 8.5 6.8 10 5" fill="none" stroke={EYE_INK} strokeWidth="1.7" strokeLinecap="round" />
            </g>

            {/* Front Arm Extended Holding Candle Tray */}
            <g transform="translate(6, 1)">
              <rect x="-2" y="-3" width="9.5" height="7" rx="3" fill="#E08B70" />
              <rect x="5" y="-2.5" width="5.2" height="4.8" rx="2" fill="#FFE2CC" />
              {renderTray(14, -3)}
            </g>
          </g>
        )}

        {facing === 'down' && (
          <g>
            {/* Shoes */}
            <rect x="-10" y="15.5" width="8" height="7" rx="2.5" fill="#5C2D24" />
            <rect x="-10" y="14.5" width="8" height="5" rx="2.2" fill="#8D4539" />
            <rect x="2" y="15.5" width="8" height="7" rx="2.5" fill="#5C2D24" />
            <rect x="2" y="14.5" width="8" height="5" rx="2.2" fill="#8D4539" />

            {/* Resting Left Arm (when neither waving nor celebrating) */}
            {!isWaving && !isCelebrating && (
              <g>
                <rect x="-18" y="-2" width="6.4" height="13.5" rx="2.8" fill="#C26D53" />
                <rect x="-18" y="-2.5" width="6.4" height="9.5" rx="2.8" fill="#E08B70" />
                <rect x="-17.5" y="10" width="5.2" height="4.8" rx="2" fill="#FFE2CC" />
              </g>
            )}

            {/* Terracotta Linen Blouse + Cream Bistro Stylist Apron Dress */}
            <rect x="-13" y="-4" width="26" height="21" rx="5.8" fill="#9E4735" />
            <rect x="-13" y="-4.5" width="26" height="17.5" rx="5.8" fill="#C26D53" />
            <rect x="-13" y="-5" width="26" height="12" rx="5.2" fill="#E08B70" />
            {/* Stylized Cream Runner Apron */}
            <rect x="-9" y="0.5" width="18" height="16" rx="3.4" fill="#EADBC0" />
            <rect x="-9" y="0.5" width="18" height="13.5" rx="3.4" fill="#FFFDF7" />
            <rect x="-12.5" y="1" width="25" height="2.8" rx="1.4" fill="#D97706" />
            {/* Brass Buckle & Tool Belt Candle Loop */}
            <rect x="-2" y="0.8" width="4" height="3.2" rx="1" fill="#FACC15" />
            <rect x="-6.5" y="7" width="6" height="5.5" rx="1.5" fill="#F5E6CC" />
            <rect x="-4.5" y="4.5" width="2" height="4" rx="0.8" fill="#F59E0B" />

            {/* Head Rig */}
            <g transform="translate(0, -18.5)">
              {/* Side Ears + Tiny Gold Hoops */}
              <rect x="-15" y="-2" width="3.8" height="5.8" rx="1.8" fill="#F3C19D" />
              <rect x="11.2" y="-2" width="3.8" height="5.8" rx="1.8" fill="#F3C19D" />
              <circle cx="-13.6" cy="4.2" r="1.5" fill="#FACC15" />
              <circle cx="13.6" cy="4.2" r="1.5" fill="#FACC15" />

              {/* Head Cube */}
              <rect x="-12.5" y="-12" width="25" height="23" rx="6.2" fill="#DC9F77" />
              <rect x="-12.5" y="-12.5" width="25" height="20" rx="6.2" fill="#F3C19D" />
              <rect x="-12.5" y="-13" width="25" height="16" rx="6" fill="#FFE2CC" />

              {/* Warm Chestnut Hair + Top Chignon Bun with Gold Pin */}
              <circle cx="0" cy="-19.5" r="6.2" fill="#5D3127" />
              <circle cx="0" cy="-20.2" r="4.6" fill="#7D4337" />
              <line x1="-7.5" y1="-21.5" x2="7.5" y2="-17.5" stroke="#FACC15" strokeWidth="1.8" strokeLinecap="round" />
              <rect x="-13.4" y="-15" width="26.8" height="8.5" rx="4.2" fill="#6D392E" />
              <rect x="-14" y="-10" width="4.4" height="12" rx="2" fill="#5D3127" />
              <rect x="9.6" y="-10" width="4.4" height="12" rx="2" fill="#5D3127" />

              {/* Rosy Cheeks, Sparkling / Happy Eyes & Warm Smile */}
              <ellipse cx="-7.5" cy="3.2" rx="2.4" ry="1.4" fill="#F28482" opacity="0.72" />
              <ellipse cx="7.5" cy="3.2" rx="2.4" ry="1.4" fill="#F28482" opacity="0.72" />
              {isCelebrating ? (
                <g>
                  <path
                    d="M -7 -1 Q -5 -3.6 -3 -1"
                    fill="none"
                    stroke={EYE_INK}
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 3 -1 Q 5 -3.6 7 -1"
                    fill="none"
                    stroke={EYE_INK}
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M -4.2 4.4 Q 0 8.8 4.2 4.4 Z"
                    fill="#E11D48"
                    stroke={EYE_INK}
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                  />
                </g>
              ) : (
                <>
                  <g className="animate-voxel-blink">
                    <rect x="-6.8" y="-3" width="3.6" height="4.8" rx="1.5" fill={EYE_INK} />
                    <circle cx="-4.4" cy="-1.7" r="0.95" fill="#FFFFFF" />
                    <rect x="3.2" y="-3" width="3.6" height="4.8" rx="1.5" fill={EYE_INK} />
                    <circle cx="5.6" cy="-1.7" r="0.95" fill="#FFFFFF" />
                  </g>
                  <path d="M -3.4 4.8 Q 0 7.6 3.4 4.8" fill="none" stroke={EYE_INK} strokeWidth="1.8" strokeLinecap="round" />
                </>
              )}
            </g>

            {/* Left Arm — Rendered cleanly alongside head & angled outward so waving never disappears behind her head */}
            {isCelebrating ? (
              <g>
                <g transform="translate(-15, -1) rotate(-32)">
                  <rect x="-4.5" y="-14" width="6.2" height="15" rx="2.8" fill="#E08B70" />
                  <circle cx="-1.4" cy="-16" r="3.4" fill="#FFE2CC" />
                </g>
                <g transform="translate(15, -1) rotate(32)">
                  <rect x="-1.7" y="-14" width="6.2" height="15" rx="2.8" fill="#E08B70" />
                  <circle cx="1.4" cy="-16" r="3.4" fill="#FFE2CC" />
                </g>
                {/* Proud Gold Sparkles Overhead */}
                <g className="animate-spark-flicker">
                  <path d="M -21 -28 L -18 -31 M -23 -23 L -26 -24" stroke="#FDE047" strokeWidth="1.9" strokeLinecap="round" />
                  <path d="M 21 -28 L 18 -31 M 23 -23 L 26 -24" stroke="#FDE047" strokeWidth="1.9" strokeLinecap="round" />
                  <polygon points="0,-46 1.5,-42.2 5.4,-42 2.3,-39.5 3.3,-35.7 0,-38 -3.3,-35.7 -2.3,-39.5 -5.4,-42 -1.5,-42.2" fill="#FDE047" />
                </g>
              </g>
            ) : isWaving ? (
              <g transform="translate(-16.2, -1)">
                <g className="animate-stylist-wave">
                  <rect x="-4.8" y="-14.5" width="6.2" height="15" rx="2.8" fill="#E08B70" />
                  <circle cx="-1.7" cy="-16.5" r="3.4" fill="#FFE2CC" />
                  {/* Subtle Gold Sparkle Motion Accent Near Waving Hand */}
                  <path
                    d="M -7.5 -20 L -5.5 -22.5 M -9 -15.5 L -11.8 -16.5"
                    stroke="#FDE68A"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </g>
              </g>
            ) : null}

            {/* Right Arm Holding Brass Tray with Lit Beeswax Taper Candle */}
            {!isCelebrating && (
              <g transform="translate(13.5, 1)">
                <rect x="-2.5" y="-3" width="7.2" height="11" rx="2.8" fill="#E08B70" />
                <rect x="-1" y="4" width="5.2" height="4.8" rx="2" fill="#FFE2CC" />
                {renderTray(5.5, -1)}
              </g>
            )}
          </g>
        )}
      </g>
    </g>
  );
};
