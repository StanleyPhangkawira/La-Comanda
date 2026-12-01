import { useCallback, useMemo, useRef, useState } from 'react';
import {
  cloneRoomCustomizationExtra,
  createDefaultRoomLighting,
  CustomRoomShape,
  LIGHTING_MOOD_SPECS,
  LightingMoodPreset,
  RoomCustomizationExtra,
  RoomLightingConfig,
} from '../../../utils/roomCustomizationTypes';
import {
  CustomRoomLayout,
  SerializedCustomLevelTable,
} from '../../../utils/customRoomLayout';
import { DioramaRoomSize, getRoomBounds } from '../dioramaPerspective';
import { soundFX } from '../../../utils/sound';
import type { CrossWorldMaterialCategory } from '../../../utils/editor/crossWorldMaterials';
import { syncExtraWithFloorSlabs } from '../../../utils/editor/floorSlabModel';
import { applyShapeToStorySlabs } from '../../../utils/editor/floorSlabSculpt';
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
    tables: SerializedCustomLevelTable[],
    extra?: RoomCustomizationExtra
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
  const customLayoutRef = useRef<CustomRoomLayout>(customRoomLayout);
  customLayoutRef.current = customRoomLayout;
  const [, setFallbackRev] = useState(0);
  const customizationRev = store.getCustomizationRev();

  const getBaseBounds = useCallback(() => {
    const b = getRoomBounds(roomSize, customLayoutRef.current);
    return {
      leftX: b.canonLeftX,
      rightX: b.canonRightX,
      topY: b.canonTopY,
      botY: b.canonBotY,
    };
  }, [roomSize]);

  const commitExtra = useCallback(
    (
      updater: (prev: RoomCustomizationExtra) => RoomCustomizationExtra,
      opts?: {
        skipUndo?: boolean;
        coalesceUndo?: boolean;
        label?: string;
        coalesceKey?: string;
        affectedKeys?: string[];
      }
    ) => {
      if (!externalStore && !opts?.skipUndo) {
        onBeforeMutate?.(Boolean(opts?.coalesceUndo));
      }
      const next = store.setExtra(updater, {
        skipUndo: externalStore ? opts?.skipUndo : true,
        coalesceUndo: opts?.coalesceUndo,
        label: opts?.label,
        coalesceKey: opts?.coalesceKey,
        affectedKeys: opts?.affectedKeys,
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
    onBeforeLoadPreset: () => store.pushUndoSnapshot(false, 'Load Preset'),
    onApplyExtra: handleRestoreExtraSnapshot,
    onApplyPresetRoomAndTables,
  });

  const propActions = usePropCustomizationActions({ extraRef, commitExtra });
  const zoneActions = useZoneCustomizationActions({ extraRef, commitExtra, getBaseBounds });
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
      commitExtra(
        (prev) => {
          const hasAutoWalls = Boolean(prev.wallPanels?.some((w) => w.autoContour));
          const cleanedWalls = hasAutoWalls
            ? prev.wallPanels!.filter((w) => !w.autoContour)
            : prev.wallPanels;
          let next: RoomCustomizationExtra = {
            ...prev,
            roomShape: shape,
            roomCells: undefined,
            customContour: undefined,
            wallPanels:
              hasAutoWalls && cleanedWalls && cleanedWalls.length === 0 ? undefined : cleanedWalls,
          };
          if (prev.floorSlabs && prev.floorSlabs.length > 0) {
            const hasNonGround = prev.floorSlabs.some((s) => s.kind !== 'GROUND');
            if (!shape && !hasNonGround) {
              next = { ...next, floorSlabs: undefined };
            } else {
              const nextSlabs = applyShapeToStorySlabs({
                slabs: prev.floorSlabs,
                shape: shape ?? 'RECT',
                bounds: getBaseBounds(),
                story: '1F',
                mode: 'REPLACE_STORY',
                defaultFloorMaterialId: prev.activeMaterials?.floor,
              });
              next = syncExtraWithFloorSlabs(next, nextSlabs);
              if (!shape) next = { ...next, customContour: undefined };
            }
          }
          return next;
        },
        { label: `Room Shape ${shape ?? 'Default'}` }
      );
    },
    [commitExtra, getBaseBounds]
  );

  const handleSetLightingPreset = useCallback(
    (preset: LightingMoodPreset) => {
      soundFX.playUiClick();
      const spec = LIGHTING_MOOD_SPECS[preset];
      commitExtra(
        (prev) => ({
          ...prev,
          lighting: {
            ...prev.lighting,
            preset,
            keyIntensity: spec.defaultKey,
            ambientIntensity: spec.defaultAmbient,
            fixtureGlow: spec.defaultGlow,
          },
        }),
        { label: 'Set Lighting' }
      );
    },
    [commitExtra]
  );

  const handleUpdateLighting = useCallback(
    (patch: Partial<RoomLightingConfig>) => {
      commitExtra(
        (prev) => ({
          ...prev,
          lighting: { ...prev.lighting, ...patch },
        }),
        { label: 'Adjust Lighting', coalesceUndo: true, coalesceKey: 'lighting' }
      );
    },
    [commitExtra]
  );

  const handleClearCustomPropsAndZones = useCallback(() => {
    soundFX.playEditorToss();
    commitExtra(
      (prev) => {
        const groundOnly = prev.floorSlabs?.filter((s) => s.kind === 'GROUND');
        return {
          ...prev,
          elevationZones: [],
          customProps: [],
          staircases: [],
          fences: [],
          floorZones: [],
          zonePortals: [],
          ...(prev.floorSlabs
            ? { floorSlabs: groundOnly && groundOnly.length > 0 ? groundOnly : undefined }
            : {}),
        };
      },
      { label: 'Clear Props & Decks' }
    );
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
      commitExtra(
        (prev) => {
          const prevFloorMat = prev.activeMaterials?.floor;
          const nextSlabs =
            category === 'FLOOR' && prev.floorSlabs
              ? prev.floorSlabs.map((s) =>
                  s.kind === 'GROUND' && (!s.floorMaterialId || s.floorMaterialId === prevFloorMat)
                    ? { ...s, floorMaterialId: swatchId }
                    : s
                )
              : prev.floorSlabs;
          return {
            ...prev,
            activeMaterials: { ...(prev.activeMaterials ?? {}), [field]: swatchId },
            ...(nextSlabs !== prev.floorSlabs ? { floorSlabs: nextSlabs } : {}),
          };
        },
        { label: `Paint ${category.toLowerCase()}`, affectedKeys: [`material:${field}`] }
      );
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
