import { type Dispatch, type SetStateAction, useCallback } from 'react';
import { getCourseWorlds } from '../../courses/courseRegistry';
import type { RoomEditorTarget } from '../../utils/customRoomLayout';
import type { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import type { StudioRenderer } from '../diorama2d/viewer/dioramaViewerFixtures';
import type { useDioramaRoomEditor } from '../diorama2d/viewer/useDioramaRoomEditor';
import type { useRoomCustomizationState } from '../diorama2d/viewer/useRoomCustomizationState';
import { dispatchCombinedEditorMoveTarget } from './buildPlaytestFloorProps';

const RENDERER_CYCLE: StudioRenderer[] = ['THREE_D', 'DIORAMA_2D', 'CLASSIC_2D'];

export interface UsePlaytestStudioHandlersParams {
  renderer: StudioRenderer;
  setRenderer: Dispatch<SetStateAction<StudioRenderer>>;
  roomSize: DioramaRoomSize;
  setRoomSize: Dispatch<SetStateAction<DioramaRoomSize>>;
  themeIdx: number;
  setThemeIdx: Dispatch<SetStateAction<number>>;
  setAiScreenshotMode: Dispatch<SetStateAction<boolean>>;
  setAllowOrbitInspect: Dispatch<SetStateAction<boolean>>;
  setShowShiftHud: Dispatch<SetStateAction<boolean>>;
  setControlsCollapsed: Dispatch<SetStateAction<boolean>>;
  setPtShiftStatus: Dispatch<
    SetStateAction<'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER'>
  >;
  roomEditor: ReturnType<typeof useDioramaRoomEditor>;
  roomCustomization: ReturnType<typeof useRoomCustomizationState>;
}

/**
 * Encapsulates Playtest Studio renderer switching, HUD/dock toggles, Room Editor entry,
 * and combined 3D target move dispatch to keep `PlaytestStudioView.tsx` concise.
 */
export function usePlaytestStudioHandlers({
  renderer,
  setRenderer,
  roomSize,
  setRoomSize,
  themeIdx,
  setThemeIdx,
  setAiScreenshotMode,
  setAllowOrbitInspect,
  setShowShiftHud,
  setControlsCollapsed,
  setPtShiftStatus,
  roomEditor,
  roomCustomization,
}: UsePlaytestStudioHandlersParams) {
  const handleCombinedEditorMoveTarget = useCallback(
    (
      target: RoomEditorTarget,
      rawCanonX: number,
      rawCanonY: number,
      opts?: { freeform?: boolean; isInitialDrag?: boolean; surfaceElevationY?: number }
    ) =>
      dispatchCombinedEditorMoveTarget(
        target,
        rawCanonX,
        rawCanonY,
        roomEditor,
        roomCustomization,
        opts
      ),
    [roomEditor, roomCustomization]
  );

  const handleChangeRenderer = useCallback(
    (next: StudioRenderer) => {
      if (next !== 'DIORAMA_2D') setAiScreenshotMode(false);
      if (next === 'CLASSIC_2D') {
        roomEditor.setTableEditorMode(false);
        if (roomSize === 'EXPANDED') setRoomSize('STANDARD');
      }
      if (next !== 'THREE_D' && themeIdx >= getCourseWorlds().length) setThemeIdx(0);
      if (next !== 'THREE_D') setAllowOrbitInspect(false);
      setRenderer(next);
    },
    [roomEditor, roomSize, themeIdx, setAiScreenshotMode, setRoomSize, setThemeIdx, setAllowOrbitInspect, setRenderer]
  );

  const handleCycleRenderer = useCallback(() => {
    const idx = RENDERER_CYCLE.indexOf(renderer);
    handleChangeRenderer(RENDERER_CYCLE[(idx + 1) % RENDERER_CYCLE.length]);
  }, [renderer, handleChangeRenderer]);

  const handleToggleShiftHud = useCallback(() => {
    setShowShiftHud((prev) => {
      const next = !prev;
      setControlsCollapsed(next);
      if (!next) setPtShiftStatus('PLAYING');
      return next;
    });
  }, [setShowShiftHud, setControlsCollapsed, setPtShiftStatus]);

  const handleToggleControlsCollapsed = useCallback(() => {
    setControlsCollapsed((prev) => {
      const next = !prev;
      if (!next) {
        setShowShiftHud(false);
        setPtShiftStatus('PLAYING');
      }
      return next;
    });
  }, [setControlsCollapsed, setShowShiftHud, setPtShiftStatus]);

  const handleOpenRoomEditor = useCallback(() => {
    if (renderer === 'CLASSIC_2D') return;
    if (renderer === 'THREE_D') setAllowOrbitInspect(false);
    setShowShiftHud(false);
    roomEditor.handleOpenTableEditor();
  }, [renderer, roomEditor, setAllowOrbitInspect, setShowShiftHud]);

  return {
    handleCombinedEditorMoveTarget,
    handleChangeRenderer,
    handleCycleRenderer,
    handleToggleShiftHud,
    handleToggleControlsCollapsed,
    handleOpenRoomEditor,
  };
}
