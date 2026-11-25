/**
 * Coarse grid-based freeform room sculpting engine (Add Room / Carve Room).
 * Maintains a single simply-connected, pinch-free orthogonal cell set and extracts
 * a simplified clockwise canonical contour polygon for 3D walls, thick floor slab, and pathfinding.
 */

export const FREEFORM_CELL_SIZE = 128;

// 300% expanded buildable grid (~6656 × 4480 canonical units) while starting room remains standard
const MIN_COL = -20;
const MAX_COL = 31;
const MIN_ROW = -14;
const MAX_ROW = 20;
const MIN_ROOM_CELLS = 6;

export function cellKey(col: number, row: number): string {
  return `${col},${row}`;
}

export function parseCellKey(key: string): [number, number] {
  const idx = key.indexOf(',');
  return [Number(key.slice(0, idx)), Number(key.slice(idx + 1))];
}

export function canonPointToCell(canonX: number, canonY: number): [number, number] {
  const col = Math.max(MIN_COL, Math.min(MAX_COL, Math.floor(canonX / FREEFORM_CELL_SIZE)));
  const row = Math.max(MIN_ROW, Math.min(MAX_ROW, Math.floor(canonY / FREEFORM_CELL_SIZE)));
  return [col, row];
}

export function createCellsFromRoomBounds(bounds: {
  leftX: number;
  rightX: number;
  topY: number;
  botY: number;
}): string[] {
  const minCol = Math.max(MIN_COL, Math.floor((bounds.leftX + 32) / FREEFORM_CELL_SIZE));
  const maxCol = Math.min(MAX_COL, Math.ceil((bounds.rightX - 32) / FREEFORM_CELL_SIZE) - 1);
  const minRow = Math.max(MIN_ROW, Math.floor((bounds.topY + 32) / FREEFORM_CELL_SIZE));
  const maxRow = Math.min(MAX_ROW, Math.ceil((bounds.botY - 32) / FREEFORM_CELL_SIZE) - 1);
  const out: string[] = [];
  for (let r = minRow; r <= Math.max(minRow + 1, maxRow); r++) {
    for (let c = minCol; c <= Math.max(minCol + 2, maxCol); c++) {
      out.push(cellKey(c, r));
    }
  }
  return out;
}

function isConnected4(cellSet: ReadonlySet<string>): boolean {
  if (cellSet.size <= 1) return true;
  const first = cellSet.values().next().value;
  if (!first) return true;
  const visited = new Set<string>([first]);
  const queue: string[] = [first];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const [c, r] = parseCellKey(cur);
    const neighbors = [
      cellKey(c + 1, r),
      cellKey(c - 1, r),
      cellKey(c, r + 1),
      cellKey(c, r - 1),
    ];
    for (const nk of neighbors) {
      if (cellSet.has(nk) && !visited.has(nk)) {
        visited.add(nk);
        queue.push(nk);
      }
    }
  }
  return visited.size === cellSet.size;
}

/**
 * Checks whether any 2x2 neighborhood touching `(col, row)` forms a diagonal checkerboard pinch,
 * which would cause a non-manifold vertex where two polygon corners touch diagonally.
 */
function createsDiagonalPinch(cellSet: ReadonlySet<string>, col: number, row: number): boolean {
  for (const dc of [-1, 0]) {
    for (const dr of [-1, 0]) {
      const c0 = col + dc;
      const r0 = row + dr;
      const a = cellSet.has(cellKey(c0, r0));
      const b = cellSet.has(cellKey(c0 + 1, r0));
      const c = cellSet.has(cellKey(c0, r0 + 1));
      const d = cellSet.has(cellKey(c0 + 1, r0 + 1));
      if ((a && d && !b && !c) || (b && c && !a && !d)) {
        return true;
      }
    }
  }
  return false;
}

/** Checks whether the empty exterior surrounding the cell set remains 4-connected (no interior donut holes). */
function hasInteriorHole(cellSet: ReadonlySet<string>): boolean {
  if (cellSet.size === 0) return false;
  let minC = Infinity;
  let maxC = -Infinity;
  let minR = Infinity;
  let maxR = -Infinity;
  for (const k of cellSet) {
    const [c, r] = parseCellKey(k);
    if (c < minC) minC = c;
    if (c > maxC) maxC = c;
    if (r < minR) minR = r;
    if (r > maxR) maxR = r;
  }
  const padMinC = minC - 1;
  const padMaxC = maxC + 1;
  const padMinR = minR - 1;
  const padMaxR = maxR + 1;
  const totalBox = (padMaxC - padMinC + 1) * (padMaxR - padMinR + 1);
  const expectedOutside = totalBox - cellSet.size;

  const start = cellKey(padMinC, padMinR);
  const visited = new Set<string>([start]);
  const queue: Array<[number, number]> = [[padMinC, padMinR]];
  while (queue.length > 0) {
    const [c, r] = queue.shift()!;
    const dirs: Array<[number, number]> = [
      [c + 1, r],
      [c - 1, r],
      [c, r + 1],
      [c, r - 1],
    ];
    for (const [nc, nr] of dirs) {
      if (nc < padMinC || nc > padMaxC || nr < padMinR || nr > padMaxR) continue;
      const nk = cellKey(nc, nr);
      if (visited.has(nk) || cellSet.has(nk)) continue;
      visited.add(nk);
      queue.push([nc, nr]);
    }
  }
  return visited.size !== expectedOutside;
}

