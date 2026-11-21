import React from 'react';
import { WorldThemePalette } from '../../data/worldThemes';

interface ClassicTableSurfaceSVGProps {
  worldTheme: WorldThemePalette;
  tw: number;
  th: number;
  frontDepth: number;
  isDirty: boolean;
  isFurnitureUpgraded: boolean;
}

/**
 * Lineless 2.5D Dining Table Surface — Standard on x1–x3, World-Specific Silhouette on x4+.
 * Memoized so tabletop geometry never re-renders while customers or server animate.
 */
export const ClassicTableSurfaceSVG: React.FC<ClassicTableSurfaceSVGProps> = React.memo(
  ({ worldTheme, tw, th, frontDepth, isDirty, isFurnitureUpgraded }) => {
    const wNum = worldTheme.worldNumber;
    const tableRx = isFurnitureUpgraded
      ? wNum === 6 || wNum === 11
        ? Math.round(th * 0.48)
        : wNum === 2 || wNum === 3 || wNum === 10
          ? 9
          : wNum === 8 || wNum === 12
            ? 12
            : 18
      : 18;
    const clothRx = isFurnitureUpgraded
      ? wNum === 6 || wNum === 11
        ? Math.round((th - 18) * 0.45)
        : wNum === 2 || wNum === 3 || wNum === 10
          ? 6
          : 12
      : 12;
    const sideColor = isDirty ? '#78350F' : worldTheme.tableSide;
    const topColor = isDirty ? worldTheme.tableDirtyTop : worldTheme.tableTop;

    return (
      <g>
        {/* Cast Floor Shadow */}
        <rect
          x={-tw / 2 + 8}
          y={-th / 2 + 9}
          width={tw + 6}
          height={th + frontDepth + 4}
          rx={tableRx + 2}
          fill="url(#amberCastShadowGrad)"
        />

        {/* World-Specific Upgraded Table Base / Apron Silhouette */}
        {isFurnitureUpgraded && (wNum === 2 || wNum === 3 || wNum === 9) ? (
          <>
            {/* Chamfered Octagonal / Clockwork / Fluted Tray Polygon Base */}
            <polygon
              points={`${-tw / 2 + 12},${-th / 2 + 2} ${tw / 2 - 12},${-th / 2 + 2} ${tw / 2},${-th / 2 + 14} ${tw / 2},${th / 2 + frontDepth - 12} ${tw / 2 - 12},${th / 2 + frontDepth} ${-tw / 2 + 12},${th / 2 + frontDepth} ${-tw / 2},${th / 2 + frontDepth - 12} ${-tw / 2},${-th / 2 + 14}`}
              fill={sideColor}
            />
            <polygon
              points={`${-tw / 2 + 12},${-th / 2} ${tw / 2 - 12},${-th / 2} ${tw / 2},${-th / 2 + 12} ${tw / 2},${th / 2 - 12} ${tw / 2 - 12},${th / 2} ${-tw / 2 + 12},${th / 2} ${-tw / 2},${th / 2 - 12} ${-tw / 2},${-th / 2 + 12}`}
              fill={topColor}
            />
          </>
        ) : (
          <>
            <rect
              x={-tw / 2}
              y={-th / 2 + 2}
              width={tw}
              height={th + frontDepth - 2}
              rx={tableRx}
              fill={sideColor}
            />
            <rect
              x={-tw / 2}
              y={-th / 2}
              width={tw}
              height={th}
              rx={tableRx}
              fill={topColor}
            />
          </>
        )}

        {/* Per-World x4+ Table Rim & Architectural Detail */}
        {isFurnitureUpgraded && (
          <g pointerEvents="none">
            {/* W1: Turned Terra Corner Studs + Warm Rim */}
            {wNum === 1 && (
              <>
                <rect x={-tw / 2 + 4} y={-th / 2 + 4} width={tw - 8} height={th - 8} rx={tableRx - 4} fill="none" stroke="#FDE68A" strokeOpacity="0.45" strokeWidth="1.6" />
                <circle cx={-tw / 2 + 10} cy={-th / 2 + 10} r="3" fill="#B45309" />
                <circle cx={tw / 2 - 10} cy={-th / 2 + 10} r="3" fill="#B45309" />
              </>
            )}
            {/* W2: Moorish Azulejo Tile Corner Inlays */}
            {wNum === 2 && (
              <>
                <polygon points={`${-tw / 2 + 14},${-th / 2 + 6} ${tw / 2 - 14},${-th / 2 + 6} ${tw / 2 - 6},${-th / 2 + 14} ${tw / 2 - 6},${th / 2 - 14} ${tw / 2 - 14},${th / 2 - 6} ${-tw / 2 + 14},${th / 2 - 6} ${-tw / 2 + 6},${th / 2 - 14} ${-tw / 2 + 6},${-th / 2 + 14}`} fill="none" stroke="#38BDF8" strokeOpacity="0.55" strokeWidth="2" />
                <circle cx={-tw / 2 + 16} cy={th / 2 + frontDepth * 0.45} r="2.8" fill="#60A5FA" />
                <circle cx={tw / 2 - 16} cy={th / 2 + frontDepth * 0.45} r="2.8" fill="#60A5FA" />
              </>
            )}
            {/* W3: Clockwork Brass Corner Brackets & Apron Rivets */}
            {wNum === 3 && (
              <>
                <rect x={-tw / 2 + 6} y={-th / 2 + 5} width={tw - 12} height={th - 10} rx="4" fill="none" stroke="#F59E0B" strokeOpacity="0.72" strokeWidth="1.8" />
                {[-tw / 2 + 22, 0, tw / 2 - 22].map((rx, rIdx) => (
                  <circle key={rIdx} cx={rx} cy={th / 2 + frontDepth * 0.45} r="2.6" fill="#FDE68A" />
                ))}
              </>
            )}
            {/* W4: Modernisme Serpentine Vine Molding */}
            {wNum === 4 && (
              <>
                <rect x={-tw / 2 + 4} y={-th / 2 + 4} width={tw - 8} height={th - 8} rx={tableRx - 4} fill="none" stroke="#F472B6" strokeOpacity="0.55" strokeWidth="2" />
                <path d={`M ${-tw / 2 + 16} ${th / 2 + 7} Q 0 ${th / 2 + 15} ${tw / 2 - 16} ${th / 2 + 7}`} fill="none" stroke="#FACC15" strokeWidth="1.8" strokeLinecap="round" />
              </>
            )}
            {/* W5: Coastal Driftwood Planks & Rope Corner Binding */}
            {wNum === 5 && (
              <>
                <line x1={-tw / 2 + 12} y1={-th / 4} x2={tw / 2 - 12} y2={-th / 4} stroke={worldTheme.tableSide} strokeOpacity="0.35" strokeWidth="1.4" />
                <line x1={-tw / 2 + 12} y1={th / 4} x2={tw / 2 - 12} y2={th / 4} stroke={worldTheme.tableSide} strokeOpacity="0.35" strokeWidth="1.4" />
                <rect x={-tw / 2 + 10} y={th / 2 + 2} width={tw - 20} height="3.5" rx="1.7" fill="#E2E8F0" fillOpacity="0.65" />
              </>
            )}
            {/* W6: Mid-Century Brushed Brass Perimeter Trim & Walnut Inlay */}
            {wNum === 6 && (() => {
              const flatTrimW = Math.max(18, tw - tableRx * 2 - 4);
              return (
                <>
                  <rect x={-tw / 2 + 3} y={-th / 2 + 3} width={tw - 6} height={th - 6} rx={Math.max(6, tableRx - 3)} fill="none" stroke="#FACC15" strokeOpacity="0.65" strokeWidth="1.8" />
                  <rect x={-flatTrimW / 2} y={th / 2 + frontDepth * 0.4} width={flatTrimW} height="2.6" rx="1.3" fill="#F59E0B" fillOpacity="0.7" />
                </>
              );
            })()}
            {/* W7: Conservatory Wrought-Iron Leaf Apron Arch */}
            {wNum === 7 && (
              <>
                <rect x={-tw / 2 + 5} y={-th / 2 + 5} width={tw - 10} height={th - 10} rx={tableRx - 4} fill="none" stroke="#4ADE80" strokeOpacity="0.55" strokeWidth="1.8" />
                <path d={`M ${-tw / 2 + 24} ${th / 2 + 5} Q 0 ${th / 2 + 16} ${tw / 2 - 24} ${th / 2 + 5}`} fill="none" stroke="#86EFAC" strokeWidth="2" />
              </>
            )}
            {/* W8: Baroque Gilded Gala Apron Escutcheon */}
            {wNum === 8 && (
              <>
                <rect x={-tw / 2 + 4} y={-th / 2 + 4} width={tw - 8} height={th - 8} rx="9" fill="none" stroke="#FDE047" strokeOpacity="0.82" strokeWidth="2.1" />
                <polygon points={`0,${th / 2 + 3} 10,${th / 2 + 9} 0,${th / 2 + 15} -10,${th / 2 + 9}`} fill="#FACC15" />
              </>
            )}
            {/* W9: Hammered Copper Bazaar Rim & Studs */}
            {wNum === 9 && (
              <>
                <polygon points={`${-tw / 2 + 15},${-th / 2 + 5} ${tw / 2 - 15},${-th / 2 + 5} ${tw / 2 - 5},${-th / 2 + 15} ${tw / 2 - 5},${th / 2 - 15} ${tw / 2 - 15},${th / 2 - 5} ${-tw / 2 + 15},${th / 2 - 5} ${-tw / 2 + 5},${th / 2 - 15} ${-tw / 2 + 5},${-th / 2 + 15}`} fill="none" stroke="#FBBF24" strokeOpacity="0.75" strokeWidth="2" />
                <ellipse cx="0" cy={th / 2 + 8} rx="14" ry="3.2" fill="#F59E0B" fillOpacity="0.72" />
              </>
            )}
            {/* W10: Heavy Chalet Dark Iron Corner Straps */}
            {wNum === 10 && (
              <>
                <rect x={-tw / 2 + 2} y={-th / 2 + 2} width="14" height="5" rx="2" fill="#334155" />
                <rect x={tw / 2 - 16} y={-th / 2 + 2} width="14" height="5" rx="2" fill="#334155" />
                <rect x={-tw / 2 + 2} y={th / 2 - 7} width="14" height="5" rx="2" fill="#334155" />
                <rect x={tw / 2 - 16} y={th / 2 - 7} width="14" height="5" rx="2" fill="#334155" />
                <line x1={-tw / 2 + 16} y1={0} x2={tw / 2 - 16} y2={0} stroke="#5C2D24" strokeOpacity="0.22" strokeWidth="1.6" />
              </>
            )}
            {/* W11: Yacht-Teak Brushed Steel Perimeter Trim */}
            {wNum === 11 && (() => {
              const flatTrimW = Math.max(18, tw - tableRx * 2 - 4);
              return (
                <>
                  <rect x={-tw / 2 + 3} y={-th / 2 + 3} width={tw - 6} height={th - 6} rx={Math.max(6, tableRx - 3)} fill="none" stroke="#E2E8F0" strokeOpacity="0.82" strokeWidth="2.2" />
                  <rect x={-flatTrimW / 2} y={th / 2 + frontDepth * 0.42} width={flatTrimW} height="3" rx="1.5" fill="#CBD5E1" fillOpacity="0.8" />
                </>
              );
            })()}
            {/* W12: Plaza Real Imperial Filigree Gold Border */}
            {wNum === 12 && (
              <>
                <rect x={-tw / 2 + 4} y={-th / 2 + 4} width={tw - 8} height={th - 8} rx="9" fill="none" stroke="#FDE047" strokeOpacity="0.9" strokeWidth="2.4" />
                <circle cx={-tw / 2 + 9} cy={-th / 2 + 9} r="2.8" fill="#FDE047" />
                <circle cx={tw / 2 - 9} cy={-th / 2 + 9} r="2.8" fill="#FDE047" />
                <polygon points={`0,${th / 2 + 2} 12,${th / 2 + 9} 0,${th / 2 + 16} -12,${th / 2 + 9}`} fill="#FDE047" />
              </>
            )}
          </g>
        )}

        {isDirty && (
          <rect
            x={-tw / 2 + 2}
            y={-th / 2 + 2}
            width={tw - 4}
            height={th - 4}
            rx={Math.max(6, tableRx - 2)}
            fill="#F43F5E"
            fillOpacity="0.24"
          />
        )}

        {/* Lineless 2.5D Tablecloth Slab */}
        <rect
          x={-tw / 2 + 10}
          y={-th / 2 + 11}
          width={tw - 20}
          height={th - 18}
          rx={clothRx + 1}
          fill={isDirty ? '#C7B69B' : worldTheme.clothShadow}
        />
        <rect
          x={-tw / 2 + 10}
          y={-th / 2 + 8}
          width={tw - 20}
          height={th - 20}
          rx={clothRx}
          fill={isDirty ? '#EFE6D5' : worldTheme.clothTop}
        />
        <rect
          x={-tw / 2 + 17}
          y={-th / 2 + 13}
          width={tw - 34}
          height={th - 30}
          rx={Math.max(4, clothRx - 4)}
          fill={worldTheme.clothInner}
          fillOpacity={isDirty ? 0.5 : 0.72}
        />
      </g>
    );
  }
);
