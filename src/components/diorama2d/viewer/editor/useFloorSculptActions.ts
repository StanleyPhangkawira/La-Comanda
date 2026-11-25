import React, { useCallback } from 'react';
import type {
  RoomCustomizationExtra,
  RoomElevationZone,
} from '../../../../utils/roomCustomizationTypes';
import { soundFX } from '../../../../utils/sound';
import {
  createCellsFromRoomBounds,
  extractClockwiseContourFromCells,
  mutateRoomCells,
} from '../../../../utils/editor/freeformRoomGrid';
import { sculptUpperFloorAtCell } from '../../../../utils/editor/upperFloorSculpt';
import { deriveContourPerimeterWallPanels } from '../../../../utils/editor/wallGraphSolver';
import type { CommitCustomizationExtraFn } from './usePropCustomizationActions';

/**
 * Unified custom-shape floor sculpting actions (Ground 1F AND Upper 2F/3F+ floors)
 * extracted from `useZoneCustomizationActions.ts` so every module stays well below 450 lines.
 */
export function useFloorSculptActions(params: {
  extraRef: React.MutableRefObject<RoomCustomizationExtra>;
  commitExtra: CommitCustomizationExtraFn;
}) {
  const { extraRef, commitExtra } = params;

  const handleSculptRoomCell = useCallback(
    (
      canonX: number,
      canonY: number,
      mode: 'ADD' | 'CARVE',
      roomBounds: { leftX: number; rightX: number; topY: number; botY: number },
      coalesceUndo = false
    ): boolean => {
      const cur = extraRef.current;
      const baseCells =
        cur.roomCells && cur.roomCells.length >= 6
          ? cur.roomCells
          : createCellsFromRoomBounds(roomBounds);
      const res = mutateRoomCells(baseCells, canonX, canonY, mode);
      if (!res.changed) return false;
      const nextContour = extractClockwiseContourFromCells(res.cells);
      if (nextContour.length < 4) return false;
      soundFX.playEditorPop(mode === 'ADD' ? 1.12 : 0.88);
      commitExtra(
        (prev) => {
          const shouldWrapWalls = prev.autoWrapContourWalls !== false;
          const nextWallPanels = shouldWrapWalls
            ? deriveContourPerimeterWallPanels(
                nextContour,
                prev.wallPanels,
                prev.activeMaterials?.wall
              )
            : prev.wallPanels;
          return {
            ...prev,
            roomCells: res.cells,
            customContour: nextContour,
            ...(nextWallPanels !== undefined ? { wallPanels: nextWallPanels } : {}),
          };
        },
        { coalesceUndo }
      );
      return true;
    },
    [extraRef, commitExtra]
  );

  const handleSculptUpperFloorCell = useCallback(
    (
      canonX: number,
      canonY: number,
      elevationY: number,
      mode: 'ADD' | 'CARVE',
      coalesceUndo = false
    ): { changed: boolean; affectedZoneId: string | null; removedZone: RoomElevationZone | null } => {
      const cur = extraRef.current;
      const res = sculptUpperFloorAtCell({
        zones: cur.elevationZones,
        canonX,
        canonY,
        elevationY,
        mode,
        defaultFloorMaterialId: cur.activeMaterials?.floor,
      });
      if (!res.changed) {
        return { changed: false, affectedZoneId: res.affectedZoneId, removedZone: null };
      }
      soundFX.playEditorPop(mode === 'ADD' ? 1.12 : 0.88);
      commitExtra(
        (prev) => ({
          ...prev,
          elevationZones: res.zones,
        }),
        { coalesceUndo }
      );
      return { changed: true, affectedZoneId: res.affectedZoneId, removedZone: res.removedZone };
    },
    [extraRef, commitExtra]
  );

  const handleToggleAutoWrapContourWalls = useCallback(() => {
    commitExtra((prev) => {
      const nextEnabled = prev.autoWrapContourWalls === false;
      const hasContour = Boolean(prev.customContour && prev.customContour.length >= 4);
      const nextWallPanels =
        nextEnabled && hasContour
          ? deriveContourPerimeterWallPanels(
              prev.customContour!,
              prev.wallPanels,
              prev.activeMaterials?.wall
            )
          : prev.wallPanels;
      return {
        ...prev,
        autoWrapContourWalls: nextEnabled,
        ...(nextWallPanels !== undefined ? { wallPanels: nextWallPanels } : {}),
      };
    });
  }, [commitExtra]);

  return {
    handleSculptRoomCell,
    handleSculptUpperFloorCell,
    handleToggleAutoWrapContourWalls,
  };
}
