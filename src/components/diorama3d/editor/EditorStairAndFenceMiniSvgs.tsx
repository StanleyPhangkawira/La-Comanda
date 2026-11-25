import React from 'react';
import type { StaircaseStyleSpec } from '../../../utils/editor/stairPlacementSolver';
import type { FenceStyleSpec } from '../../../utils/editor/fencePathSolver';

/**
 * Miniature visual SVG previews for all 12 World-themed staircases (and 12 restaurant fences in M5),
 * keeping `EditorMiniPreviewSvgs.tsx` lean and well below 300 lines.
 */
export function StaircaseMiniSvg({ spec }: { spec: StaircaseStyleSpec }) {
  return (
    <svg viewBox="0 0 46 32" className="h-7 w-11">
      {/* Stringer silhouette */}
      <polygon
        points="6,27 6,23 15,23 15,18 24,18 24,13 33,13 33,8 40,8 40,27"
        fill={spec.stringerHex}
      />
      {/* Individual treads & risers */}
      <rect x="6" y="21" width="11" height="3.2" rx="0.8" fill={spec.treadHex} />
      <rect x="15" y="16" width="11" height="3.2" rx="0.8" fill={spec.treadHex} />
      <rect x="24" y="11" width="11" height="3.2" rx="0.8" fill={spec.treadHex} />
      <rect x="32" y="6.5" width="9" height="3.2" rx="0.8" fill={spec.treadHex} />
      {/* Optional runner accent stripe */}
      {spec.runnerHex && (
        <path
          d="M9 22.5 L17 17.5 L26 12.5 L35 8"
          stroke={spec.runnerHex}
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
      )}
      {/* Sloped handrail + posts */}
      <line x1="8" y1="21" x2="8" y2="12" stroke={spec.railHex} strokeWidth="1.6" />
      <line x1="22" y1="14" x2="22" y2="6.5" stroke={spec.railHex} strokeWidth="1.4" />
      <line x1="38" y1="8" x2="38" y2="2" stroke={spec.railHex} strokeWidth="1.6" />
      <line
        x1="7"
        y1="12.5"
        x2="39"
        y2="2.5"
        stroke={spec.railHex}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* World motif accent dot (finial / lantern / flower / gear / globe) */}
      <circle cx="8" cy="11" r="2.1" fill={spec.accentHex} />
      <circle cx="38" cy="2.6" r="2.1" fill={spec.accentHex} />
    </svg>
  );
}

