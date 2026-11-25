import type { RoomElevationZone } from '../roomCustomizationTypes';
import {
  canonPointToCell,
  cellKey,
  extractClockwiseContourFromCells,
  FREEFORM_CELL_SIZE,
  parseCellKey,
} from './freeformRoomGrid';

export interface UpperFloorSculptResult {
  zones: RoomElevationZone[];
  changed: boolean;
  affectedZoneId: string | null;
  removedZone: RoomElevationZone | null;
}

/** Shared active floor elevation for unified Build → Floor sculpting (0 = 1F, 128 = 2F, 256 = 3F). */
let activeFloorBuildLevelY = 0;

export function getActiveFloorBuildLevelY(): number {
  return activeFloorBuildLevelY;
}

export function setActiveFloorBuildLevelY(elevY: number): void {
  activeFloorBuildLevelY = Math.round(elevY);
}

/** Translates a custom-shaped upper floor's contour & cells cleanly when moved by (dx, dy). */
export function translateUpperFloorZoneShape(
  zone: RoomElevationZone,
  nextX: number,
  nextY: number
): Partial<RoomElevationZone> {
  const dx = Math.round(nextX) - zone.x;
  const dy = Math.round(nextY) - zone.y;
  if (dx === 0 && dy === 0) return {};
  if (!zone.contour || zone.contour.length < 4) {
    return { x: Math.round(nextX), y: Math.round(nextY) };
  }
  const nextContour: Array<[number, number]> = zone.contour.map(([cx, cy]) => [cx + dx, cy + dy]);
  // Re-quantize cells when moved cleanly by whole cell increments; otherwise drop stale cell keys so contour stays exact
  const canShiftCells =
    zone.cells &&
    zone.cells.length > 0 &&
    dx % FREEFORM_CELL_SIZE === 0 &&
    dy % FREEFORM_CELL_SIZE === 0;
  const dc = Math.round(dx / FREEFORM_CELL_SIZE);
  const dr = Math.round(dy / FREEFORM_CELL_SIZE);
  const nextCells = canShiftCells
    ? zone.cells!.map((k) => {
        const [c, r] = parseCellKey(k);
        return cellKey(c + dc, r + dr);
      })
    : undefined;
  return {
    x: Math.round(nextX),
    y: Math.round(nextY),
    contour: nextContour,
    cells: nextCells,
  };
}

const SAME_LEVEL_TOL = 16;

function seedCellsFromZoneRect(z: RoomElevationZone): string[] {
  if (z.cells && z.cells.length > 0) return [...z.cells];
  const left = z.x - z.w * 0.5;
  const right = z.x + z.w * 0.5;
  const top = z.y - z.d * 0.5;
  const bot = z.y + z.d * 0.5;
  const minCol = Math.floor((left + 16) / FREEFORM_CELL_SIZE);
  const maxCol = Math.max(minCol, Math.ceil((right - 16) / FREEFORM_CELL_SIZE) - 1);
  const minRow = Math.floor((top + 16) / FREEFORM_CELL_SIZE);
  const maxRow = Math.max(minRow, Math.ceil((bot - 16) / FREEFORM_CELL_SIZE) - 1);
  const out: string[] = [];
  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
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
  const queue = [first];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const [c, r] = parseCellKey(cur);
    for (const nk of [
      cellKey(c + 1, r),
      cellKey(c - 1, r),
      cellKey(c, r + 1),
      cellKey(c, r - 1),
    ]) {
      if (cellSet.has(nk) && !visited.has(nk)) {
        visited.add(nk);
        queue.push(nk);
      }
    }
  }
  return visited.size === cellSet.size;
}

function createsPinch(cellSet: ReadonlySet<string>, col: number, row: number): boolean {
  for (const dc of [-1, 0]) {
    for (const dr of [-1, 0]) {
      const c0 = col + dc;
      const r0 = row + dr;
      const a = cellSet.has(cellKey(c0, r0));
      const b = cellSet.has(cellKey(c0 + 1, r0));
      const c = cellSet.has(cellKey(c0, r0 + 1));
      const d = cellSet.has(cellKey(c0 + 1, r0 + 1));
      if ((a && d && !b && !c) || (b && c && !a && !d)) return true;
    }
  }
  return false;
}

function hasHole(cellSet: ReadonlySet<string>): boolean {
  if (cellSet.size < 8) return false;
  let minC = Infinity, maxC = -Infinity, minR = Infinity, maxR = -Infinity;
  for (const k of cellSet) {
    const [c, r] = parseCellKey(k);
    if (c < minC) minC = c;
    if (c > maxC) maxC = c;
    if (r < minR) minR = r;
    if (r > maxR) maxR = r;
  }
  const pMinC = minC - 1, pMaxC = maxC + 1, pMinR = minR - 1, pMaxR = maxR + 1;
  const total = (pMaxC - pMinC + 1) * (pMaxR - pMinR + 1);
  const start = cellKey(pMinC, pMinR);
  const visited = new Set<string>([start]);
  const q: Array<[number, number]> = [[pMinC, pMinR]];
  while (q.length > 0) {
    const [c, r] = q.shift()!;
    for (const [nc, nr] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) {
      if (nc < pMinC || nc > pMaxC || nr < pMinR || nr > pMaxR) continue;
      const nk = cellKey(nc, nr);
      if (visited.has(nk) || cellSet.has(nk)) continue;
      visited.add(nk);
      q.push([nc, nr]);
    }
  }
  return visited.size !== total - cellSet.size;
}

