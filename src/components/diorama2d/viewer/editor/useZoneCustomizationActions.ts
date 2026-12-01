import React, { useCallback } from 'react';
import {
  DECK_ELEVATION_MAX,
  DECK_ELEVATION_MIN,
  DeckSupportStyle,
  ElevationMaterialStyle,
  FloorSlab,
  RoomCustomizationExtra,
  RoomElevationZone,
} from '../../../../utils/roomCustomizationTypes';
import { ROOM_CENTER_X, ROOM_CENTER_Y } from '../../../../utils/customRoomLayout';
import { soundFX } from '../../../../utils/sound';
import type { ZonePortalKind } from '../../../../engine/topology/floorZoneGraphTypes';
import {
  autoJoinZonePortal,
  buildPaintedZoneFromDrag,
} from '../../../diorama3d/editor/roomPaintDrag3D';
import { getCrossWorldMaterialsByCategory } from '../../../../utils/editor/crossWorldMaterials';
import {
  floorSlabToElevationZone,
  resolveCanonicalFloorSlabs,
  RoomSlabBaseBounds,
  storyFromElevation,
  syncExtraWithFloorSlabs,
} from '../../../../utils/editor/floorSlabModel';
import { translateFloorSlab } from '../../../../utils/editor/floorSlabSculpt';
import {
  applyZonePatchToFloorSlab,
  buildElevationZoneSlab,
  deriveGroundWallsIfAutoWrapped,
  liftZoneCustomProps,
  patchFloorSlabInExtra,
} from './floorSlabActionHelpers';
import { useFloorSculptActions } from './useFloorSculptActions';
import type { CommitCustomizationExtraFn } from './usePropCustomizationActions';

export interface UseZoneCustomizationActionsParams {
  extraRef: React.MutableRefObject<RoomCustomizationExtra>;
  commitExtra: CommitCustomizationExtraFn;
  getBaseBounds?: () => RoomSlabBaseBounds;
}

/**
 * Elevation decks, sunken bays, unified `FloorSlab` mutations, multi-floor wings,
 * and portal auto-joining extracted from `useRoomCustomizationState`.
 */
