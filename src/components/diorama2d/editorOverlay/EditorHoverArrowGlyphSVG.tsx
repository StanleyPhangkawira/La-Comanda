import React from 'react';

export type HoverArrowGlyphKind = 'move' | 'ew' | 'ns' | 'rotate';

interface EditorHoverArrowGlyphSVGProps {
  kind: HoverArrowGlyphKind;
  x: number;
  y: number;
  scale?: number;
  color?: string;
}

/**
 * Clean 3D-projected hover cursor arrow glyph (zero pill boxes):
 * - `move`: 4-way directional arrows in the center of a draggable object
 * - `ew` / `ns`: directional resize arrows on object edges
 * - `rotate`: curved rotation arrow
 */
export const EditorHoverArrowGlyphSVG: React.FC<EditorHoverArrowGlyphSVGProps> = ({
  kind,
  x,
  y,
  scale = 1,
  color = '#FFF8E7',
}) => {
  const s = Math.max(0.75, Math.min(1.35, scale));
  return (
    <g
      transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${s.toFixed(2)})`}
      pointerEvents="none"
    >
      {kind === 'move' && (
        <g stroke="#18111C" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round">
          {/* Dark outline pass */}
          <path d="M0 -13 L0 13 M-13 0 L13 0" />
          <path d="M-4 -9 L0 -14 L4 -9 M-4 9 L0 14 L4 9 M-9 -4 L-14 0 L-9 4 M9 -4 L14 0 L9 4" fill="none" />
          {/* Bright foreground pass */}
          <g stroke={color} strokeWidth="2">
            <path d="M0 -13 L0 13 M-13 0 L13 0" />
            <path d="M-4 -9 L0 -14 L4 -9 M-4 9 L0 14 L4 9 M-9 -4 L-14 0 L-9 4 M9 -4 L14 0 L9 4" fill="none" />
          </g>
        </g>
      )}
      {kind === 'ew' && (
        <g stroke="#18111C" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round">
          <path d="M-13 0 L13 0 M-8 -5 L-14 0 L-8 5 M8 -5 L14 0 L8 5" fill="none" />
          <path d="M-13 0 L13 0 M-8 -5 L-14 0 L-8 5 M8 -5 L14 0 L8 5" fill="none" stroke={color} strokeWidth="2" />
        </g>
      )}
      {kind === 'ns' && (
        <g stroke="#18111C" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round">
          <path d="M0 -13 L0 13 M-5 -8 L0 -14 L5 -8 M-5 8 L0 14 L5 8" fill="none" />
          <path d="M0 -13 L0 13 M-5 -8 L0 -14 L5 -8 M-5 8 L0 14 L5 8" fill="none" stroke={color} strokeWidth="2" />
        </g>
      )}
      {kind === 'rotate' && (
        <g stroke="#18111C" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round">
          <path d="M-7 -6 A10 10 0 1 1 -9 4 M-11 0 L-9 5 L-4 3" fill="none" />
          <path d="M-7 -6 A10 10 0 1 1 -9 4 M-11 0 L-9 5 L-4 3" fill="none" stroke={color} strokeWidth="2" />
        </g>
      )}
    </g>
  );
};
