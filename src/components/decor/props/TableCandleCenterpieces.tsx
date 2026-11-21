import React from 'react';

export interface WorldStylistPalette {
  skirtSide: string;
  skirtMain: string;
  pleatHex: string;
  scallopFill: string;
  topMain: string;
  topInner: string;
  trimGold: string;
  trimAccent: string;
  runnerShadow: string;
  runnerMain: string;
  runnerStripe: string;
  tasselFill: string;
}

export const WORLD_STYLIST_PALETTES: Record<number, WorldStylistPalette> = {
  1: {
    skirtSide: '#9F1239',
    skirtMain: '#BE123C',
    pleatHex: '#E11D48',
    scallopFill: '#FFFDF7',
    topMain: '#D94854',
    topInner: '#F46A6A',
    trimGold: '#FDE68A',
    trimAccent: '#F59E0B',
    runnerShadow: '#E7DAC6',
    runnerMain: '#FFFDF7',
    runnerStripe: '#E07A5F',
    tasselFill: '#FDE68A',
  },
  2: {
    skirtSide: '#172554',
    skirtMain: '#1E3A8A',
    pleatHex: '#1D4ED8',
    scallopFill: '#FDE68A',
    topMain: '#1D4ED8',
    topInner: '#2563EB',
    trimGold: '#FDE68A',
    trimAccent: '#38BDF8',
    runnerShadow: '#D4DBE6',
    runnerMain: '#FFFDF7',
    runnerStripe: '#1E40AF',
    tasselFill: '#FACC15',
  },
  3: {
    skirtSide: '#064E3B',
    skirtMain: '#047857',
    pleatHex: '#059669',
    scallopFill: '#F59E0B',
    topMain: '#047857',
    topInner: '#10B981',
    trimGold: '#FDE68A',
    trimAccent: '#D97706',
    runnerShadow: '#6D1D2E',
    runnerMain: '#9F1239',
    runnerStripe: '#FDE68A',
    tasselFill: '#FDE68A',
  },
  4: {
    skirtSide: '#581C87',
    skirtMain: '#6B21A8',
    pleatHex: '#7E22CE',
    scallopFill: '#FDE047',
    topMain: '#7E22CE',
    topInner: '#9333EA',
    trimGold: '#FDE68A',
    trimAccent: '#F472B6',
    runnerShadow: '#D97706',
    runnerMain: '#FEF3C7',
    runnerStripe: '#C026D3',
    tasselFill: '#FACC15',
  },
  5: {
    skirtSide: '#0F172A',
    skirtMain: '#1E3A8A',
    pleatHex: '#1D4ED8',
    scallopFill: '#E2E8F0',
    topMain: '#1E40AF',
    topInner: '#2563EB',
    trimGold: '#F8FAFC',
    trimAccent: '#38BDF8',
    runnerShadow: '#CBD5E1',
    runnerMain: '#F8FAFC',
    runnerStripe: '#0284C7',
    tasselFill: '#E2E8F0',
  },
  6: {
    skirtSide: '#18181B',
    skirtMain: '#27272A',
    pleatHex: '#3F3F46',
    scallopFill: '#FBBF24',
    topMain: '#334155',
    topInner: '#475569',
    trimGold: '#FDE68A',
    trimAccent: '#14B8A6',
    runnerShadow: '#0F766E',
    runnerMain: '#14B8A6',
    runnerStripe: '#FEF3C7',
    tasselFill: '#FBBF24',
  },
  7: {
    skirtSide: '#14532D',
    skirtMain: '#166534',
    pleatHex: '#15803D',
    scallopFill: '#FCE7F3',
    topMain: '#15803D',
    topInner: '#16A34A',
    trimGold: '#FDE68A',
    trimAccent: '#F9A8D4',
    runnerShadow: '#E5BDCB',
    runnerMain: '#FDF2F8',
    runnerStripe: '#EC4899',
    tasselFill: '#FBCFE8',
  },
  8: {
    skirtSide: '#7F1D1D',
    skirtMain: '#881337',
    pleatHex: '#9F1239',
    scallopFill: '#BE123C',
    topMain: '#BE123C',
    topInner: '#E11D48',
    trimGold: '#FDE68A',
    trimAccent: '#F59E0B',
    runnerShadow: '#EAE0CC',
    runnerMain: '#FFFDF7',
    runnerStripe: '#F59E0B',
    tasselFill: '#FDE68A',
  },
  9: {
    skirtSide: '#7C2D12',
    skirtMain: '#9A3412',
    pleatHex: '#C2410C',
    scallopFill: '#FDE047',
    topMain: '#C2410C',
    topInner: '#EA580C',
    trimGold: '#FDE68A',
    trimAccent: '#FBBF24',
    runnerShadow: '#881337',
    runnerMain: '#BE123C',
    runnerStripe: '#FDE68A',
    tasselFill: '#FBBF24',
  },
  10: {
    skirtSide: '#143627',
    skirtMain: '#1B4D38',
    pleatHex: '#236348',
    scallopFill: '#F5E6D3',
    topMain: '#166534',
    topInner: '#15803D',
    trimGold: '#FDE68A',
    trimAccent: '#EF4444',
    runnerShadow: '#7F1D1D',
    runnerMain: '#B91C1C',
    runnerStripe: '#FFFDF7',
    tasselFill: '#FEF3C7',
  },
  11: {
    skirtSide: '#1E1B4B',
    skirtMain: '#312E81',
    pleatHex: '#3730A3',
    scallopFill: '#E0F2FE',
    topMain: '#3730A3',
    topInner: '#4338CA',
    trimGold: '#E2E8F0',
    trimAccent: '#7DD3FC',
    runnerShadow: '#BAE6FD',
    runnerMain: '#F0F9FF',
    runnerStripe: '#0284C7',
    tasselFill: '#E0F2FE',
  },
  12: {
    skirtSide: '#3B0764',
    skirtMain: '#4C1D95',
    pleatHex: '#5B21B6',
    scallopFill: '#FACC15',
    topMain: '#6D28D9',
    topInner: '#7C3AED',
    trimGold: '#FDE047',
    trimAccent: '#F59E0B',
    runnerShadow: '#DDD6FE',
    runnerMain: '#FFFBEB',
    runnerStripe: '#D97706',
    tasselFill: '#FDE047',
  },
};

