import { useCallback, useEffect, useState } from 'react';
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
  setActiveRoomCustomizationExtra,
} from '../../../utils/roomPresetsStorage';
import {
  CustomRoomLayout,
  ROOM_CENTER_X,
  ROOM_CENTER_Y,
  SerializedCustomLevelTable,
} from '../../../utils/customRoomLayout';
import { DioramaRoomSize } from '../dioramaPerspective';
import { soundFX } from '../../../utils/sound';

export interface UseRoomCustomizationStateOptions {
  isPlaytestMode: boolean;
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
  isPlaytestMode,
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

  // Sync active global override strictly during Playtest sessions
  useEffect(() => {
    setActiveRoomCustomizationExtra(isPlaytestMode ? extra : null);
    return () => {
      setActiveRoomCustomizationExtra(null);
    };
  }, [isPlaytestMode, extra]);

  const commitExtra = useCallback(
    (updater: (prev: RoomCustomizationExtra) => RoomCustomizationExtra) => {
      setExtra((prev) => {
        const next = updater(prev);
        if (isPlaytestMode) {
          setActiveRoomCustomizationExtra(next);
        }
        return next;
      });
      setCustomizationRev((v) => v + 1);
    },
    [isPlaytestMode]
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
    }));
  }, [commitExtra]);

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
