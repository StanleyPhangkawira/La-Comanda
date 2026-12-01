export type Editor3DCursorKind =
  | 'move'
  | 'arrow-left'
  | 'arrow-right'
  | 'arrow-up'
  | 'arrow-down'
  | 'rotate';

const cursorCache = new Map<Editor3DCursorKind, string>();

function encodeSvgCursor(svgBody: string, hotX = 16, hotY = 16): string {
  const full = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${svgBody}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(full)}") ${hotX} ${hotY}, pointer`;
}

function build3DArrowSvg(angleDeg: number): string {
  // Cozy rounded white directional arrow with subtle dark outline & depth bevel
  return `<g transform="translate(16 16) rotate(${angleDeg})">
    <path d="M-9 -2.5 Q-11.5 -2.5 -11.5 0 Q-11.5 2.5 -9 2.5 L0.5 2.5 L0.5 6.2 Q0.5 8.2 2.5 7 L10.5 1.2 Q12 0 10.5 -1.2 L2.5 -7 Q0.5 -8.2 0.5 -6.2 L0.5 -2.5 Z" fill="#18111C" fill-opacity="0.72" transform="translate(1.2 2)"/>
    <path d="M-9 -2.5 Q-11.5 -2.5 -11.5 0 Q-11.5 2.5 -9 2.5 L0.5 2.5 L0.5 6.2 Q0.5 8.2 2.5 7 L10.5 1.2 Q12 0 10.5 -1.2 L2.5 -7 Q0.5 -8.2 0.5 -6.2 L0.5 -2.5 Z" fill="#FFFFFF" stroke="#18111C" stroke-width="1.35" stroke-linejoin="round"/>
  </g>`;
}

/**
 * Returns a cached 3D-extruded custom CSS `cursor: url(...)` string
 * for Room Editor hover states (center 4-way move, directional edge arrows, rotate).
 */
export function getEditor3DCursor(kind: Editor3DCursorKind): string {
  const cached = cursorCache.get(kind);
  if (cached) return cached;

  let value: string;
  if (kind === 'move') {
    // 3D isometric tilted 4-way move arrow
    const body = `<g transform="translate(16 16) scale(1 0.84) rotate(-18)">
      <path d="M0 -13 L4 -7 L1.5 -7 L1.5 -1.5 L7 -1.5 L7 -4 L13 0 L7 4 L7 1.5 L1.5 1.5 L1.5 7 L4 7 L0 13 L-4 7 L-1.5 7 L-1.5 1.5 L-7 1.5 L-7 4 L-13 0 L-7 -4 L-7 -1.5 L-1.5 -1.5 L-1.5 -7 L-4 -7 Z" fill="#18111C" fill-opacity="0.85" transform="translate(1.2 2.4)"/>
      <path d="M0 -13 L4 -7 L1.5 -7 L1.5 -1.5 L7 -1.5 L7 -4 L13 0 L7 4 L7 1.5 L1.5 1.5 L1.5 7 L4 7 L0 13 L-4 7 L-1.5 7 L-1.5 1.5 L-7 1.5 L-7 4 L-13 0 L-7 -4 L-7 -1.5 L-1.5 -1.5 L-1.5 -7 L-4 -7 Z" fill="#FFFFFF" stroke="#18111C" stroke-width="1.2" stroke-linejoin="round"/>
    </g>`;
    value = encodeSvgCursor(body, 16, 16);
  } else if (kind === 'arrow-right') {
    value = encodeSvgCursor(build3DArrowSvg(0), 22, 16);
  } else if (kind === 'arrow-left') {
    value = encodeSvgCursor(build3DArrowSvg(180), 10, 16);
  } else if (kind === 'arrow-up') {
    value = encodeSvgCursor(build3DArrowSvg(-90), 16, 10);
  } else if (kind === 'arrow-down') {
    value = encodeSvgCursor(build3DArrowSvg(90), 16, 22);
  } else {
    const body = `<g transform="translate(16 16)">
      <path d="M-6 -6 A8.5 8.5 0 1 1 -8 3 L-11 0 L-8 6 L-2 4 L-5 2.5" fill="none" stroke="#18111C" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" transform="translate(1 2)"/>
      <path d="M-6 -6 A8.5 8.5 0 1 1 -8 3 L-11 0 L-8 6 L-2 4 L-5 2.5" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    </g>`;
    value = encodeSvgCursor(body, 16, 16);
  }

  cursorCache.set(kind, value);
  return value;
}