export const WorldTableCenterpieceSVG: React.FC<{ worldNumber: number }> = ({ worldNumber: w }) => {
  // W1: Sunlit Clay Terracotta Candle Trio + Wildflowers
  if (w === 1) {
    return (
      <g>
        <ellipse cx="0" cy="-6" rx="26" ry="14" fill="#FDE047" fillOpacity="0.2" className="animate-spark-flicker" />
        <g transform="translate(-5, -1)">
          <ellipse cx="0" cy="4.2" rx="8.5" ry="3.2" fill="#9A3412" />
          <path d="M -6.5 3.5 L -5 -4 L 5 -4 L 6.5 3.5 Z" fill="#C2410C" />
          <ellipse cx="0" cy="-4" rx="5.2" ry="1.9" fill="#EA580C" />
          <rect x="-4.2" y="-11.5" width="2.8" height="7.5" rx="1" fill="#FFFBEB" />
          <rect x="-1.4" y="-14" width="2.8" height="10" rx="1" fill="#FFFDF7" />
          <rect x="1.6" y="-10.5" width="2.8" height="6.5" rx="1" fill="#FFFBEB" />
          <g className="animate-spark-flicker">
            {[{ fx: -2.8, fy: -13.5 }, { fx: 0, fy: -16 }, { fx: 3, fy: -12.5 }].map((fl, i) => (
              <g key={i}>
                <circle cx={fl.fx} cy={fl.fy} r="3" fill="#FDE047" fillOpacity="0.34" />
                <path d={`M ${fl.fx} ${fl.fy + 1.4} C ${fl.fx - 1.4} ${fl.fy + 1.4} ${fl.fx - 1.2} ${fl.fy - 0.8} ${fl.fx} ${fl.fy - 2.2} C ${fl.fx + 1.2} ${fl.fy - 0.8} ${fl.fx + 1.4} ${fl.fy + 1.4} ${fl.fx} ${fl.fy + 1.4} Z`} fill="#F97316" />
              </g>
            ))}
          </g>
        </g>
        <g transform="translate(10, 1)">
          <ellipse cx="0" cy="3.5" rx="4.5" ry="2" fill="#9A3412" />
          <path d="M -3.5 3 L -4 -4 L 4 -4 L 3.5 3 Z" fill="#E07A5F" />
          <line x1="-1" y1="-4" x2="-2.5" y2="-10.5" stroke="#15803D" strokeWidth="1.5" />
          <line x1="1" y1="-4" x2="3" y2="-9" stroke="#16A34A" strokeWidth="1.4" />
          <circle cx="-2.5" cy="-11" r="2.8" fill="#FFFFFF" />
          <circle cx="-2.5" cy="-11" r="1.2" fill="#FACC15" />
          <circle cx="3" cy="-9.5" r="2.6" fill="#E11D48" />
        </g>
      </g>
    );
  }

  // W2: Pierced Moorish Andalusian Lantern + Seville Orange Blossoms
  if (w === 2) {
    return (
      <g>
        <ellipse cx="-2" cy="-7" rx="27" ry="15" fill="#FDE047" fillOpacity="0.24" className="animate-spark-flicker" />
        <g transform="translate(-5, -1)">
          <ellipse cx="0" cy="4.2" rx="8" ry="3" fill="#1E293B" />
          <rect x="-5.5" y="-10" width="11" height="13" rx="2" fill="#1E3A8A" stroke="#FDE68A" strokeWidth="1.2" />
          <rect x="-3.5" y="-8" width="7" height="9" rx="1.2" fill="#FEF08A" className="animate-spark-flicker" />
          <path d="M -6.5 -10 Q 0 -18 6.5 -10 Z" fill="#0F172A" stroke="#FACC15" strokeWidth="1.1" />
          <circle cx="0" cy="-17" r="1.8" fill="#FDE047" />
        </g>
        <g transform="translate(10, 0)">
          <ellipse cx="0" cy="3.8" rx="4.8" ry="2" fill="#1E3A8A" />
          <path d="M -3.8 3.2 Q -4.4 -3.5 0 -5.5 Q 4.4 -3.5 3.8 3.2 Z" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="1" />
          <line x1="0" y1="-5" x2="-1" y2="-11" stroke="#15803D" strokeWidth="1.5" />
          <circle cx="-1" cy="-11.5" r="2.8" fill="#FFFFFF" />
          <circle cx="3" cy="-9" r="2.4" fill="#F97316" />
        </g>
      </g>
    );
  }

  // W3: Clockwork Brass Gear Oil Lamp + Pocket Watch Medallion
  if (w === 3) {
    return (
      <g>
        <ellipse cx="-2" cy="-7" rx="27" ry="15" fill="#FDE047" fillOpacity="0.22" className="animate-spark-flicker" />
        <g transform="translate(-5, -1)">
          <ellipse cx="0" cy="4" rx="8.5" ry="3" fill="#78350F" />
          <circle cx="0" cy="1.8" r="6" fill="#D97706" stroke="#FDE68A" strokeWidth="1.4" strokeDasharray="2.5 2" />
          <rect x="-1.5" y="-11" width="3" height="12" fill="#F59E0B" />
          <path d="M -8 -5 L 8 -5" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
          <circle cx="-7.5" cy="-10" r="3.4" fill="#FEF3C7" fillOpacity="0.92" stroke="#D97706" strokeWidth="1" />
          <circle cx="7.5" cy="-10" r="3.4" fill="#FEF3C7" fillOpacity="0.92" stroke="#D97706" strokeWidth="1" />
          <circle cx="-7.5" cy="-10" r="1.6" fill="#F97316" className="animate-spark-flicker" />
          <circle cx="7.5" cy="-10" r="1.6" fill="#F97316" className="animate-spark-flicker" />
        </g>
        <g transform="translate(10.5, 1)">
          <circle cx="0" cy="-1" r="4.6" fill="#B45309" />
          <circle cx="0" cy="-2" r="4.2" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="1.2" />
          <path d="M 0 -2 L 0 -4.5 M 0 -2 L 2.2 -1" stroke="#2A1824" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      </g>
    );
  }

  // W4: Barcelona Modernisme Stained-Glass Lantern + Citrus Bouquet
  if (w === 4) {
    return (
      <g>
        <ellipse cx="-2" cy="-7" rx="27" ry="15" fill="#FDE047" fillOpacity="0.22" className="animate-spark-flicker" />
        <g transform="translate(-5, -1)">
          <ellipse cx="0" cy="4" rx="7.5" ry="2.8" fill="#581C87" />
          <rect x="-1.4" y="-7" width="2.8" height="10" fill="#D97706" />
          <path d="M -7 -7 C -7 -16 7 -16 7 -7 Z" fill="#F43F5E" stroke="#FDE047" strokeWidth="1.2" />
          <path d="M -3 -7 C -3 -14 3 -14 3 -7 Z" fill="#FDE047" fillOpacity="0.88" className="animate-spark-flicker" />
        </g>
        <g transform="translate(11, 0)">
          <path d="M -3.5 3.6 L -4.5 -4 L 4.5 -4 L 3.5 3.6 Z" fill="#FDE68A" stroke="#7E22CE" strokeWidth="1" />
          <circle cx="-1" cy="-10.5" r="3" fill="#EC4899" />
          <circle cx="3" cy="-8.5" r="2.4" fill="#F59E0B" />
        </g>
      </g>
    );
  }

  // W5: Coastal Brass Gimbal Hurricane Lantern + Seashell Centerpiece
  if (w === 5) {
    return (
      <g>
        <ellipse cx="-2" cy="-7" rx="26" ry="14" fill="#FDE047" fillOpacity="0.22" className="animate-spark-flicker" />
        <g transform="translate(-5, -1)">
          <ellipse cx="0" cy="4" rx="8" ry="2.8" fill="#92400E" />
          <rect x="-4.5" y="-12" width="9" height="13" rx="3" fill="#E0F2FE" fillOpacity="0.85" stroke="#D97706" strokeWidth="1.4" />
          <rect x="-1.8" y="-8" width="3.6" height="8" rx="1" fill="#FFFDF7" />
          <circle cx="0" cy="-9.8" r="2.1" fill="#F97316" className="animate-spark-flicker" />
          <rect x="-5.8" y="-14" width="11.6" height="2.8" rx="1.4" fill="#F59E0B" />
        </g>
        <g transform="translate(10.5, 1)">
          <ellipse cx="0" cy="2.6" rx="5.5" ry="2.8" fill="#F8FAFC" stroke="#0284C7" strokeWidth="1" />
          <path d="M -4 2 L 0 -3 L 4 2" fill="none" stroke="#94A3B8" strokeWidth="1" />
          <circle cx="2" cy="1" r="1.5" fill="#FDE68A" />
        </g>
      </g>
    );
  }

  // W6: Mid-Century Sculptural Brass Dual-Taper + Ceramic Bud Vase
  if (w === 6) {
    return (
      <g>
        <ellipse cx="-2" cy="-7" rx="26" ry="14" fill="#FDE047" fillOpacity="0.2" className="animate-spark-flicker" />
        <g transform="translate(-6, -1)">
          <ellipse cx="0" cy="4" rx="7.5" ry="2.4" fill="#B45309" />
          <path d="M -7 -10 Q 0 -3 7 -10" fill="none" stroke="#FACC15" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="-1.2" y="-5" width="2.4" height="8" fill="#F59E0B" />
          <rect x="-8.4" y="-18" width="2.8" height="8" rx="1" fill="#FFFDF7" />
          <rect x="5.6" y="-18" width="2.8" height="8" rx="1" fill="#FFFDF7" />
          <circle cx="-7" cy="-19.8" r="2.2" fill="#F97316" className="animate-spark-flicker" />
          <circle cx="7" cy="-19.8" r="2.2" fill="#F97316" className="animate-spark-flicker" />
        </g>
        <g transform="translate(11, 0)">
          <path d="M -3.5 3.6 Q -5.5 -2 0 -6 Q 5.5 -2 3.5 3.6 Z" fill="#FFFDF7" />
          <line x1="0" y1="-6" x2="2" y2="-13" stroke="#0F766E" strokeWidth="1.7" strokeLinecap="round" />
          <ellipse cx="2.5" cy="-12" rx="3" ry="1.4" transform="rotate(-25 2.5 -12)" fill="#14B8A6" />
        </g>
      </g>
    );
  }

  // W7: Conservatory Glass Bell-Jar Cloche + Blooming Hibiscus
  if (w === 7) {
    return (
      <g>
        <ellipse cx="-2" cy="-7" rx="28" ry="15" fill="#FDE047" fillOpacity="0.24" className="animate-spark-flicker" />
        <g transform="translate(-5, -1)">
          <ellipse cx="0" cy="4" rx="8.5" ry="3" fill="#78350F" />
          <path d="M -6.5 3 L -6.5 -7 C -6.5 -14 6.5 -14 6.5 -7 L 6.5 3 Z" fill="#ECFDF5" fillOpacity="0.72" stroke="#A7F3D0" strokeWidth="1.2" />
          <rect x="-2" y="-5" width="4" height="7" rx="1" fill="#FFFBEB" />
          <circle cx="0" cy="-7" r="2.4" fill="#F97316" className="animate-spark-flicker" />
          <circle cx="0" cy="-13.5" r="1.6" fill="#FDE68A" />
        </g>
        <g transform="translate(11, 0)">
          <ellipse cx="0" cy="3.6" rx="4.5" ry="2" fill="#166534" />
          <path d="M -3.4 3 L -4 -4 L 4 -4 L 3.4 3 Z" fill="#FCE7F3" />
          <circle cx="-1" cy="-10.5" r="3.2" fill="#EC4899" />
          <circle cx="-1" cy="-10.5" r="1.1" fill="#FDE047" />
          <circle cx="3" cy="-8" r="2.2" fill="#F472B6" />
        </g>
      </g>
    );
  }

  // W9: Bazaar Amber Filigree Lantern + Saffron Spice Bowl
  if (w === 9) {
    return (
      <g>
        <ellipse cx="-2" cy="-7" rx="28" ry="15" fill="#FDE047" fillOpacity="0.25" className="animate-spark-flicker" />
        <g transform="translate(-5, -1)">
          <ellipse cx="0" cy="4" rx="8" ry="3" fill="#7C2D12" />
          <polygon points="0,-16 6,-9 4,3 -4,3 -6,-9" fill="#D97706" stroke="#FDE047" strokeWidth="1.1" />
          <polygon points="0,-13 3.5,-8 2,0 -2,0 -3.5,-8" fill="#FEF08A" className="animate-spark-flicker" />
        </g>
        <g transform="translate(10.5, 1)">
          <path d="M -5 1 Q 0 6 5 1 Z" fill="#F59E0B" />
          <ellipse cx="0" cy="1" rx="5" ry="2" fill="#EA580C" />
          <circle cx="-1.5" cy="0.5" r="1.4" fill="#FACC15" />
        </g>
      </g>
    );
  }

  // W10: Timber Chalet Beeswax Log Candle + Winterberry Pinecones
  if (w === 10) {
    return (
      <g>
        <ellipse cx="-2" cy="-7" rx="27" ry="14" fill="#FDE047" fillOpacity="0.22" className="animate-spark-flicker" />
        <g transform="translate(-5, -1)">
          <rect x="-9" y="0" width="18" height="5" rx="2.5" fill="#78350F" />
          <rect x="-7" y="-8.5" width="3.4" height="9" rx="1" fill="#FFFBEB" />
          <rect x="-1.7" y="-11" width="3.4" height="11.5" rx="1" fill="#FFFDF7" />
          <rect x="3.6" y="-8" width="3.4" height="8.5" rx="1" fill="#FFFBEB" />
          <g className="animate-spark-flicker">
            <circle cx="-5.3" cy="-10.5" r="2" fill="#F97316" />
            <circle cx="0" cy="-13" r="2.3" fill="#F97316" />
            <circle cx="5.3" cy="-10" r="2" fill="#F97316" />
          </g>
        </g>
        <g transform="translate(11, 1)">
          <ellipse cx="0" cy="2" rx="4.5" ry="2.2" fill="#14532D" />
          <circle cx="-1.5" cy="-1" r="2" fill="#DC2626" />
          <circle cx="1.8" cy="-0.5" r="1.8" fill="#EF4444" />
          <circle cx="0" cy="-3" r="1.7" fill="#DC2626" />
        </g>
      </g>
    );
  }

  // W11: San Sebastián Lighthouse Beacon Lantern + White Hydrangea
  if (w === 11) {
    return (
      <g>
        <ellipse cx="-2" cy="-7" rx="27" ry="15" fill="#E0F2FE" fillOpacity="0.26" className="animate-spark-flicker" />
        <g transform="translate(-5, -1)">
          <ellipse cx="0" cy="4" rx="8" ry="2.8" fill="#1E293B" />
          <path d="M -4.5 3 L -3 -10 L 3 -10 L 4.5 3 Z" fill="#F8FAFC" stroke="#3730A3" strokeWidth="1" />
          <rect x="-3.5" y="-14" width="7" height="4.5" rx="1.2" fill="#FEF08A" className="animate-spark-flicker" />
          <polygon points="-4.5,-14 4.5,-14 0,-18" fill="#E11D48" />
        </g>
        <g transform="translate(11, 0)">
          <path d="M -3.5 3.6 Q -4.2 -3.5 0 -5.5 Q 4.2 -3.5 3.5 3.6 Z" fill="#BAE6FD" />
          <circle cx="-1.5" cy="-9.5" r="2.8" fill="#FFFFFF" />
          <circle cx="2" cy="-9" r="2.6" fill="#E0F2FE" />
          <circle cx="0" cy="-11.5" r="2.4" fill="#FFFFFF" />
        </g>
      </g>
    );
  }

  // W12: Imperial Crown Candelabra + Golden Goblet & Orchids
  if (w === 12) {
    return (
      <g>
        <ellipse cx="-2" cy="-7" rx="30" ry="16" fill="#FDE047" fillOpacity="0.26" className="animate-spark-flicker" />
        <g transform="translate(-6, -2)">
          <ellipse cx="0" cy="4.2" rx="9" ry="3.2" fill="#92400E" />
          <ellipse cx="0" cy="2.8" rx="8.4" ry="2.8" fill="#FACC15" />
          <rect x="-1.6" y="-12" width="3.2" height="15" rx="1.4" fill="#F59E0B" />
          <path d="M 0 -5 Q -8.5 -5 -8.5 -11 M 0 -5 Q 8.5 -5 8.5 -11" fill="none" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="-10" y="-18" width="3" height="7" rx="1.2" fill="#FFFDF7" />
          <rect x="7" y="-18" width="3" height="7" rx="1.2" fill="#FFFDF7" />
          <rect x="-1.6" y="-21" width="3.2" height="9" rx="1.2" fill="#FFFDF7" />
          <g className="animate-spark-flicker">
            {[{ fx: -8.5, fy: -20 }, { fx: 0, fy: -23 }, { fx: 8.5, fy: -20 }].map((fl, i) => (
              <g key={i}>
                <circle cx={fl.fx} cy={fl.fy} r="3.6" fill="#FDE047" fillOpacity="0.38" />
                <path d={`M ${fl.fx} ${fl.fy + 1.8} C ${fl.fx - 1.7} ${fl.fy + 1.8} ${fl.fx - 1.5} ${fl.fy - 1} ${fl.fx} ${fl.fy - 2.6} C ${fl.fx + 1.5} ${fl.fy - 1} ${fl.fx + 1.7} ${fl.fy + 1.8} ${fl.fx} ${fl.fy + 1.8} Z`} fill="#F97316" />
              </g>
            ))}
          </g>
        </g>
        <g transform="translate(11, 0)">
          <ellipse cx="0" cy="4" rx="4.5" ry="2" fill="#B45309" />
          <path d="M -3.5 -3 L 3.5 -3 L 1.6 3.2 L -1.6 3.2 Z" fill="#FACC15" />
          <circle cx="-1" cy="-9.5" r="3" fill="#FFFDF7" />
          <circle cx="2.5" cy="-8" r="2.4" fill="#F5D0FE" />
          <circle cx="-1" cy="-9.5" r="1" fill="#F59E0B" />
        </g>
      </g>
    );
  }

  // Default / W8: Gran Gala Rooftop Turned Brass 3-Branch Candelabra + Crystal Blush Rose Vase
  return (
    <g>
      <ellipse cx="-2" cy="-7" rx="28" ry="15" fill="#FDE047" fillOpacity="0.22" className="animate-spark-flicker" />
      <g transform="translate(-5, -2)">
        <ellipse cx="0" cy="4.2" rx="8.5" ry="3.2" fill="#92400E" />
        <ellipse cx="0" cy="2.8" rx="8" ry="2.8" fill="#F59E0B" />
        <ellipse cx="0" cy="2.4" rx="5.2" ry="1.8" fill="#FDE68A" />
        <rect x="-1.6" y="-11" width="3.2" height="14" rx="1.4" fill="#F59E0B" />
        <path d="M 0 -5 Q -8 -5 -8 -10" fill="none" stroke="#FBBF24" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M 0 -5 Q 8 -5 8 -10" fill="none" stroke="#FBBF24" strokeWidth="2.1" strokeLinecap="round" />
        <ellipse cx="-8" cy="-10" rx="3" ry="1.2" fill="#F59E0B" />
        <ellipse cx="8" cy="-10" rx="3" ry="1.2" fill="#F59E0B" />
        <ellipse cx="0" cy="-11.5" rx="3.2" ry="1.3" fill="#FBBF24" />
        <rect x="-9.6" y="-17.5" width="3.2" height="7.5" rx="1.2" fill="#FFFDF7" />
        <rect x="6.4" y="-17.5" width="3.2" height="7.5" rx="1.2" fill="#FFFDF7" />
        <rect x="-1.7" y="-20" width="3.4" height="8.5" rx="1.2" fill="#FFFDF7" />
        <g className="animate-spark-flicker">
          {[
            { fx: -8, fy: -19.5 },
            { fx: 0, fy: -22 },
            { fx: 8, fy: -19.5 },
          ].map((fl, fIdx) => (
            <g key={fIdx}>
              <circle cx={fl.fx} cy={fl.fy} r="3.6" fill="#FDE047" fillOpacity="0.35" />
              <path
                d={`M ${fl.fx} ${fl.fy + 1.8} C ${fl.fx - 1.7} ${fl.fy + 1.8} ${fl.fx - 1.5} ${fl.fy - 1} ${fl.fx} ${fl.fy - 2.6} C ${fl.fx + 1.5} ${fl.fy - 1} ${fl.fx + 1.7} ${fl.fy + 1.8} ${fl.fx} ${fl.fy + 1.8} Z`}
                fill="#F97316"
              />
              <circle cx={fl.fx} cy={fl.fy + 0.3} r="0.9" fill="#FFFBEB" />
            </g>
          ))}
        </g>
      </g>

      <g transform="translate(11, 0)">
        <ellipse cx="0" cy="4.2" rx="4.6" ry="2.1" fill="#0F766E" fillOpacity="0.58" />
        <path d="M -3.8 3.6 Q -4.6 -3.5 0 -5.8 Q 4.6 -3.5 3.8 3.6 Z" fill="#CCFBF1" fillOpacity="0.84" />
        <path d="M -2.4 1.6 L -2.8 -3" fill="none" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.1" strokeLinecap="round" />
        <line x1="0" y1="-5" x2="-1" y2="-11.5" stroke="#15803D" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="0.8" y1="-5" x2="3.2" y2="-9.5" stroke="#16A34A" strokeWidth="1.3" strokeLinecap="round" />
        <ellipse cx="-2.6" cy="-7" rx="2.4" ry="1.2" transform="rotate(-30 -2.6 -7)" fill="#16A34A" />
        <circle cx="-1" cy="-12.2" r="3.2" fill="#BE123C" />
        <circle cx="-1.6" cy="-12.8" r="1.3" fill="#FDA4AF" />
        <circle cx="3.2" cy="-10" r="2.2" fill="#FB7185" />
      </g>
    </g>
  );
};
