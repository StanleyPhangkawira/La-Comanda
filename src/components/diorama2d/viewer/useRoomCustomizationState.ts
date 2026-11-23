import { useCallback, useRef, useState } from 'react';
import {
  cloneRoomCustomizationExtra,
  createDefaultRoomCustomizationExtra,
  createDefaultRoomLighting,
  CustomRoomShape,
  ElevationMaterialStyle,
  LIGHTING_MOOD_SPECS,
  LightingMoodPreset,
  PlaceablePropKind,
  RoomCustomizationExtra,
  RoomCustomProp,
  RoomElevationZone,
  RoomLightingConfig,
  TableSeatingStyle,
} from '../../../utils/roomCustomizationTypes';
import {
  CustomRoomLayout,
  ROOM_CENTER_X,
  ROOM_CENTER_Y,
  SerializedCustomLevelTable,
} from '../../../utils/customRoomLayout';
import { DioramaRoomSize } from '../dioramaPerspective';
import { soundFX } from '../../../utils/sound';
import type { CrossWorldMaterialCategory } from '../../../utils/editor/crossWorldMaterials';
import type { CrossWorldPropEntry } from '../../../utils/editor/crossWorldPropRegistry';
import type { ZonePortalKind } from '../../../engine/topology/floorZoneGraphTypes';
import {
  autoJoinZonePortal,
  buildPaintedZoneFromDrag,
} from '../../diorama3d/editor/roomPaintDrag3D';
import { useRoomNamedPresets } from './editor/useRoomNamedPresets';

export interface UseRoomCustomizationStateOptions {
  isPlaytestMode?: boolean;
  roomSize: DioramaRoomSize;
  customRoomLayout: CustomRoomLayout;
  getCurrentTablesSnapshot: () => SerializedCustomLevelTable[];
  onApplyPresetRoomAndTables: (
    roomSize: DioramaRoomSize,
    room: CustomRoomLayout,
    tables: SerializedCustomLevelTable[]
  ) => void;
  onBeforeMutate?: (coalesceMove?: boolean) => void;
}