/** Distinct miniature visual SVG icon for each of the 12 restaurant fence designs. */
export function FenceMiniSvg({ spec }: { spec: FenceStyleSpec }) {
  if (spec.id === 'fence_vip_velvet' || spec.id === 'fence_coastal_rope') {
    return (
      <svg viewBox="0 0 46 30" className="h-7 w-11">
        <rect x="6" y="7" width="4" height="19" rx="1.5" fill={spec.primaryHex} />
        <rect x="36" y="7" width="4" height="19" rx="1.5" fill={spec.primaryHex} />
        <circle cx="8" cy="6.5" r="2.6" fill={spec.accentHex} />
        <circle cx="38" cy="6.5" r="2.6" fill={spec.accentHex} />
        <path
          d="M9 11 Q23 23 37 11"
          fill="none"
          stroke={spec.secondaryHex}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {spec.id === 'fence_coastal_rope' && (
          <path
            d="M9 18 Q23 27 37 18"
            fill="none"
            stroke={spec.secondaryHex}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        )}
      </svg>
    );
  }
  if (spec.id === 'fence_boxwood_hedge' || spec.id === 'fence_herb_planter') {
    return (
      <svg viewBox="0 0 46 30" className="h-7 w-11">
        <rect
          x="5"
          y={spec.id === 'fence_herb_planter' ? 16 : 21}
          width="36"
          height={spec.id === 'fence_herb_planter' ? 11 : 6}
          rx="2"
          fill={spec.id === 'fence_herb_planter' ? spec.primaryHex : spec.accentHex}
        />
        <circle cx="13" cy="14" r="7" fill={spec.id === 'fence_herb_planter' ? spec.secondaryHex : spec.primaryHex} />
        <circle cx="23" cy="12" r="8" fill={spec.secondaryHex} />
        <circle cx="33" cy="14" r="7" fill={spec.id === 'fence_herb_planter' ? spec.secondaryHex : spec.primaryHex} />
        <circle cx="14" cy="11" r="2.2" fill={spec.accentHex} />
        <circle cx="24" cy="9" r="2.2" fill={spec.accentHex} />
        <circle cx="33" cy="12" r="2.2" fill={spec.accentHex} />
      </svg>
    );
  }
  if (spec.id === 'fence_cafe_glass') {
    return (
      <svg viewBox="0 0 46 30" className="h-7 w-11">
        <rect x="6" y="6" width="4" height="21" rx="1" fill={spec.primaryHex} />
        <rect x="36" y="6" width="4" height="21" rx="1" fill={spec.primaryHex} />
        <rect x="10" y="8" width="26" height="16" rx="1" fill={spec.secondaryHex} fillOpacity="0.45" stroke={spec.secondaryHex} strokeWidth="1.2" />
        <rect x="9" y="11" width="3" height="3" fill={spec.accentHex} />
        <rect x="34" y="11" width="3" height="3" fill={spec.accentHex} />
        <rect x="9" y="19" width="3" height="3" fill={spec.accentHex} />
        <rect x="34" y="19" width="3" height="3" fill={spec.accentHex} />
      </svg>
    );
  }
  if (spec.id === 'fence_terracotta_lattice') {
    return (
      <svg viewBox="0 0 46 30" className="h-7 w-11">
        <rect x="5" y="6" width="36" height="21" rx="1.5" fill={spec.secondaryHex} fillOpacity="0.35" stroke={spec.primaryHex} strokeWidth="2" />
        <circle cx="15" cy="16.5" r="4.5" fill="none" stroke={spec.primaryHex} strokeWidth="2.2" />
        <circle cx="23" cy="16.5" r="4.5" fill="none" stroke={spec.primaryHex} strokeWidth="2.2" />
        <circle cx="31" cy="16.5" r="4.5" fill="none" stroke={spec.primaryHex} strokeWidth="2.2" />
        <rect x="4" y="5" width="38" height="3" rx="1" fill={spec.accentHex} />
      </svg>
    );
  }
  if (spec.id === 'fence_brick_iron') {
    return (
      <svg viewBox="0 0 46 30" className="h-7 w-11">
        <rect x="5" y="16" width="36" height="11" rx="1" fill={spec.primaryHex} />
        <rect x="4" y="14.5" width="38" height="2.8" rx="0.8" fill={spec.accentHex} />
        <line x1="7" y1="6.5" x2="39" y2="6.5" stroke={spec.secondaryHex} strokeWidth="2.2" />
        {[9, 16, 23, 30, 37].map((x) => (
          <line key={x} x1={x} y1="6.5" x2={x} y2="15" stroke={spec.secondaryHex} strokeWidth="1.8" />
        ))}
      </svg>
    );
  }
  if (spec.id === 'fence_bistro_glow') {
    return (
      <svg viewBox="0 0 46 30" className="h-7 w-11">
        <rect x="6" y="7" width="4" height="20" rx="1" fill={spec.primaryHex} />
        <rect x="36" y="7" width="4" height="20" rx="1" fill={spec.primaryHex} />
        <rect x="6" y="7" width="34" height="4" rx="1" fill={spec.secondaryHex} />
        <rect x="10" y="11" width="26" height="2.5" fill={spec.accentHex} />
        {[14, 23, 32].map((x) => (
          <circle key={x} cx={x} cy="15.5" r="2.4" fill={spec.accentHex} />
        ))}
        <rect x="8" y="21" width="30" height="2.5" fill={spec.secondaryHex} />
      </svg>
    );
  }
  // Wrought Iron, Timber Picket, Stone Balustrade, Zen Bamboo
  return (
    <svg viewBox="0 0 46 30" className="h-7 w-11">
      <rect x="5" y="7" width="4.5" height="20" rx="1" fill={spec.primaryHex} />
      <rect x="36.5" y="7" width="4.5" height="20" rx="1" fill={spec.primaryHex} />
      <rect x="6" y="9" width="34" height="3" rx="1" fill={spec.secondaryHex} />
      <rect x="6" y="21" width="34" height="3" rx="1" fill={spec.secondaryHex} />
      {[13, 19.5, 26, 32.5].map((x) => (
        <rect key={x} x={x - 1.5} y="7" width="3" height="19" rx="1" fill={spec.primaryHex} />
      ))}
      <circle cx="7.2" cy="5.8" r="2" fill={spec.accentHex} />
      <circle cx="38.8" cy="5.8" r="2" fill={spec.accentHex} />
    </svg>
  );
}
