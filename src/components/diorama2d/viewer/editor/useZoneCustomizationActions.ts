import React, { useCallback } from 'react';
import {
  DECK_ELEVATION_MAX,
  DECK_ELEVATION_MIN,
  DeckSupportStyle,
  ElevationMaterialStyle,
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
  createCellsFromRoomBounds,
  extractClockwiseContourFromCells,
  mutateRoomCells,
} from '../../../../utils/editor/freeformRoomGrid';
import type { CommitCustomizationExtraFn } from './usePropCustomizationActions';

export interface UseZoneCustomizationActionsParams {
  extraRef: React.MutableRefObject<RoomCustomizationExtra>;
  commitExtra: CommitCustomizationExtraFn;
}

/**
 * Elevation decks, sunken bays, multi-floor painted wings, and portal auto-joining
 * extracted from `useRoomCustomizationState`.
 */
export function useZoneCustomizationActions({
  extraRef,
  commitExtra,
}: UseZoneCustomizationActionsParams) {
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
          }
    ): RoomElevationZone => {
      soundFX.playEditorPop(kind === 'RAISED' ? 1.08 : 0.94);
      const opts =
        typeof materialStyleOrOpts === 'string'
          ? { materialStyle: materialStyleOrOpts }
          : materialStyleOrOpts ?? {};
      const id = `elev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const elevRaw = opts.elevation ?? (kind === 'RAISED' ? 28 : -20);
      const elevation = Math.max(DECK_ELEVATION_MIN, Math.min(DECK_ELEVATION_MAX, Math.round(elevRaw)));
      const nextZone: RoomElevationZone = {
        id,
        label:
          opts.label ??
          (elevation < 0 ? 'Sunken Bay' : elevation > 112 ? 'Loft Floor' : 'Raised Deck'),
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        w: Math.max(96, Math.round(rect.w)),
        d: Math.max(84, Math.round(rect.d)),
        elevation,
        hasSteps: elevation > 0,
        hasRailing: true,
        materialStyle:
          opts.materialStyle ?? (kind === 'RAISED' ? 'WOOD_DECK' : 'BRASS_MEZZANINE'),
        supportStyle: opts.supportStyle ?? 'AUTO',
        ...(opts.floorMaterialId ? { floorMaterialId: opts.floorMaterialId } : {}),
      };
      commitExtra((prev) => ({
        ...prev,
        elevationZones: [...prev.elevationZones, nextZone],
      }));
      return nextZone;
    },
    [commitExtra]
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
        (prev) => ({
          ...prev,
          elevationZones: prev.elevationZones.map((z) =>
            z.id === zoneId ? { ...z, ...patch } : z
          ),
        }),
        { coalesceUndo }
      );
    },
    [commitExtra]
  );

  const handleDeleteElevationZone = useCallback(
    (zoneId: string) => {
      soundFX.playEditorToss();
      commitExtra((prev) => ({
        ...prev,
        elevationZones: prev.elevationZones.filter((z) => z.id !== zoneId),
        floorZones: (prev.floorZones ?? []).filter((z) => z.id !== zoneId),
        zonePortals: (prev.zonePortals ?? []).filter(
          (p) => p.fromZoneId !== zoneId && p.toZoneId !== zoneId
        ),
      }));
    },
    [commitExtra]
  );

  const handleCloneElevationZone = useCallback(
    (zoneId: string): RoomElevationZone | null => {
      const src = extraRef.current.elevationZones.find((z) => z.id === zoneId);
      if (!src) return null;
      soundFX.playEditorPop(1.12);
      const clone: RoomElevationZone = {
        ...src,
        id: `elev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        x: src.x + 64,
        y: src.y + 44,
      };
      commitExtra((prev) => ({
        ...prev,
        elevationZones: [...prev.elevationZones, clone],
      }));
      return clone;
    },
    [extraRef, commitExtra]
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
      commitExtra((prev) => ({
        ...prev,
        floorZones: [...(prev.floorZones ?? []), zone],
        zonePortals: [...(prev.zonePortals ?? []), portal],
      }));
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
      commitExtra((prev) => {
        const isFloorZone = zoneId && (prev.floorZones ?? []).some((z) => z.id === zoneId);
        if (!zoneId || isFloorZone) {
          const zones = prev.floorZones ?? [];
          if (zones.length === 0) return prev;
          const targetId = zoneId ?? zones[zones.length - 1].id;
          return {
            ...prev,
            floorZones: zones.map((z) =>
              z.id === targetId
                ? {
                    ...z,
                    elevationY: Math.max(
                      DECK_ELEVATION_MIN,
                      Math.min(DECK_ELEVATION_MAX, z.elevationY + deltaY)
                    ),
                  }
                : z
            ),
          };
        }
        return {
          ...prev,
          elevationZones: prev.elevationZones.map((z) =>
            z.id === zoneId
              ? {
                  ...z,
                  elevation: Math.max(
                    DECK_ELEVATION_MIN,
                    Math.min(DECK_ELEVATION_MAX, z.elevation + deltaY)
                  ),
                }
              : z
          ),
        };
      });
    },
    [commitExtra]
  );

  const handleMoveFloorZone = useCallback(
    (zoneId: string, nextCx: number, nextCy: number, coalesceUndo = true) => {
      commitExtra(
        (prev) => {
          const zones = prev.floorZones ?? [];
          const target = zones.find((z) => z.id === zoneId);
          if (!target) return prev;
          const hw = (target.bounds.right - target.bounds.left) * 0.5;
          const hd = (target.bounds.bottom - target.bounds.top) * 0.5;
          const updatedZone = {
            ...target,
            bounds: {
              left: nextCx - hw,
              right: nextCx + hw,
              top: nextCy - hd,
              bottom: nextCy + hd,
            },
            contour: [
              [nextCx - hw, nextCy - hd],
              [nextCx + hw, nextCy - hd],
              [nextCx + hw, nextCy + hd],
              [nextCx - hw, nextCy + hd],
            ] as Array<[number, number]>,
          };
          const updatedPortals = (prev.zonePortals ?? []).map((p) => {
            if (p.toZoneId !== zoneId && p.fromZoneId !== zoneId) return p;
            return autoJoinZonePortal({
              zone: updatedZone,
              neighborZoneId: p.fromZoneId === zoneId ? p.toZoneId : p.fromZoneId,
              anchorTarget: { x: ROOM_CENTER_X, y: ROOM_CENTER_Y },
              portalKind: p.kind,
              width: p.width,
            });
          });
          return {
            ...prev,
            floorZones: zones.map((z) => (z.id === zoneId ? updatedZone : z)),
            zonePortals: updatedPortals,
          };
        },
        { coalesceUndo }
      );
    },
    [commitExtra]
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
      commitExtra((prev) => ({
        ...prev,
        elevationZones: prev.elevationZones.map((z) => {
          if (z.id !== zoneId) return z;
          const idx = order.indexOf(z.materialStyle);
          return { ...z, materialStyle: order[(idx + 1) % order.length] };
        }),
      }));
    },
    [commitExtra]
  );

  const handleCycleDeckSupportStyle = useCallback(
    (zoneId: string) => {
      const order: DeckSupportStyle[] = ['AUTO', 'SUPPORTS', 'SOLID'];
      soundFX.playEditorPop(1.04);
      commitExtra((prev) => ({
        ...prev,
        elevationZones: prev.elevationZones.map((z) => {
          if (z.id !== zoneId) return z;
          const cur = z.supportStyle ?? 'AUTO';
          return { ...z, supportStyle: order[(order.indexOf(cur) + 1) % order.length] };
        }),
      }));
    },
    [commitExtra]
  );

  const handleSetElevationFloorMaterial = useCallback(
    (zoneId: string, swatchId: string) => {
      soundFX.playEditorPaint();
      commitExtra((prev) => ({
        ...prev,
        elevationZones: prev.elevationZones.map((z) =>
          z.id === zoneId ? { ...z, floorMaterialId: swatchId } : z
        ),
      }));
    },
    [commitExtra]
  );

  const handleCycleElevationFloorTheme = useCallback(
    (zoneId: string) => {
      const floorSwatches = getCrossWorldMaterialsByCategory('FLOOR');
      if (floorSwatches.length === 0) return;
      soundFX.playEditorPaint();
      commitExtra((prev) => ({
        ...prev,
        elevationZones: prev.elevationZones.map((z) => {
          if (z.id !== zoneId) return z;
          const curIdx = floorSwatches.findIndex((s) => s.id === z.floorMaterialId);
          const next = floorSwatches[(curIdx + 1) % floorSwatches.length];
          return { ...z, floorMaterialId: next.id };
        }),
      }));
    },
    [commitExtra]
  );

  const handleUpdateElevationZoneWithProps = useCallback(
    (
      zoneId: string,
      patch: Partial<RoomElevationZone>,
      opts?: { coalesceUndo?: boolean; prevElevation?: number }
    ) => {
      commitExtra(
        (prev) => {
          const target = prev.elevationZones.find((z) => z.id === zoneId);
          if (!target) return prev;
          const nextElev = patch.elevation;
          const prevElev = opts?.prevElevation ?? target.elevation;
          const shouldLiftProps =
            typeof nextElev === 'number' && nextElev !== prevElev;
          const halfW = target.w * 0.5 + 12;
          const halfD = target.d * 0.5 + 12;
          const nextProps = shouldLiftProps
            ? prev.customProps.map((p) => {
                const inside =
                  Math.abs(p.x - target.x) <= halfW &&
                  Math.abs(p.y - target.y) <= halfD;
                const onSurface = Math.abs((p.surfaceElevationY ?? 0) - prevElev) <= 14;
                return inside && onSurface ? { ...p, surfaceElevationY: nextElev } : p;
              })
            : prev.customProps;
          return {
            ...prev,
            elevationZones: prev.elevationZones.map((z) =>
              z.id === zoneId ? { ...z, ...patch } : z
            ),
            customProps: nextProps,
          };
        },
        { coalesceUndo: Boolean(opts?.coalesceUndo) }
      );
    },
    [commitExtra]
  );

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
        (prev) => ({
          ...prev,
          roomCells: res.cells,
          customContour: nextContour,
        }),
        { coalesceUndo }
      );
      return true;
    },
    [extraRef, commitExtra]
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
    handleSculptRoomCell,
    handleDeleteElevationZone,
    handleCloneElevationZone,
    handlePaintMultiFloorZone,
    handlePaintMultiFloorZoneRect,
    handleMoveFloorZone,
    handleNudgeFloorElevation,
  };
}
