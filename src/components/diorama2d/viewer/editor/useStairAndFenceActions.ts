import React, { useCallback } from 'react';
import type {
  FenceStyleId,
  RoomCustomizationExtra,
  RoomFenceRun,
  RoomStaircase,
  StaircaseStyleId,
} from '../../../../utils/roomCustomizationTypes';
import {
  autoSnapStaircaseToFloors,
  clampStaircaseDimensions,
} from '../../../../utils/editor/stairPlacementSolver';
import { soundFX } from '../../../../utils/sound';
import type { CommitCustomizationExtraFn } from './usePropCustomizationActions';

export interface UseStairAndFenceActionsParams {
  extraRef: React.MutableRefObject<RoomCustomizationExtra>;
  commitExtra: CommitCustomizationExtraFn;
}

/**
 * Focused CRUD actions for standalone 12-world staircases (and fence runs in Milestone 5),
 * keeping `useZoneCustomizationActions` lean and well below 500 lines.
 */
export function useStairAndFenceActions({
  extraRef,
  commitExtra,
}: UseStairAndFenceActionsParams) {
  const handleAddStaircaseAt = useCallback(
    (
      styleId: StaircaseStyleId,
      x: number,
      y: number,
      rotationY = 0
    ): RoomStaircase => {
      soundFX.playEditorPop(1.04);
      const snapped = autoSnapStaircaseToFloors({
        x,
        y,
        rotationY,
        zones: extraRef.current.elevationZones,
      });
      const id = `stair_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const stair = clampStaircaseDimensions({
        id,
        styleId,
        x: snapped.x,
        y: snapped.y,
        width: 96,
        run: snapped.run,
        bottomY: snapped.bottomY,
        topY: snapped.topY,
        rotationY: snapped.rotationY,
      });
      commitExtra((prev) => ({
        ...prev,
        staircases: [...(prev.staircases ?? []), stair],
      }));
      return stair;
    },
    [extraRef, commitExtra]
  );

  const handleUpdateStaircase = useCallback(
    (stairId: string, patch: Partial<RoomStaircase>, coalesceUndo = false) => {
      commitExtra(
        (prev) => ({
          ...prev,
          staircases: (prev.staircases ?? []).map((s) =>
            s.id === stairId ? clampStaircaseDimensions({ ...s, ...patch }) : s
          ),
        }),
        { coalesceUndo }
      );
    },
    [commitExtra]
  );

  const handleCloneStaircase = useCallback(
    (stairId: string): RoomStaircase | null => {
      const src = (extraRef.current.staircases ?? []).find((s) => s.id === stairId);
      if (!src) return null;
      soundFX.playEditorPop(1.12);
      const clone: RoomStaircase = {
        ...src,
        id: `stair_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        x: src.x + 72,
        y: src.y + 36,
      };
      commitExtra((prev) => ({
        ...prev,
        staircases: [...(prev.staircases ?? []), clone],
      }));
      return clone;
    },
    [extraRef, commitExtra]
  );

  const handleDeleteStaircase = useCallback(
    (stairId: string) => {
      soundFX.playEditorToss();
      commitExtra((prev) => ({
        ...prev,
        staircases: (prev.staircases ?? []).filter((s) => s.id !== stairId),
      }));
    },
    [commitExtra]
  );

  const handleStartFenceRun = useCallback(
    (styleId: FenceStyleId, startPt: { x: number; y: number }, elevationY = 0): RoomFenceRun => {
      const id = `fence_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const run: RoomFenceRun = {
        id,
        styleId,
        points: [{ x: Math.round(startPt.x), y: Math.round(startPt.y) }],
        elevationY: Math.round(elevationY),
      };
      commitExtra((prev) => ({
        ...prev,
        fences: [...(prev.fences ?? []), run],
      }));
      return run;
    },
    [commitExtra]
  );

  const handleUpdateFenceRun = useCallback(
    (fenceId: string, patch: Partial<RoomFenceRun>, coalesceUndo = false) => {
      commitExtra(
        (prev) => ({
          ...prev,
          fences: (prev.fences ?? []).map((f) => (f.id === fenceId ? { ...f, ...patch } : f)),
        }),
        { coalesceUndo }
      );
    },
    [commitExtra]
  );

  const handleMoveFenceRun = useCallback(
    (
      fenceId: string,
      targetCenterX: number,
      targetCenterY: number,
      coalesceUndo = false,
      surfaceElevationY?: number
    ) => {
      commitExtra(
        (prev) => ({
          ...prev,
          fences: (prev.fences ?? []).map((f) => {
            if (f.id !== fenceId || f.points.length === 0) return f;
            const cx = f.points.reduce((s, p) => s + p.x, 0) / f.points.length;
            const cy = f.points.reduce((s, p) => s + p.y, 0) / f.points.length;
            const dx = Math.round(targetCenterX - cx);
            const dy = Math.round(targetCenterY - cy);
            const nextElev =
              typeof surfaceElevationY === 'number' ? Math.round(surfaceElevationY) : f.elevationY;
            if (dx === 0 && dy === 0 && nextElev === f.elevationY) return f;
            return {
              ...f,
              elevationY: nextElev,
              points: f.points.map((p) => ({ x: p.x + dx, y: p.y + dy })),
            };
          }),
        }),
        { coalesceUndo }
      );
    },
    [commitExtra]
  );

  const handleCloneFenceRun = useCallback(
    (fenceId: string): RoomFenceRun | null => {
      const src = (extraRef.current.fences ?? []).find((f) => f.id === fenceId);
      if (!src) return null;
      soundFX.playEditorPop(1.1);
      const clone: RoomFenceRun = {
        ...src,
        id: `fence_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        points: src.points.map((p) => ({ x: p.x + 56, y: p.y + 40 })),
      };
      commitExtra((prev) => ({
        ...prev,
        fences: [...(prev.fences ?? []), clone],
      }));
      return clone;
    },
    [extraRef, commitExtra]
  );

  const handleDeleteFenceRun = useCallback(
    (fenceId: string) => {
      soundFX.playEditorToss();
      commitExtra((prev) => ({
        ...prev,
        fences: (prev.fences ?? []).filter((f) => f.id !== fenceId),
      }));
    },
    [commitExtra]
  );

  return {
    handleAddStaircaseAt,
    handleUpdateStaircase,
    handleCloneStaircase,
    handleDeleteStaircase,
    handleStartFenceRun,
    handleUpdateFenceRun,
    handleMoveFenceRun,
    handleCloneFenceRun,
    handleDeleteFenceRun,
  };
}
