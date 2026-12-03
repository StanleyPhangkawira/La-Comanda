import { TableCapacity } from '../../types/game';
import { getLevelInWorld, getWorldForLevel } from '../../data/curriculum/worldScale';
import { hasCounterBarForLevel } from '../worldMechanics';
import { getLayoutForShiftNumber } from './shiftTableLayouts';

export interface TableDiffEntry {
  slotIndex: number;
  status: 'SAME' | 'ADDED' | 'UPGRADED' | 'RESIZED';
  prevCapacity?: TableCapacity;
  currCapacity: TableCapacity;
}

export interface LevelFloorDiffSummary {
  prevLevelNumber: number | null;
  currLevelNumber: number;
  prevCapacities: TableCapacity[] | null;
  entries: TableDiffEntry[];
  counts: { c2: number; c4: number; c6: number; total: number };
  prevCounts: { c2: number; c4: number; c6: number; total: number } | null;
}

function countCapacities(layout: TableCapacity[]) {
  return {
    c2: layout.filter((c) => c === 2).length,
    c4: layout.filter((c) => c === 4).length,
    c6: layout.filter((c) => c === 6).length,
    total: layout.length,
  };
}

export function computeLevelFloorDiff(levelNumber: number): LevelFloorDiffSummary {
  const currLayout = getLayoutForShiftNumber(levelNumber);
  if (levelNumber <= 1) {
    return {
      prevLevelNumber: null,
      currLevelNumber: levelNumber,
      prevCapacities: null,
      entries: currLayout.map((currCapacity, slotIndex) => ({
        slotIndex,
        status: 'ADDED',
        currCapacity,
      })),
      counts: countCapacities(currLayout),
      prevCounts: null,
    };
  }

  const prevLevelNumber = levelNumber - 1;
  const prevLayout = getLayoutForShiftNumber(prevLevelNumber);

  // World 9 (W9 L2–32): 6 linked Counter Bar stools occupy slotIndices 0..5, followed by plaza tables 6..N
  if (hasCounterBarForLevel(levelNumber)) {
    const isCounterBarIntroShift =
      getWorldForLevel(levelNumber) === 9 && getLevelInWorld(levelNumber) === 2;
    const plazaCurr = currLayout.slice(1);
    const plazaPrev = hasCounterBarForLevel(prevLevelNumber) ? prevLayout.slice(1) : [];
    const barEntries: TableDiffEntry[] = Array.from({ length: 6 }, (_, barIdx) => ({
      slotIndex: barIdx,
      status: isCounterBarIntroShift && barIdx === 0 ? 'ADDED' : 'SAME',
      currCapacity: 6,
    }));
    const plazaEntries: TableDiffEntry[] = plazaCurr.map((currCapacity, idx) => {
      const slotIndex = 6 + idx;
      if (isCounterBarIntroShift) {
        return { slotIndex, status: 'SAME', currCapacity };
      }
      if (idx >= plazaPrev.length) {
        return { slotIndex, status: 'ADDED', currCapacity };
      }
      const prevCap = plazaPrev[idx];
      if (currCapacity > prevCap) {
        return { slotIndex, status: 'UPGRADED', prevCapacity: prevCap, currCapacity };
      }
      if (currCapacity < prevCap) {
        return { slotIndex, status: 'RESIZED', prevCapacity: prevCap, currCapacity };
      }
      return { slotIndex, status: 'SAME', prevCapacity: prevCap, currCapacity };
    });

    return {
      prevLevelNumber,
      currLevelNumber: levelNumber,
      // Do not flicker standard W9 L1 tables over the new Expanded Counter Bar room on W9 L2
      prevCapacities: null,
      entries: [...barEntries, ...plazaEntries],
      counts: countCapacities(currLayout),
      prevCounts: countCapacities(prevLayout),
    };
  }

  const entries: TableDiffEntry[] = currLayout.map((currCapacity, slotIndex) => {
    if (slotIndex >= prevLayout.length) {
      return { slotIndex, status: 'ADDED', currCapacity };
    }
    const prevCap = prevLayout[slotIndex];
    if (currCapacity > prevCap) {
      return { slotIndex, status: 'UPGRADED', prevCapacity: prevCap, currCapacity };
    }
    if (currCapacity < prevCap) {
      return { slotIndex, status: 'RESIZED', prevCapacity: prevCap, currCapacity };
    }
    return { slotIndex, status: 'SAME', prevCapacity: prevCap, currCapacity };
  });

  return {
    prevLevelNumber,
    currLevelNumber: levelNumber,
    prevCapacities: prevLayout,
    entries,
    counts: countCapacities(currLayout),
    prevCounts: countCapacities(prevLayout),
  };
}