export function useZoneCustomizationActions({
  extraRef,
  commitExtra,
  getBaseBounds,
}: UseZoneCustomizationActionsParams) {
  const floorSculpt = useFloorSculptActions({ extraRef, commitExtra, getBaseBounds });

  const handleAddElevationZoneAt = useCallback(
    (
      kind: 'RAISED' | 'SUNKEN',
      rect: { x: number; y: number; w: number; d: number },
      materialStyleOrOpts?:
        | ElevationMaterialStyle
        | {
            materialStyle?: ElevationMaterialStyle;
            elevation?: number;
            supportStyle?: DeckSupportStyle;
            floorMaterialId?: string;
            label?: string;
            hasSteps?: boolean;
            hasRailing?: boolean;
            isFreeFloor?: boolean;
          }
    ): RoomElevationZone => {
      soundFX.playEditorPop(kind === 'RAISED' ? 1.08 : 0.94);
      const opts =
        typeof materialStyleOrOpts === 'string'
          ? { materialStyle: materialStyleOrOpts }
          : materialStyleOrOpts ?? {};
      const slab = buildElevationZoneSlab(kind, rect, opts);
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
      return floorSlabToElevationZone(slab);
    },
    [commitExtra, getBaseBounds]
  );

  const handleAddElevationZone = useCallback(
    (kind: 'RAISED' | 'SUNKEN'): RoomElevationZone => {
      const offset = (extraRef.current.elevationZones.length % 4) * 32;
      return handleAddElevationZoneAt(kind, {
        x: ROOM_CENTER_X - 180 + offset,
        y: ROOM_CENTER_Y - 120 + offset * 0.5,
        w: 320,
        d: 210,
      });
    },
    [extraRef, handleAddElevationZoneAt]
  );

  const handleUpdateElevationZone = useCallback(
    (zoneId: string, patch: Partial<RoomElevationZone>, coalesceUndo = false) => {
      commitExtra(
        (prev) =>
          patchFloorSlabInExtra(
            prev,
            zoneId,
            (s) => applyZonePatchToFloorSlab(s, patch),
            getBaseBounds?.()
          ),
        {
          coalesceUndo,
          coalesceKey: coalesceUndo ? `elev:${zoneId}` : undefined,
          label: 'Edit Floor',
          affectedKeys: [`elev:${zoneId}`],
        }
      );
    },
    [commitExtra, getBaseBounds]
  );

  const handleDeleteElevationZone = floorSculpt.handleDeleteFloorSlab;

  const handleCloneElevationZone = useCallback(
    (zoneId: string): RoomElevationZone | null => {
      const cur = extraRef.current;
      const baseSlabs = resolveCanonicalFloorSlabs(
        cur,
        getBaseBounds?.(),
        cur.roomShape ?? 'RECT'
      );
      const srcSlab = baseSlabs.find((s) => s.id === zoneId);
      if (!srcSlab) return null;
      soundFX.playEditorPop(1.12);
      const cloneId = `elev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const clonedSlab: FloorSlab = {
        ...translateFloorSlab(srcSlab, 64, 44),
        id: cloneId,
      };
      commitExtra(
        (prev) => {
          const prevSlabs = resolveCanonicalFloorSlabs(
            prev,
            getBaseBounds?.(),
            prev.roomShape ?? 'RECT'
          );
          const nextSlabs = [...prevSlabs, clonedSlab];
          const synced = syncExtraWithFloorSlabs(prev, nextSlabs);
          if (clonedSlab.kind === 'GROUND') {
            const nextWalls = deriveGroundWallsIfAutoWrapped(prev, nextSlabs);
            if (nextWalls !== undefined) return { ...synced, wallPanels: nextWalls };
          }
          return synced;
        },
        { label: 'Clone Floor', affectedKeys: [`elev:${cloneId}`] }
      );
      return floorSlabToElevationZone(clonedSlab);
    },
    [extraRef, commitExtra, getBaseBounds]
  );

  const handlePaintMultiFloorZoneRect = useCallback(
    (
      portalKind: ZonePortalKind,
      startPt: { x: number; y: number },
      endPt: { x: number; y: number }
    ) => {
      soundFX.playEditorPop(1.08);
      const cur = extraRef.current;
      const zone = buildPaintedZoneFromDrag(startPt, endPt, {
        floorLevel: portalKind === 'archway' ? 0 : 1,
        elevationY: portalKind === 'archway' ? 0 : 36,
        portalKind,
        floorMaterialId: cur.activeMaterials?.floor,
        wallMaterialId: cur.activeMaterials?.wall,
      });
      const portal = autoJoinZonePortal({
        zone,
        neighborZoneId: 'ground',
        anchorTarget: { x: ROOM_CENTER_X, y: ROOM_CENTER_Y },
        portalKind,
      });
      commitExtra(
        (prev) => ({
          ...prev,
          floorZones: [...(prev.floorZones ?? []), zone],
          zonePortals: [...(prev.zonePortals ?? []), portal],
        }),
        { label: 'Add Zone', affectedKeys: [`elev:${zone.id}`] }
      );
      return zone;
    },
    [extraRef, commitExtra]
  );

  const handlePaintMultiFloorZone = useCallback(
    (portalKind: ZonePortalKind) => {
      const idx = (extraRef.current.floorZones ?? []).length;
      const cx = ROOM_CENTER_X + ((idx % 3) - 1) * 180;
      const cy = ROOM_CENTER_Y - 90 + (idx % 2) * 140;
      return handlePaintMultiFloorZoneRect(
        portalKind,
        { x: cx - 120, y: cy - 80 },
        { x: cx + 120, y: cy + 80 }
      );
    },
    [extraRef, handlePaintMultiFloorZoneRect]
  );

  const handleNudgeFloorElevation = useCallback(
    (zoneId: string | null, deltaY: number) => {
      soundFX.playEditorPop(deltaY > 0 ? 1.14 : 0.94);
      commitExtra(
        (prev) => {
          const baseSlabs = resolveCanonicalFloorSlabs(
            prev,
            getBaseBounds?.(),
            prev.roomShape ?? 'RECT'
          );
          const nonGround = baseSlabs.filter((s) => s.kind !== 'GROUND');
          const targetId = zoneId ?? nonGround[nonGround.length - 1]?.id;
          if (!targetId) return prev;
          return patchFloorSlabInExtra(
            prev,
            targetId,
            (s) => {
              const elev = Math.max(
                DECK_ELEVATION_MIN,
                Math.min(DECK_ELEVATION_MAX, s.elevationY + deltaY)
              );
              const kind = elev < -4 ? 'SUNKEN' : s.kind === 'SUNKEN' ? 'PLATFORM' : s.kind;
              return { ...s, elevationY: elev, kind, story: storyFromElevation(elev, kind) };
            },
            getBaseBounds?.()
          );
        },
        { label: 'Change Floor Height', affectedKeys: zoneId ? [`elev:${zoneId}`] : undefined }
      );
    },
    [commitExtra, getBaseBounds]
  );

  const handleMoveFloorZone = useCallback(
    (zoneId: string, nextCx: number, nextCy: number, coalesceUndo = true) => {
      handleUpdateElevationZone(zoneId, { x: nextCx, y: nextCy }, coalesceUndo);
    },
    [handleUpdateElevationZone]
  );

  const handleCycleElevationMaterial = useCallback(
    (zoneId: string) => {
      const order: ElevationMaterialStyle[] = [
        'WOOD_DECK',
        'STONE_TERRACE',
        'BRASS_MEZZANINE',
        'GLASS_SKY',
      ];
      soundFX.playEditorPaint();
      commitExtra(
        (prev) =>
          patchFloorSlabInExtra(
            prev,
            zoneId,
            (s) => {
              const cur = s.materialStyle ?? 'WOOD_DECK';
              const idx = order.indexOf(cur);
              return { ...s, materialStyle: order[(idx + 1) % order.length] };
            },
            getBaseBounds?.()
          ),
        { label: 'Paint Floor Trim', affectedKeys: [`elev:${zoneId}`] }
      );
    },
    [commitExtra, getBaseBounds]
  );

  const handleCycleDeckSupportStyle = useCallback(
    (zoneId: string) => {
      const order: DeckSupportStyle[] = ['AUTO', 'SUPPORTS', 'SOLID'];
      soundFX.playEditorPop(1.04);
      commitExtra(
        (prev) =>
          patchFloorSlabInExtra(
            prev,
            zoneId,
            (s) => {
              const cur = s.supportStyle === 'FLOATING' ? 'AUTO' : s.supportStyle;
              return {
                ...s,
                supportStyle: order[(order.indexOf(cur) + 1) % order.length],
              };
            },
            getBaseBounds?.()
          ),
        { label: 'Change Supports', affectedKeys: [`elev:${zoneId}`] }
      );
    },
    [commitExtra, getBaseBounds]
  );

  const handleSetElevationFloorMaterial = useCallback(
    (zoneId: string, swatchId: string) => {
      soundFX.playEditorPaint();
      commitExtra(
        (prev) =>
          patchFloorSlabInExtra(
            prev,
            zoneId,
            (s) => ({ ...s, floorMaterialId: swatchId }),
            getBaseBounds?.()
          ),
        { label: 'Paint Floor Surface', affectedKeys: [`elev:${zoneId}`] }
      );
    },
    [commitExtra, getBaseBounds]
  );

  const handleCycleElevationFloorTheme = useCallback(
    (zoneId: string) => {
      const floorSwatches = getCrossWorldMaterialsByCategory('FLOOR');
      if (floorSwatches.length === 0) return;
      soundFX.playEditorPaint();
      commitExtra(
        (prev) =>
          patchFloorSlabInExtra(
            prev,
            zoneId,
            (s) => {
              const curIdx = floorSwatches.findIndex((sw) => sw.id === s.floorMaterialId);
              const next = floorSwatches[(curIdx + 1) % floorSwatches.length];
              return { ...s, floorMaterialId: next.id };
            },
            getBaseBounds?.()
          ),
        { label: 'Paint Floor Surface', affectedKeys: [`elev:${zoneId}`] }
      );
    },
    [commitExtra, getBaseBounds]
  );

  const handleUpdateElevationZoneWithProps = useCallback(
    (
      zoneId: string,
      patch: Partial<RoomElevationZone>,
      opts?: { coalesceUndo?: boolean; prevElevation?: number }
    ) => {
      commitExtra(
        (prev) => {
          const baseSlabs = resolveCanonicalFloorSlabs(
            prev,
            getBaseBounds?.(),
            prev.roomShape ?? 'RECT'
          );
          const targetSlab = baseSlabs.find((s) => s.id === zoneId);
          if (!targetSlab) return prev;
          const targetZone = floorSlabToElevationZone(targetSlab);
          const prevElev = opts?.prevElevation ?? targetZone.elevation;
          const nextProps = liftZoneCustomProps(
            prev.customProps,
            targetZone,
            prevElev,
            patch.elevation
          );
          return patchFloorSlabInExtra(
            { ...prev, customProps: nextProps },
            zoneId,
            (s) => applyZonePatchToFloorSlab(s, patch),
            getBaseBounds?.()
          );
        },
        {
          coalesceUndo: Boolean(opts?.coalesceUndo),
          coalesceKey: opts?.coalesceUndo ? `elev:${zoneId}` : undefined,
          label: 'Edit Floor',
          affectedKeys: [`elev:${zoneId}`],
        }
      );
    },
    [commitExtra, getBaseBounds]
  );

  return {
    handleAddElevationZone,
    handleAddElevationZoneAt,
    handleUpdateElevationZone,
    handleUpdateElevationZoneWithProps,
    handleCycleElevationMaterial,
    handleCycleDeckSupportStyle,
    handleSetElevationFloorMaterial,
    handleCycleElevationFloorTheme,
    ...floorSculpt,
    handleDeleteElevationZone,
    handleCloneElevationZone,
    handlePaintMultiFloorZone,
    handlePaintMultiFloorZoneRect,
    handleMoveFloorZone,
    handleNudgeFloorElevation,
  };
}