export function mutateRoomCells(
  cells: readonly string[],
  canonX: number,
  canonY: number,
  mode: 'ADD' | 'CARVE'
): { cells: string[]; changed: boolean } {
  const [col, row] = canonPointToCell(canonX, canonY);
  const key = cellKey(col, row);
  const nextSet = new Set<string>(cells);

  if (mode === 'ADD') {
    if (nextSet.has(key)) return { cells: [...cells], changed: false };
    const hasAdjacent =
      nextSet.has(cellKey(col + 1, row)) ||
      nextSet.has(cellKey(col - 1, row)) ||
      nextSet.has(cellKey(col, row + 1)) ||
      nextSet.has(cellKey(col, row - 1));
    if (!hasAdjacent) return { cells: [...cells], changed: false };
    nextSet.add(key);
    if (createsDiagonalPinch(nextSet, col, row) || hasInteriorHole(nextSet)) {
      return { cells: [...cells], changed: false };
    }
    return { cells: Array.from(nextSet), changed: true };
  }

  // CARVE
  if (!nextSet.has(key) || nextSet.size <= MIN_ROOM_CELLS) {
    return { cells: [...cells], changed: false };
  }
  const touchesExterior =
    !nextSet.has(cellKey(col + 1, row)) ||
    !nextSet.has(cellKey(col - 1, row)) ||
    !nextSet.has(cellKey(col, row + 1)) ||
    !nextSet.has(cellKey(col, row - 1));
  if (!touchesExterior) {
    return { cells: [...cells], changed: false };
  }
  nextSet.delete(key);
  if (
    !isConnected4(nextSet) ||
    createsDiagonalPinch(nextSet, col, row) ||
    hasInteriorHole(nextSet)
  ) {
    return { cells: [...cells], changed: false };
  }
  return { cells: Array.from(nextSet), changed: true };
}

/**
 * Extracts a simplified, non-self-intersecting clockwise canonical contour polygon
 * from a simply-connected, pinch-free grid cell set.
 */
export function extractClockwiseContourFromCells(
  cells: readonly string[]
): Array<[number, number]> {
  if (cells.length === 0) return [];
  const cellSet = new Set<string>(cells);
  const nextByVertex = new Map<string, [number, number]>();

  const vKey = (x: number, y: number) => `${x},${y}`;

  for (const k of cellSet) {
    const [c, r] = parseCellKey(k);
    if (!cellSet.has(cellKey(c, r - 1))) {
      nextByVertex.set(vKey(c, r), [c + 1, r]);
    }
    if (!cellSet.has(cellKey(c + 1, r))) {
      nextByVertex.set(vKey(c + 1, r), [c + 1, r + 1]);
    }
    if (!cellSet.has(cellKey(c, r + 1))) {
      nextByVertex.set(vKey(c + 1, r + 1), [c, r + 1]);
    }
    if (!cellSet.has(cellKey(c - 1, r))) {
      nextByVertex.set(vKey(c, r + 1), [c, r]);
    }
  }

  if (nextByVertex.size === 0) return [];

  // Deterministic start: top-most, then left-most boundary vertex
  let startKey = '';
  let startX = Infinity;
  let startY = Infinity;
  for (const vk of nextByVertex.keys()) {
    const [vx, vy] = parseCellKey(vk);
    if (vy < startY || (vy === startY && vx < startX)) {
      startY = vy;
      startX = vx;
      startKey = vk;
    }
  }

  const rawLoop: Array<[number, number]> = [];
  let curKey = startKey;
  let guard = nextByVertex.size + 4;
  while (guard-- > 0) {
    const [cx, cy] = parseCellKey(curKey);
    rawLoop.push([cx, cy]);
    const nxt = nextByVertex.get(curKey);
    if (!nxt) break;
    curKey = vKey(nxt[0], nxt[1]);
    if (curKey === startKey) break;
  }

  if (rawLoop.length < 4) return [];

  // Merge collinear consecutive edges
  const simplified: Array<[number, number]> = [];
  const n = rawLoop.length;
  for (let i = 0; i < n; i++) {
    const prev = rawLoop[(i - 1 + n) % n];
    const curr = rawLoop[i];
    const next = rawLoop[(i + 1) % n];
    const cross =
      (curr[0] - prev[0]) * (next[1] - curr[1]) -
      (curr[1] - prev[1]) * (next[0] - curr[0]);
    if (cross !== 0) {
      simplified.push([curr[0] * FREEFORM_CELL_SIZE, curr[1] * FREEFORM_CELL_SIZE]);
    }
  }

  return simplified;
}

export function getCustomContourKey(contour?: ReadonlyArray<readonly [number, number]> | null): string {
  if (!contour || contour.length < 4) return '';
  return contour.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`).join(';');
}
