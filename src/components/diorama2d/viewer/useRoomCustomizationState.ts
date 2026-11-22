import { useCallback, useState } from 'react';
import {
  cloneRoomCustomizationExtra,
  createDefaultRoomCustomizationExtra,
  createDefaultRoomLighting,
  CustomRoomShape,
  ElevationMaterialStyle,
  LIGHTING_MOOD_SPECS,
  LightingMoodPreset,
  NamedRoomPreset,
  PlaceablePropKind,
  RoomCustomizationExtra,
  RoomCustomProp,
  RoomElevationZone,
  RoomLightingConfig,
  TableSeatingStyle,
} from '../../../utils/roomCustomizationTypes';
import {
  deleteNamedRoomPreset,
  duplicateNamedRoomPreset,
  loadNamedRoomPresets,
  renameNamedRoomPreset,
  saveNamedRoomPreset,
} from '../../../utils/roomPresetsStorage';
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
}

export function useRoomCustomizationState({
  roomSize,
  customRoomLayout,
  getCurrentTablesSnapshot,
  onApplyPresetRoomAndTables,
}: UseRoomCustomizationStateOptions) {
  const [extra, setExtra] = useState<RoomCustomizationExtra>(() =>
    createDefaultRoomCustomizationExtra()
  );
  const [customizationRev, setCustomizationRev] = useState(0);
  const [presets, setPresets] = useState<NamedRoomPreset[]>(() => loadNamedRoomPresets());
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  const commitExtra = useCallback(
    (updater: (prev: RoomCustomizationExtra) => RoomCustomizationExtra) => {
      setExtra((prev) => updater(prev));
      setCustomizationRev((v) => v + 1);
    },
    []
  );

  const handleSetRoomShape = useCallback(
    (shape: CustomRoomShape | null) => {
      soundFX.playUiClick();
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

  const handleAddElevationZone = useCallback(
    (kind: 'RAISED' | 'SUNKEN'): RoomElevationZone => {
      soundFX.playUiNode();
      const id = `elev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const offset = (extra.elevationZones.length % 4) * 32;
      const nextZone: RoomElevationZone = {
        id,
        label: kind === 'RAISED' ? 'Raised Deck' : 'Sunken Bay',
        x: ROOM_CENTER_X - 180 + offset,
        y: ROOM_CENTER_Y - 120 + offset * 0.5,
        w: 320,
        d: 210,
        elevation: kind === 'RAISED' ? 24 : -14,
        hasSteps: kind === 'RAISED',
        hasRailing: true,
        materialStyle: kind === 'RAISED' ? 'WOOD_DECK' : 'BRASS_MEZZANINE',
      };
      commitExtra((prev) => ({
        ...prev,
        elevationZones: [...prev.elevationZones, nextZone],
      }));
      return nextZone;
    },
    [commitExtra, extra.elevationZones.length]
  );

  const handleUpdateElevationZone = useCallback(
    (zoneId: string, patch: Partial<RoomElevationZone>) => {
      commitExtra((prev) => ({
        ...prev,
        elevationZones: prev.elevationZones.map((z) =>
          z.id === zoneId ? { ...z, ...patch } : z
        ),
      }));
    },
    [commitExtra]
  );

  const handleDeleteElevationZone = useCallback(
    (zoneId: string) => {
      soundFX.playUiBack();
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
      soundFX.playUiNode();
      const id = `prop_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const jitter = (extra.customProps.length % 5) * 28 - 56;
      const prop: RoomCustomProp = {
        id,
        kind,
        x: ROOM_CENTER_X + jitter,
        y: ROOM_CENTER_Y + ((extra.customProps.length % 3) - 1) * 44,
        rotation: 0,
        scale: 1,
      };
      commitExtra((prev) => ({
        ...prev,
        customProps: [...prev.customProps, prop],
      }));
      return prop;
    },
    [commitExtra, extra.customProps.length]
  );

  const handleUpdateCustomProp = useCallback(
    (propId: string, patch: Partial<RoomCustomProp>) => {
      commitExtra((prev) => ({
        ...prev,
        customProps: prev.customProps.map((p) => (p.id === propId ? { ...p, ...patch } : p)),
      }));
    },
    [commitExtra]
  );

  const handleDeleteCustomProp = useCallback(
    (propId: string) => {
      soundFX.playUiBack();
      commitExtra((prev) => ({
        ...prev,
        customProps: prev.customProps.filter((p) => p.id !== propId),
      }));
    },
    [commitExtra]
  );

  const handleClearCustomPropsAndZones = useCallback(() => {
    soundFX.playUiBack();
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
      soundFX.playUiClick();
      const field =
        category === 'FLOOR'
          ? 'floor'
          : category === 'WALL'
          ? 'wall'
          : 'trim';
      commitExtra((prev) => ({
        ...prev,
        activeMaterials: { ...(prev.activeMaterials ?? {}), [field]: swatchId },
      }));
    },
    [commitExtra]
  );

  const handleAddCrossWorldProp = useCallback(
    (entry: CrossWorldPropEntry, surfaceElevationY = 0): RoomCustomProp => {
      soundFX.playUiNode();
      const id = `prop_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const jitter = (extra.customProps.length % 5) * 28 - 56;
      const prop: RoomCustomProp = {
        id,
        kind: entry.baseKind,
        x: ROOM_CENTER_X + jitter,
        y: ROOM_CENTER_Y + ((extra.customProps.length % 3) - 1) * 44,
        rotation: 0,
        scale: entry.defaultScale,
        variantId: entry.id,
        tintHex: entry.accentHex,
        surfaceElevationY,
      };
      commitExtra((prev) => ({ ...prev, customProps: [...prev.customProps, prop] }));
      return prop;
    },
    [commitExtra, extra.customProps.length]
  );

  const handlePaintMultiFloorZone = useCallback(
    (portalKind: ZonePortalKind) => {
      soundFX.playUiNode();
      const idx = (extra.floorZones ?? []).length;
      const cx = ROOM_CENTER_X + ((idx % 3) - 1) * 180;
      const cy = ROOM_CENTER_Y - 90 + (idx % 2) * 140;
      const zone = buildPaintedZoneFromDrag(
        { x: cx - 120, y: cy - 80 },
        { x: cx + 120, y: cy + 80 },
        {
          floorLevel: portalKind === 'archway' ? 0 : 1,
          elevationY: portalKind === 'archway' ? 0 : 38,
          portalKind,
          floorMaterialId: extra.activeMaterials?.floor,
          wallMaterialId: extra.activeMaterials?.wall,
        }
      );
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
    [commitExtra, extra.floorZones, extra.activeMaterials]
  );

  const handleNudgeFloorElevation = useCallback(
    (zoneId: string | null, deltaY: number) => {
      commitExtra((prev) => {
        if (!zoneId) {
          const zones = prev.floorZones ?? [];
          if (zones.length === 0) return prev;
          const targetId = zones[zones.length - 1].id;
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
    (zoneId: string, nextCx: number, nextCy: number) => {
      commitExtra((prev) => {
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
      });
    },
    [commitExtra]
  );

  const handleRestoreExtraSnapshot = useCallback((snapshot: RoomCustomizationExtra) => {
    setExtra(cloneRoomCustomizationExtra(snapshot));
    setCustomizationRev((v) => v + 1);
  }, []);

  const handleSetTableSeatingStyle = useCallback(
    (slotIndex: number, style: TableSeatingStyle) => {
      soundFX.playUiClick();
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
    setExtra(createDefaultRoomCustomizationExtra());
    setCustomizationRev((v) => v + 1);
    setActivePresetId(null);
  }, []);

  const handleSavePreset = useCallback(
    (name: string, overwriteId?: string | null) => {
      soundFX.playUiNode();
      const { presets: next, saved } = saveNamedRoomPreset({
        id: overwriteId ?? null,
        name,
        roomSize,
        room: customRoomLayout,
        tables: getCurrentTablesSnapshot(),
        extra,
      });
      setPresets(next);
      setActivePresetId(saved.id);
      return saved;
    },
    [roomSize, customRoomLayout, getCurrentTablesSnapshot, extra]
  );

  const handleLoadPreset = useCallback(
    (preset: NamedRoomPreset) => {
      soundFX.playUiNode();
      setExtra(cloneRoomCustomizationExtra(preset.extra));
      setCustomizationRev((v) => v + 1);
      setActivePresetId(preset.id);
      onApplyPresetRoomAndTables(preset.roomSize, preset.room, preset.tables);
    },
    [onApplyPresetRoomAndTables]
  );

  const handleRenamePreset = useCallback((id: string, name: string) => {
    setPresets(renameNamedRoomPreset(id, name));
  }, []);

  const handleDuplicatePreset = useCallback((id: string) => {
    soundFX.playUiClick();
    const { presets: next } = duplicateNamedRoomPreset(id);
    setPresets(next);
  }, []);

  const handleDeletePreset = useCallback(
    (id: string) => {
      soundFX.playUiBack();
      setPresets(deleteNamedRoomPreset(id));
      if (activePresetId === id) setActivePresetId(null);
    },
    [activePresetId]
  );

  const handleCycleElevationMaterial = useCallback(
    (zoneId: string) => {
      const order: ElevationMaterialStyle[] = [
        'WOOD_DECK',
        'STONE_TERRACE',
        'BRASS_MEZZANINE',
        'GLASS_SKY',
      ];
      soundFX.playUiClick();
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
    customizationRev,
    presets,
    activePresetId,
    handleSetRoomShape,
    handleSetLightingPreset,
    handleUpdateLighting,
    handleAddElevationZone,
    handleUpdateElevationZone,
    handleCycleElevationMaterial,
    handleDeleteElevationZone,
    handleAddCustomProp,
    handleAddCrossWorldProp,
    handleSetCrossWorldMaterial,
    handlePaintMultiFloorZone,
    handleMoveFloorZone,
    handleNudgeFloorElevation,
    handleRestoreExtraSnapshot,
    handleUpdateCustomProp,
    handleDeleteCustomProp,
    handleClearCustomPropsAndZones,
    handleSetTableSeatingStyle,
    handleResetExtra,
    handleSavePreset,
    handleLoadPreset,
    handleRenamePreset,
    handleDuplicatePreset,
    handleDeletePreset,
    resetLighting: () =>
      commitExtra((prev) => ({ ...prev, lighting: createDefaultRoomLighting('DEFAULT') })),
  };
}