export function useRoomCustomizationState({
  roomSize,
  customRoomLayout,
  getCurrentTablesSnapshot,
  onApplyPresetRoomAndTables,
  onBeforeMutate,
}: UseRoomCustomizationStateOptions) {
  const [extra, setExtra] = useState<RoomCustomizationExtra>(() =>
    createDefaultRoomCustomizationExtra()
  );
  const extraRef = useRef<RoomCustomizationExtra>(extra);
  extraRef.current = extra;
  const [customizationRev, setCustomizationRev] = useState(0);

  const commitExtra = useCallback(
    (
      updater: (prev: RoomCustomizationExtra) => RoomCustomizationExtra,
      opts?: { skipUndo?: boolean; coalesceUndo?: boolean }
    ) => {
      if (!opts?.skipUndo) {
        onBeforeMutate?.(Boolean(opts?.coalesceUndo));
      }
      setExtra((prev) => {
        const next = updater(prev);
        extraRef.current = next;
        return next;
      });
      setCustomizationRev((v) => v + 1);
    },
    [onBeforeMutate]
  );

  const handleRestoreExtraSnapshot = useCallback((snapshot: RoomCustomizationExtra) => {
    const cloned = cloneRoomCustomizationExtra(snapshot);
    extraRef.current = cloned;
    setExtra(cloned);
    setCustomizationRev((v) => v + 1);
  }, []);

  const namedPresets = useRoomNamedPresets({
    roomSize,
    customRoomLayout,
    extra,
    getCurrentTablesSnapshot,
    onApplyExtra: handleRestoreExtraSnapshot,
    onApplyPresetRoomAndTables,
  });

  const handleSetRoomShape = useCallback(
    (shape: CustomRoomShape | null) => {
      soundFX.playEditorPop(1.06);
      commitExtra((prev) => ({ ...prev, roomShape: shape }));
    },
    [commitExtra]
  );

  const handleSetLightingPreset = useCallback(
    (preset: LightingMoodPreset) => {
      soundFX.playUiClick();
      const spec = LIGHTING_MOOD_SPECS[preset];
      commitExtra((prev) => ({
        ...prev,
        lighting: {
          ...prev.lighting,
          preset,
          keyIntensity: spec.defaultKey,
          ambientIntensity: spec.defaultAmbient,
          fixtureGlow: spec.defaultGlow,
        },
      }));
    },
    [commitExtra]
  );

  const handleUpdateLighting = useCallback(
    (patch: Partial<RoomLightingConfig>) => {
      commitExtra((prev) => ({
        ...prev,
        lighting: { ...prev.lighting, ...patch },
      }));
    },
    [commitExtra]
  );

  const handleAddElevationZoneAt = useCallback(
    (
      kind: 'RAISED' | 'SUNKEN',
      rect: { x: number; y: number; w: number; d: number },
      materialStyle?: ElevationMaterialStyle
    ): RoomElevationZone => {
      soundFX.playEditorPop(kind === 'RAISED' ? 1.08 : 0.94);
      const id = `elev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const nextZone: RoomElevationZone = {
        id,
        label: kind === 'RAISED' ? 'Raised Deck' : 'Sunken Bay',
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        w: Math.max(120, Math.round(rect.w)),
        d: Math.max(100, Math.round(rect.d)),
        elevation: kind === 'RAISED' ? 24 : -14,
        hasSteps: kind === 'RAISED',
        hasRailing: true,
        materialStyle: materialStyle ?? (kind === 'RAISED' ? 'WOOD_DECK' : 'BRASS_MEZZANINE'),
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
    [handleAddElevationZoneAt]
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

  const handleAddCustomProp = useCallback(
    (kind: PlaceablePropKind): RoomCustomProp => {
      soundFX.playEditorPop(1.06);
      const id = `prop_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const len = extraRef.current.customProps.length;
      const jitter = (len % 5) * 28 - 56;
      const prop: RoomCustomProp = {
        id,
        kind,
        x: ROOM_CENTER_X + jitter,
        y: ROOM_CENTER_Y + ((len % 3) - 1) * 44,
        rotation: 0,
        scale: 1,
      };
      commitExtra((prev) => ({
        ...prev,
        customProps: [...prev.customProps, prop],
      }));
      return prop;
    },
    [commitExtra]
  );

  const handleAddCrossWorldPropAt = useCallback(
    (
      entry: CrossWorldPropEntry,
      x: number,
      y: number,
      rotation = 0,
      surfaceElevationY = 0
    ): RoomCustomProp => {
      soundFX.playEditorPop(1.1);
      const id = `prop_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const prop: RoomCustomProp = {
        id,
        kind: entry.baseKind,
        x: Math.round(x),
        y: Math.round(y),
        rotation,
        scale: entry.defaultScale,
        variantId: entry.id,
        tintHex: entry.accentHex,
        surfaceElevationY,
      };
      commitExtra((prev) => ({ ...prev, customProps: [...prev.customProps, prop] }));
      return prop;
    },
    [commitExtra]
  );

  const handleAddCrossWorldProp = useCallback(
    (entry: CrossWorldPropEntry, surfaceElevationY = 0): RoomCustomProp => {
      const len = extraRef.current.customProps.length;
      const jitter = (len % 5) * 28 - 56;
      return handleAddCrossWorldPropAt(
        entry,
        ROOM_CENTER_X + jitter,
        ROOM_CENTER_Y + ((len % 3) - 1) * 44,
        0,
        surfaceElevationY
      );
    },
    [handleAddCrossWorldPropAt]
  );

  const handleCloneProp = useCallback(
    (propId: string): RoomCustomProp | null => {
      const src = extraRef.current.customProps.find((p) => p.id === propId);
      if (!src) return null;
      soundFX.playEditorPop(1.16);
      const clone: RoomCustomProp = {
        ...src,
        id: `prop_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        x: src.x + 56,
        y: src.y + 32,
      };
      commitExtra((prev) => ({ ...prev, customProps: [...prev.customProps, clone] }));
      return clone;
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
    [commitExtra]
  );

  const handleUpdateCustomProp = useCallback(
    (propId: string, patch: Partial<RoomCustomProp>, coalesceUndo = false) => {
      commitExtra(
        (prev) => ({
          ...prev,
          customProps: prev.customProps.map((p) => (p.id === propId ? { ...p, ...patch } : p)),
        }),
        { coalesceUndo }
      );
    },
    [commitExtra]
  );

  const handleDeleteCustomProp = useCallback(
    (propId: string) => {
      soundFX.playEditorToss();
      commitExtra((prev) => ({
        ...prev,
        customProps: prev.customProps.filter((p) => p.id !== propId),
      }));
    },
    [commitExtra]
  );

  const handleClearCustomPropsAndZones = useCallback(() => {
    soundFX.playEditorToss();
    commitExtra((prev) => ({
      ...prev,
      elevationZones: [],
      customProps: [],
      floorZones: [],
      zonePortals: [],
    }));
  }, [commitExtra]);

  const handleSetCrossWorldMaterial = useCallback(
    (category: CrossWorldMaterialCategory, swatchId: string) => {
      soundFX.playEditorPaint();
      const field =
        category === 'FLOOR'
          ? 'floor'
          : category === 'WALL'
          ? 'wall'
          : category === 'TABLE'
          ? 'table'
          : category === 'RUG'
          ? 'rug'
          : category === 'WAITING'
          ? 'waiting'
          : 'trim';
      commitExtra((prev) => ({
        ...prev,
        activeMaterials: { ...(prev.activeMaterials ?? {}), [field]: swatchId },
      }));
    },
    [commitExtra]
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
    [commitExtra]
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
    [handlePaintMultiFloorZoneRect]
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
                ? { ...z, elevationY: Math.max(-24, Math.min(96, z.elevationY + deltaY)) }
                : z
            ),
          };
        }
        return {
          ...prev,
          elevationZones: prev.elevationZones.map((z) =>
            z.id === zoneId
              ? { ...z, elevation: Math.max(-26, Math.min(72, z.elevation + deltaY)) }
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

  const handleSetTableSeatingStyle = useCallback(
    (slotIndex: number, style: TableSeatingStyle) => {
      soundFX.playEditorPop(1.06);
      commitExtra((prev) => {
        const nextStyles = { ...prev.tableStylesBySlot };
        if (style === 'STANDARD') {
          delete nextStyles[slotIndex];
        } else {
          nextStyles[slotIndex] = style;
        }
        return { ...prev, tableStylesBySlot: nextStyles };
      });
    },
    [commitExtra]
  );

  const handleResetExtra = useCallback(() => {
    const fresh = createDefaultRoomCustomizationExtra();
    extraRef.current = fresh;
    setExtra(fresh);
    setCustomizationRev((v) => v + 1);
    namedPresets.setActivePresetId(null);
  }, [namedPresets]);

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

  return {
    extra,
    extraRef,
    customizationRev,
    presets: namedPresets.presets,
    activePresetId: namedPresets.activePresetId,
    handleSetRoomShape,
    handleSetLightingPreset,
    handleUpdateLighting,
    handleAddElevationZone,
    handleAddElevationZoneAt,
    handleUpdateElevationZone,
    handleCycleElevationMaterial,
    handleDeleteElevationZone,
    handleCloneElevationZone,
    handleAddCustomProp,
    handleAddCrossWorldProp,
    handleAddCrossWorldPropAt,
    handleCloneProp,
    handleSetCrossWorldMaterial,
    handlePaintMultiFloorZone,
    handlePaintMultiFloorZoneRect,
    handleMoveFloorZone,
    handleNudgeFloorElevation,
    handleRestoreExtraSnapshot,
    handleUpdateCustomProp,
    handleDeleteCustomProp,
    handleClearCustomPropsAndZones,
    handleSetTableSeatingStyle,
    handleResetExtra,
    handleSavePreset: namedPresets.handleSavePreset,
    handleLoadPreset: namedPresets.handleLoadPreset,
    handleRenamePreset: namedPresets.handleRenamePreset,
    handleDuplicatePreset: namedPresets.handleDuplicatePreset,
    handleDeletePreset: namedPresets.handleDeletePreset,
    resetLighting: () =>
      commitExtra((prev) => ({ ...prev, lighting: createDefaultRoomLighting('DEFAULT') })),
  };
}
