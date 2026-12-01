import React, { useCallback } from 'react';
import type {
  CustomRoomShape,
  FloorSlab,
  RoomCustomizationExtra,
  RoomElevationZone,
} from '../../../../utils/roomCustomizationTypes';
import { soundFX } from '../../../../utils/sound';
import {
  floorSlabToElevationZone,
  resolveCanonicalFloorSlabs,
  RoomSlabBaseBounds,
  storyFromElevation,
  syncExtraWithFloorSlabs,
} from '../../../../utils/editor/floorSlabModel';
import {
  applyShapeToStorySlabs,
  clampSlabElevation,
  sculptFloorSlabsAtPoint,
} from '../../../../utils/editor/floorSlabSculpt';
import {
  AddPlatformOrPitParams,
  buildPlatformOrPitSlab,
  deriveGroundWallsIfAutoWrapped,
  patchFloorSlabInExtra,
} from './floorSlabActionHelpers';
import type { CommitCustomizationExtraFn } from './usePropCustomizationActions';

/**
 * Unified `FloorSlab` custom-shape floor sculpting & platform/pit CRUD actions
 * across 1F, 2F, 3F, raised platforms, and sunken pits.
 */
export function useFloorSculptActions(params: {
  extraRef: React.MutableRefObject<RoomCustomizationExtra>;
  commitExtra: CommitCustomizationExtraFn;
  getBaseBounds?: () => RoomSlabBaseBounds;
}) {
  const { extraRef, commitExtra, getBaseBounds } = params;

  const handleSculptStoryCell = useCallback(
    (input: {
      canonX: number;
      canonY: number;
      story: '1F' | '2F' | '3F';
      elevationY: number;
      mode: 'ADD' | 'CARVE';
      roomBounds: { leftX: number; rightX: number; topY: number; botY: number };
      coalesceUndo?: boolean;
    }): { changed: boolean; affectedSlabId: string | null; removedSlabs: FloorSlab[] } => {
      const cur = extraRef.current;
      const baseSlabs = resolveCanonicalFloorSlabs(
        cur,
        input.roomBounds,
        cur.roomShape ?? 'RECT'
      );
      const res = sculptFloorSlabsAtPoint({
        slabs: baseSlabs,
        canonX: input.canonX,
        canonY: input.canonY,
        story: input.story,
        elevationY: input.elevationY,
        mode: input.mode,
        defaultFloorMaterialId: cur.activeMaterials?.floor,
      });
      if (!res.changed) {
        return { changed: false, affectedSlabId: null, removedSlabs: [] };
      }
      soundFX.playEditorPop(input.mode === 'ADD' ? 1.12 : 0.88);
      commitExtra(
        (prev) => {
          const prevSlabs = resolveCanonicalFloorSlabs(
            prev,
            input.roomBounds,
            prev.roomShape ?? 'RECT'
          );
          const stepRes =
            prev === cur
              ? res
              : sculptFloorSlabsAtPoint({
                  slabs: prevSlabs,
                  canonX: input.canonX,
                  canonY: input.canonY,
                  story: input.story,
                  elevationY: input.elevationY,
                  mode: input.mode,
                  defaultFloorMaterialId: prev.activeMaterials?.floor,
                });
          let next = syncExtraWithFloorSlabs(prev, stepRes.slabs);
          if (input.story === '1F') {
            const nextWalls = deriveGroundWallsIfAutoWrapped(prev, stepRes.slabs);
            if (nextWalls !== undefined) {
              next = { ...next, wallPanels: nextWalls };
            }
          }
          return next;
        },
        {
          coalesceUndo: Boolean(input.coalesceUndo),
          coalesceKey: input.coalesceUndo ? `sculpt:${input.story}:${input.mode}` : undefined,
          label: `${input.mode === 'ADD' ? 'Build' : 'Carve'} ${input.story} Floor`,
          affectedKeys: res.affectedSlabId ? [`elev:${res.affectedSlabId}`] : undefined,
        }
      );
      return {
        changed: true,
        affectedSlabId: res.affectedSlabId,
        removedSlabs: res.removedSlabs,
      };
    },
    [extraRef, commitExtra]
  );

  const handleStampStoryShape = useCallback(
    (input: {
      shape: CustomRoomShape;
      story: '1F' | '2F' | '3F';
      mode?: 'REPLACE_STORY' | 'ADD_STAMP';
      roomBounds: { leftX: number; rightX: number; topY: number; botY: number };
    }): void => {
      soundFX.playEditorPop(1.06);
      commitExtra(
        (prev) => {
          const baseSlabs = resolveCanonicalFloorSlabs(
            prev,
            input.roomBounds,
            prev.roomShape ?? 'RECT'
          );
          const nextSlabs = applyShapeToStorySlabs({
            slabs: baseSlabs,
            shape: input.shape,
            bounds: input.roomBounds,
            story: input.story,
            mode: input.mode ?? 'REPLACE_STORY',
            defaultFloorMaterialId: prev.activeMaterials?.floor,
          });
          let next = syncExtraWithFloorSlabs(prev, nextSlabs);
          if (input.story === '1F') {
            next = { ...next, roomShape: input.shape };
            const nextWalls = deriveGroundWallsIfAutoWrapped(prev, nextSlabs);
            if (nextWalls !== undefined) {
              next = { ...next, wallPanels: nextWalls };
            }
          }
          return next;
        },
        { label: `Stamp ${input.story} ${input.shape}` }
      );
    },
    [commitExtra]
  );

  const handleAddPlatformOrPitSlab = useCallback(
    (input: AddPlatformOrPitParams): FloorSlab => {
      const slab = buildPlatformOrPitSlab(input);
      soundFX.playEditorPop(slab.kind === 'PLATFORM' ? 1.08 : 0.94);
      commitExtra(
        (prev) => {
          const baseSlabs = resolveCanonicalFloorSlabs(
            prev,
            getBaseBounds?.(),
            prev.roomShape ?? 'RECT'
          );
          return syncExtraWithFloorSlabs(prev, [...baseSlabs, slab]);
        },
        { label: `Add ${slab.label}`, affectedKeys: [`elev:${slab.id}`] }
      );
      return slab;
    },
    [commitExtra, getBaseBounds]
  );

  const handleUpdateFloorSlab = useCallback(
    (slabId: string, patch: Partial<FloorSlab>, coalesceUndo = false): void => {
      commitExtra(
        (prev) =>
          patchFloorSlabInExtra(
            prev,
            slabId,
            (s) => {
              const elev =
                typeof patch.elevationY === 'number'
                  ? clampSlabElevation(patch.elevationY)
                  : s.elevationY;
              const kind =
                patch.kind ??
                (elev < -4 ? 'SUNKEN' : s.kind === 'GROUND' ? 'GROUND' : s.kind);
              const story = patch.story ?? storyFromElevation(elev, kind);
              return { ...s, ...patch, elevationY: elev, kind, story };
            },
            getBaseBounds?.()
          ),
        {
          coalesceUndo,
          coalesceKey: coalesceUndo ? `slab:${slabId}` : undefined,
          label: 'Edit Floor',
          affectedKeys: [`elev:${slabId}`],
        }
      );
    },
    [commitExtra, getBaseBounds]
  );

  const handleDeleteFloorSlab = useCallback(
    (slabId: string): void => {
      soundFX.playEditorToss();
      commitExtra(
        (prev) => {
          const baseSlabs = resolveCanonicalFloorSlabs(
            prev,
            getBaseBounds?.(),
            prev.roomShape ?? 'RECT'
          );
          const target = baseSlabs.find((s) => s.id === slabId);
          const groundCount = baseSlabs.filter((s) => s.kind === 'GROUND').length;
          if (!target || (target.kind === 'GROUND' && groundCount <= 1)) {
            return {
              ...prev,
              elevationZones: prev.elevationZones.filter((z) => z.id !== slabId),
              floorZones: (prev.floorZones ?? []).filter((z) => z.id !== slabId),
              zonePortals: (prev.zonePortals ?? []).filter(
                (p) => p.fromZoneId !== slabId && p.toZoneId !== slabId
              ),
            };
          }
          const nextSlabs = baseSlabs.filter((s) => s.id !== slabId);
          let next = syncExtraWithFloorSlabs(prev, nextSlabs);
          next = {
            ...next,
            zonePortals: (prev.zonePortals ?? []).filter(
              (p) => p.fromZoneId !== slabId && p.toZoneId !== slabId
            ),
          };
          if (target.kind === 'GROUND') {
            const nextWalls = deriveGroundWallsIfAutoWrapped(prev, nextSlabs);
            if (nextWalls !== undefined) {
              next = { ...next, wallPanels: nextWalls };
            }
          }
          return next;
        },
        { label: 'Delete Floor', affectedKeys: [`elev:${slabId}`] }
      );
    },
    [commitExtra, getBaseBounds]
  );

  const handleSculptRoomCell = useCallback(
    (
      canonX: number,
      canonY: number,
      mode: 'ADD' | 'CARVE',
      roomBounds: { leftX: number; rightX: number; topY: number; botY: number },
      coalesceUndo = false
    ): boolean =>
      handleSculptStoryCell({
        canonX,
        canonY,
        story: '1F',
        elevationY: 0,
        mode,
        roomBounds,
        coalesceUndo,
      }).changed,
    [handleSculptStoryCell]
  );

  const handleSculptUpperFloorCell = useCallback(
    (
      canonX: number,
      canonY: number,
      elevationY: number,
      mode: 'ADD' | 'CARVE',
      coalesceUndo = false
    ): { changed: boolean; affectedZoneId: string | null; removedZone: RoomElevationZone | null } => {
      const bounds = getBaseBounds?.() ?? { leftX: 12, rightX: 1428, topY: 74, botY: 798 };
      const cur = extraRef.current;
      const story = storyFromElevation(elevationY);
      const baseSlabs = resolveCanonicalFloorSlabs(cur, bounds, cur.roomShape ?? 'RECT');
      const res = sculptFloorSlabsAtPoint({
        slabs: baseSlabs,
        canonX,
        canonY,
        story,
        elevationY,
        mode,
        defaultFloorMaterialId: cur.activeMaterials?.floor,
      });
      if (!res.changed) {
        return { changed: false, affectedZoneId: null, removedZone: null };
      }
      soundFX.playEditorPop(mode === 'ADD' ? 1.12 : 0.88);
      commitExtra(
        (prev) => syncExtraWithFloorSlabs(prev, res.slabs),
        {
          coalesceUndo,
          coalesceKey: coalesceUndo ? `sculpt:${story}:${mode}` : undefined,
          label: `${mode === 'ADD' ? 'Build' : 'Carve'} ${story} Floor`,
          affectedKeys: res.affectedSlabId ? [`elev:${res.affectedSlabId}`] : undefined,
        }
      );
      return {
        changed: true,
        affectedZoneId: res.affectedSlabId,
        removedZone: res.removedSlabs[0] ? floorSlabToElevationZone(res.removedSlabs[0]) : null,
      };
    },
    [extraRef, commitExtra, getBaseBounds]
  );

  const handleToggleAutoWrapContourWalls = useCallback(() => {
    commitExtra(
      (prev) => {
        const nextEnabled = prev.autoWrapContourWalls === false;
        const slabs = resolveCanonicalFloorSlabs(
          prev,
          getBaseBounds?.(),
          prev.roomShape ?? 'RECT'
        );
        const nextWalls = nextEnabled
          ? deriveGroundWallsIfAutoWrapped({ ...prev, autoWrapContourWalls: true }, slabs)
          : prev.wallPanels;
        return {
          ...prev,
          autoWrapContourWalls: nextEnabled,
          ...(nextWalls !== undefined ? { wallPanels: nextWalls } : {}),
        };
      },
      { label: 'Toggle Contour Walls' }
    );
  }, [commitExtra, getBaseBounds]);

  return {
    handleSculptStoryCell,
    handleStampStoryShape,
    handleAddPlatformOrPitSlab,
    handleUpdateFloorSlab,
    handleDeleteFloorSlab,
    handleSculptRoomCell,
    handleSculptUpperFloorCell,
    handleToggleAutoWrapContourWalls,
  };
}
