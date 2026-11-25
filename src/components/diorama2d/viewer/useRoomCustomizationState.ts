import { useCallback, useMemo, useRef, useState } from 'react';
import {
  cloneRoomCustomizationExtra,
  createDefaultRoomCustomizationExtra,
  createDefaultRoomLighting,
  CustomRoomShape,
  LIGHTING_MOOD_SPECS,
  LightingMoodPreset,
  RoomCustomizationExtra,
  RoomLightingConfig,
  TableSeatingStyle,
} from '../../../utils/roomCustomizationTypes';
import {
  CustomRoomLayout,
  SerializedCustomLevelTable,
} from '../../../utils/customRoomLayout';
import { DioramaRoomSize } from '../dioramaPerspective';
import { soundFX } from '../../../utils/sound';
import type { CrossWorldMaterialCategory } from '../../../utils/editor/crossWorldMaterials';
import {
  createRoomEditorStore,
  RoomEditorStore,
  useRoomEditorDocument,
} from '../../../state/editor/roomEditorStore';
import { useRoomNamedPresets } from './editor/useRoomNamedPresets';
import { usePropCustomizationActions } from './editor/usePropCustomizationActions';
import { useZoneCustomizationActions } from './editor/useZoneCustomizationActions';
import { useWallPanelActions } from './editor/useWallPanelActions';
import { useStairAndFenceActions } from './editor/useStairAndFenceActions';

export interface UseRoomCustomizationStateOptions {
  editorStore?: RoomEditorStore;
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
  editorStore: externalStore,
  roomSize,
  customRoomLayout,
  getCurrentTablesSnapshot,
  onApplyPresetRoomAndTables,
  onBeforeMutate,
}: UseRoomCustomizationStateOptions) {
  const fallbackStore = useMemo(() => createRoomEditorStore(roomSize), []);
  const store = externalStore ?? fallbackStore;
  const doc = useRoomEditorDocument(store);
  const extra = doc.customizationExtra;
  const extraRef = useRef<RoomCustomizationExtra>(extra);
  extraRef.current = extra;
  const [, setFallbackRev] = useState(0);
  const customizationRev = store.getCustomizationRev();

  const commitExtra = useCallback(
    (
      updater: (prev: RoomCustomizationExtra) => RoomCustomizationExtra,
      opts?: { skipUndo?: boolean; coalesceUndo?: boolean }
    ) => {
      if (!externalStore && !opts?.skipUndo) {
        onBeforeMutate?.(Boolean(opts?.coalesceUndo));
      }
      const next = store.setExtra(updater, {
        skipUndo: externalStore ? opts?.skipUndo : true,
        coalesceUndo: opts?.coalesceUndo,
      });
      extraRef.current = next;
      if (!externalStore) setFallbackRev((v) => v + 1);
    },
    [externalStore, store, onBeforeMutate]
  );

  const handleRestoreExtraSnapshot = useCallback(
    (snapshot: RoomCustomizationExtra) => {
      const cloned = cloneRoomCustomizationExtra(snapshot);
      store.restoreExtra(cloned);
      extraRef.current = store.getExtra();
    },
    [store]
  );

  const namedPresets = useRoomNamedPresets({
    roomSize,
    customRoomLayout,
    extra,
    getCurrentTablesSnapshot,
    onBeforeLoadPreset: () => store.pushUndoSnapshot(false),
    onApplyExtra: handleRestoreExtraSnapshot,
    onApplyPresetRoomAndTables,
  });

  const propActions = usePropCustomizationActions({ extraRef, commitExtra });
  const zoneActions = useZoneCustomizationActions({ extraRef, commitExtra });
  const stairFenceActions = useStairAndFenceActions({ extraRef, commitExtra });
  const wallActions = useWallPanelActions({
    roomSize,
    customRoomLayout,
    extraRef,
    commitExtra,
  });

  const handleSetRoomShape = useCallback(
    (shape: CustomRoomShape | null) => {
      soundFX.playEditorPop(1.06);
      commitExtra((prev) => {
        const hasAutoWalls = Boolean(prev.wallPanels?.some((w) => w.autoContour));
        const cleanedWalls = hasAutoWalls
          ? prev.wallPanels!.filter((w) => !w.autoContour)
          : prev.wallPanels;
        return {
          ...prev,
          roomShape: shape,
          roomCells: undefined,
          customContour: undefined,
          wallPanels: hasAutoWalls && cleanedWalls && cleanedWalls.length === 0 ? undefined : cleanedWalls,
        };
      });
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

  const handleClearCustomPropsAndZones = useCallback(() => {
    soundFX.playEditorToss();
    commitExtra((prev) => ({
      ...prev,
      elevationZones: [],
      customProps: [],
      staircases: [],
      fences: [],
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

  const handleResetExtra = useCallback(
    (skipUndo = false) => {
      store.resetExtra({ skipUndo });
      extraRef.current = store.getExtra();
      namedPresets.setActivePresetId(null);
    },
    [store, namedPresets]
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
    ...zoneActions,
    ...propActions,
    ...stairFenceActions,
    ...wallActions,
    handleSetCrossWorldMaterial,
    handleRestoreExtraSnapshot,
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