function finalizeZoneFromCells(base: RoomElevationZone, cells: string[]): RoomElevationZone {
  const contour = extractClockwiseContourFromCells(cells);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of contour) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const w = Math.max(FREEFORM_CELL_SIZE, Math.round(maxX - minX));
  const d = Math.max(FREEFORM_CELL_SIZE, Math.round(maxY - minY));
  return {
    ...base,
    isFreeFloor: true,
    cells,
    contour,
    x: Math.round((minX + maxX) * 0.5),
    y: Math.round((minY + maxY) * 0.5),
    w,
    d,
  };
}

/**
 * Unified custom-shape tile sculptor for 2nd/3rd/custom-height floors using the exact same
 * 128×128 cell grid as Ground Floor:
 * - ADD paints tiles onto matching-height floors (auto-merging touching same-level clusters)
 *   or starts a new custom-shaped floor cluster when painted in open space
 * - CARVE removes individual tiles from an upper floor (removing the floor cleanly when empty)
 */
export function sculptUpperFloorAtCell(params: {
  zones: readonly RoomElevationZone[];
  canonX: number;
  canonY: number;
  elevationY: number;
  mode: 'ADD' | 'CARVE';
  defaultFloorMaterialId?: string;
}): UpperFloorSculptResult {
  const { zones, canonX, canonY, elevationY, mode, defaultFloorMaterialId } = params;
  const [col, row] = canonPointToCell(canonX, canonY);
  const key = cellKey(col, row);
  const neighborKeys = [
    cellKey(col + 1, row),
    cellKey(col - 1, row),
    cellKey(col, row + 1),
    cellKey(col, row - 1),
  ];

  const sameLevelFree = zones
    .map((z, idx) => ({ z, idx, cells: z.isFreeFloor ? seedCellsFromZoneRect(z) : [] }))
    .filter((entry) => entry.z.isFreeFloor && Math.abs(entry.z.elevation - elevationY) <= SAME_LEVEL_TOL);

  if (mode === 'ADD') {
    // Already painted on this level?
    for (const entry of sameLevelFree) {
      if (entry.cells.includes(key)) {
        return { zones: [...zones], changed: false, affectedZoneId: entry.z.id, removedZone: null };
      }
    }

    // Find all same-level upper floors touching this tile so adjacent slabs merge seamlessly!
    const touching = sameLevelFree.filter((entry) =>
      neighborKeys.some((nk) => entry.cells.includes(nk))
    );

    if (touching.length > 0) {
      const mergedSet = new Set<string>([key]);
      for (const entry of touching) {
        for (const ck of entry.cells) mergedSet.add(ck);
      }
      if (createsPinch(mergedSet, col, row) || hasHole(mergedSet)) {
        return { zones: [...zones], changed: false, affectedZoneId: null, removedZone: null };
      }
      const primary = touching[0].z;
      const dropIds = new Set(touching.slice(1).map((t) => t.z.id));
      const updatedPrimary = finalizeZoneFromCells(primary, Array.from(mergedSet));
      const nextZones = zones
        .filter((z) => !dropIds.has(z.id))
        .map((z) => (z.id === primary.id ? updatedPrimary : z));
      return {
        zones: nextZones,
        changed: true,
        affectedZoneId: updatedPrimary.id,
        removedZone: null,
      };
    }

    // Brand-new custom-shaped floor cluster at this elevation
    const levelTag =
      elevationY >= 240 ? '3rd Floor' : elevationY >= 112 ? '2nd Floor' : `Floor +${elevationY}`;
    const newId = `elev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const fresh = finalizeZoneFromCells(
      {
        id: newId,
        label: levelTag,
        x: Math.round((col + 0.5) * FREEFORM_CELL_SIZE),
        y: Math.round((row + 0.5) * FREEFORM_CELL_SIZE),
        w: FREEFORM_CELL_SIZE,
        d: FREEFORM_CELL_SIZE,
        elevation: Math.round(elevationY),
        hasSteps: false,
        hasRailing: false,
        materialStyle: 'WOOD_DECK',
        supportStyle: 'AUTO',
        isFreeFloor: true,
        ...(defaultFloorMaterialId ? { floorMaterialId: defaultFloorMaterialId } : {}),
      },
      [key]
    );
    return {
      zones: [...zones, fresh],
      changed: true,
      affectedZoneId: fresh.id,
      removedZone: null,
    };
  }

  // CARVE mode
  const target = sameLevelFree.find((entry) => entry.cells.includes(key));
  if (!target) {
    return { zones: [...zones], changed: false, affectedZoneId: null, removedZone: null };
  }
  const nextSet = new Set<string>(target.cells);
  nextSet.delete(key);
  if (nextSet.size === 0) {
    return {
      zones: zones.filter((z) => z.id !== target.z.id),
      changed: true,
      affectedZoneId: target.z.id,
      removedZone: target.z,
    };
  }
  if (!isConnected4(nextSet) || createsPinch(nextSet, col, row) || hasHole(nextSet)) {
    return { zones: [...zones], changed: false, affectedZoneId: null, removedZone: null };
  }
  const carved = finalizeZoneFromCells(target.z, Array.from(nextSet));
  return {
    zones: zones.map((z) => (z.id === target.z.id ? carved : z)),
    changed: true,
    affectedZoneId: carved.id,
    removedZone: null,
  };
}
