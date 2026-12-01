import { useCallback, useState } from 'react';
import {
  cloneRoomCustomizationExtra,
  NamedRoomPreset,
  RoomCustomizationExtra,
} from '../../../../utils/roomCustomizationTypes';
import {
  deleteNamedRoomPreset,
  duplicateNamedRoomPreset,
  loadNamedRoomPresets,
  renameNamedRoomPreset,
  saveNamedRoomPreset,
} from '../../../../utils/roomPresetsStorage';
import {
  CustomRoomLayout,
  SerializedCustomLevelTable,
} from '../../../../utils/customRoomLayout';
import { DioramaRoomSize } from '../../dioramaPerspective';
import { soundFX } from '../../../../utils/sound';

export interface UseRoomNamedPresetsOptions {
  roomSize: DioramaRoomSize;
  customRoomLayout: CustomRoomLayout;
  extra: RoomCustomizationExtra;
  getCurrentTablesSnapshot: () => SerializedCustomLevelTable[];
  onBeforeLoadPreset?: () => void;
  onApplyExtra: (next: RoomCustomizationExtra) => void;
  onApplyPresetRoomAndTables: (
    roomSize: DioramaRoomSize,
    room: CustomRoomLayout,
    tables: SerializedCustomLevelTable[],
    extra?: RoomCustomizationExtra
  ) => void;
}

/** Manages saved named Room Editor presets in localStorage. */
export function useRoomNamedPresets({
  roomSize,
  customRoomLayout,
  extra,
  getCurrentTablesSnapshot,
  onBeforeLoadPreset,
  onApplyExtra,
  onApplyPresetRoomAndTables,
}: UseRoomNamedPresetsOptions) {
  const [presets, setPresets] = useState<NamedRoomPreset[]>(() => loadNamedRoomPresets());
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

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
      onBeforeLoadPreset?.();
      const clonedExtra = cloneRoomCustomizationExtra(preset.extra);
      onApplyExtra(clonedExtra);
      setActivePresetId(preset.id);
      onApplyPresetRoomAndTables(preset.roomSize, preset.room, preset.tables, clonedExtra);
    },
    [onBeforeLoadPreset, onApplyExtra, onApplyPresetRoomAndTables]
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

  return {
    presets,
    activePresetId,
    setActivePresetId,
    handleSavePreset,
    handleLoadPreset,
    handleRenamePreset,
    handleDuplicatePreset,
    handleDeletePreset,
  };
}
