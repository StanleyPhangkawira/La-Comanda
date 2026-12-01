import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TableSlot } from '../../../types/game';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import {
  CROSS_WORLD_PROP_REGISTRY,
  CrossWorldPropEntry,
} from '../../../utils/editor/crossWorldPropRegistry';
import { DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import { useDioramaRoomEditor } from '../../diorama2d/viewer/useDioramaRoomEditor';
import { useRoomCustomizationState } from '../../diorama2d/viewer/useRoomCustomizationState';
import {
  BuildBrushKind,
  EditorDragGuides,
  EditorRadialAnchor,
  EditorTactileFxEvent,
  makeEditorTargetKey,
  PaintBrushSpec,
  RoomEditorToolMode,
  SEAT_PAINT_SWATCHES,
  TABLE_BRUSH_CATALOG,
  TableBrushSpec,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import type { FenceStyleId, StaircaseStyleId } from '../../../utils/roomCustomizationTypes';
import {
  resolveCanonicalFloorSlabs,
  setActiveFloorBuildLevelY,
  STORY_ELEVATION_Y,
} from '../../../utils/editor/floorSlabModel';
import {
  findNeedsStairsBeacons,
  getDefaultStairStyleForWorld,
  NeedsStairsBeacon,
} from '../../../utils/editor/stairPlacementSolver';
import { setActiveFenceBrushBridge } from './useFenceBrushDrag';
import { usePaintArcController } from './usePaintArcController';
import { useEditorShortcutsAndKeys } from './useEditorShortcutsAndKeys';
import { createRoomEditorInteractionStore } from '../../../state/roomEditorInteractionStore';
import { useRoomEditorBrushActions } from './useRoomEditorBrushActions';
import { useEditorWallPanelBridge } from './useEditorWallPanelBridge';
import type { Diorama2DThemeId } from '../../diorama2d/diorama2dThemes';
import { getRoomBounds } from '../../diorama2d/dioramaPerspective';
import {
  resolveEditorHoverWhisperInfo,
  useFixtureBreakFx,
} from './useFixtureBreakFx';
import { soundFX } from '../../../utils/sound';
import { editorSoundFX } from '../../../utils/editor/editorSoundFx';

export interface UseRoomEditorSessionParams {
  isActive: boolean;
  roomSize: DioramaRoomSize;
  worldNumber?: number;
  bonusThemeId?: Diorama2DThemeId | null;
  slots: TableSlot[];
  roomEditor: ReturnType<typeof useDioramaRoomEditor>;
  roomCustomization: ReturnType<typeof useRoomCustomizationState>;
}

export function useRoomEditorSession({
  isActive,
  roomSize,
  worldNumber = 1,
  bonusThemeId = null,
  slots,
  roomEditor,
  roomCustomization,
}: UseRoomEditorSessionParams) {
  const interactionStore = useMemo(() => createRoomEditorInteractionStore(), []);

  const [toolMode, setToolModeRaw] = useState<RoomEditorToolMode>('MOVE');
  const [buildBrush, setBuildBrush] = useState<BuildBrushKind>('ADD_ROOM');
  const [floorBuildStory, setFloorBuildStoryRaw] = useState<'1F' | '2F' | '3F'>('1F');
  const [storyXRayFade, setStoryXRayFade] = useState<boolean>(false);
  const floorBuildLevelY = STORY_ELEVATION_Y[floorBuildStory];
  const setFloorBuildStory = useCallback((story: '1F' | '2F' | '3F') => {
    setFloorBuildStoryRaw(story);
    setActiveFloorBuildLevelY(STORY_ELEVATION_Y[story]);
  }, []);
  const setFloorBuildLevelY = useCallback(
    (elevY: number) => {
      const story: '1F' | '2F' | '3F' = elevY >= 200 ? '3F' : elevY >= 64 ? '2F' : '1F';
      setFloorBuildStory(story);
    },
    [setFloorBuildStory]
  );
  const toggleStoryXRayFade = useCallback(() => {
    setStoryXRayFade((prev) => !prev);
  }, []);
  const [stairStyle, setStairStyle] = useState<StaircaseStyleId>(() =>
    getDefaultStairStyleForWorld(worldNumber)
  );
  const [fenceStyle, setFenceStyle] = useState<FenceStyleId>('fence_wrought_iron');
  const fenceStyleRef = useRef<FenceStyleId>(fenceStyle);
  fenceStyleRef.current = fenceStyle;
  const [tableBrush, setTableBrush] = useState<TableBrushSpec>(TABLE_BRUSH_CATALOG[1]); // 4-Top
  const [propEntry, setPropEntry] = useState<CrossWorldPropEntry>(CROSS_WORLD_PROP_REGISTRY[0]);
  const [paintBrush, setPaintBrush] = useState<PaintBrushSpec>({
    category: 'SEAT',
    label: SEAT_PAINT_SWATCHES[1].label,
    hex: SEAT_PAINT_SWATCHES[1].hex,
    seatColor: SEAT_PAINT_SWATCHES[1].seatColor,
  });
  const [ghostRotation, setGhostRotation] = useState(0);
  const [toastWhisper, setToastWhisper] = useState<string | null>(null);
  const [presetsDrawerOpen, setPresetsDrawerOpen] = useState(false);
  const [isOrbiting, setIsOrbitingRaw] = useState(false);
  const setIsOrbiting = useCallback(
    (next: boolean) => {
      setIsOrbitingRaw(next);
      if (next) {
        interactionStore.setCursor3D(null);
      }
    },
    [interactionStore]
  );
  const [radialAnchor, setRadialAnchor] = useState<EditorRadialAnchor | null>(null);

  const fxSeqRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastWhisper(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastWhisper(null), 1900);
  }, []);

  const triggerFx = useCallback(
    (
      kind: EditorTactileFxEvent['kind'],
      canonX: number,
      canonY: number,
      elevY: number,
      colorHex: string,
      targetKey?: string,
      rippleKeys?: string[]
    ) => {
      fxSeqRef.current += 1;
      interactionStore.pushTactileFx({
        id: fxSeqRef.current,
        kind,
        canonX,
        canonY,
        elevY,
        colorHex,
        targetKey,
        ...(rippleKeys && rippleKeys.length > 0 ? { rippleKeys } : {}),
      });
    },
    [interactionStore]
  );

  const setDragGuides = useCallback(
    (guides: EditorDragGuides | null) => {
      interactionStore.setDragGuides(guides);
    },
    [interactionStore]
  );

  const roomEditorRef = useRef(roomEditor);
  roomEditorRef.current = roomEditor;

  const paintArc = usePaintArcController({
    roomEditor,
    roomCustomization,
    triggerFx,
    showToast,
  });

  const setToolMode = useCallback(
    (next: RoomEditorToolMode) => {
      setToolModeRaw(next);
      interactionStore.setLiveGhost(null);
      setRadialAnchor(null);
      paintArc.setPaintArcAnchor(null);
      if (next === 'BUILD') {
        setBuildBrush((cur) =>
          cur === 'MEZZ_WING' || cur === 'ARCH_WING' ? 'ADD_ROOM' : cur
        );
      } else {
        setBuildBrush('ADD_ROOM');
        setGhostRotation(0);
      }
      if (next !== 'MOVE') {
        roomEditorRef.current.setEditorSelection(null);
      }
      soundFX.playUiClick();
    },
    [interactionStore, paintArc.setPaintArcAnchor]
  );

  useEffect(() => {
    const elevY = STORY_ELEVATION_Y[floorBuildStory];
    setActiveFloorBuildLevelY(elevY);
    interactionStore.setStoryViewState(elevY, storyXRayFade);
  }, [floorBuildStory, storyXRayFade, interactionStore]);

  // Clear transient editor overlays when closing Room Editor
  useEffect(() => {
    if (!isActive) {
      interactionStore.reset();
      setRadialAnchor(null);
      paintArc.setPaintArcAnchor(null);
      setPresetsDrawerOpen(false);
      setToolModeRaw('MOVE');
      setBuildBrush('ADD_ROOM');
      setFloorBuildStoryRaw('1F');
      setActiveFloorBuildLevelY(0);
      setStoryXRayFade(true);
    }
  }, [isActive, interactionStore, paintArc.setPaintArcAnchor]);

  // Keep interaction store's selectedTargetKey synced & close menus when deselected
  useEffect(() => {
    interactionStore.setSelectedTargetKey(makeEditorTargetKey(roomEditor.editorSelection));
    if (!roomEditor.editorSelection) {
      setRadialAnchor(null);
      paintArc.setPaintArcAnchor(null);
    }
  }, [roomEditor.editorSelection, interactionStore, paintArc.setPaintArcAnchor]);

  useEditorWallPanelBridge({
    isActive,
    roomEditorRef,
    roomCustomization,
    triggerFx,
    showToast,
  });

  useEffect(() => {
    if (!isActive) {
      setActiveFenceBrushBridge(null);
      return;
    }
    setActiveFenceBrushBridge({
      startFenceRun: (styleId, startPt, elevY) =>
        roomCustomization.handleStartFenceRun(styleId, startPt, elevY),
      updateFenceRunPoints: (fenceId, points, coalesceUndo) =>
        roomCustomization.handleUpdateFenceRun(fenceId, { points }, coalesceUndo),
      deleteFenceRun: (fenceId) => roomCustomization.handleDeleteFenceRun(fenceId),
      getExtra: () => roomCustomization.extraRef.current,
      getActiveFenceStyle: () => fenceStyleRef.current,
      onPostPopped: (x, y, elevY, colorHex) =>
        triggerFx('STAMP', x, y, elevY, colorHex),
      onSelectFence: (fenceId) =>
        roomEditorRef.current.setEditorSelection({ kind: 'FENCE', fenceId }),
    });
    return () => setActiveFenceBrushBridge(null);
  }, [isActive, roomCustomization, triggerFx]);

  useFixtureBreakFx({
    isActive,
    roomSize,
    worldNumber,
    bonusThemeId,
    wallPanels: roomCustomization.extra.wallPanels,
    roomShape: roomCustomization.extra.roomShape,
    customRoomLayout: roomEditor.customRoomLayout,
    triggerFx,
  });

  const needsStairsBeacons = useMemo<NeedsStairsBeacon[]>(() => {
    if (!isActive) return [];
    const bounds = getRoomBounds(roomSize, roomEditor.customRoomLayout);
    const slabs = resolveCanonicalFloorSlabs(
      roomCustomization.extra,
      {
        leftX: bounds.canonLeftX,
        rightX: bounds.canonRightX,
        topY: bounds.canonTopY,
        botY: bounds.canonBotY,
      },
      roomCustomization.extra.roomShape ?? 'RECT'
    );
    return findNeedsStairsBeacons(slabs, roomCustomization.extra.staircases);
  }, [isActive, roomSize, roomEditor.customRoomLayout, roomCustomization.extra]);

  const handleJumpToStairBeacon = useCallback(
    (beacon: NeedsStairsBeacon) => {
      const targetStory: '1F' | '2F' | '3F' =
        beacon.topY >= 200 ? '3F' : beacon.topY >= 64 ? '2F' : '1F';
      setToolMode('BUILD');
      setBuildBrush('STAIR');
      setFloorBuildStory(targetStory);
      setGhostRotation(beacon.rotationY);
      triggerFx('STAMP', beacon.x, beacon.y, beacon.topY, '#F59E0B', `elev:${beacon.slabId}`);
      showToast(`Place stairs for ${beacon.label}`);
    },
    [setToolMode, setFloorBuildStory, triggerFx, showToast]
  );

  const handleHoverTarget = useCallback(
    (
      target: RoomEditorTarget | null,
      label: string | null,
      clientX?: number,
      clientY?: number
    ) => {
      const key = makeEditorTargetKey(target);
      if (target && label && clientX != null && clientY != null) {
        const tableVal =
          target.kind === 'TABLE'
            ? roomEditorRef.current.editorValidation?.bySlotIndex[target.slotIndex]
            : null;
        const invalidReason = tableVal && !tableVal.isValid ? tableVal.reason : null;
        const info = resolveEditorHoverWhisperInfo(
          target,
          toolMode,
          invalidReason,
          paintBrush.hex,
          roomCustomization.extraRef.current
        );
        interactionStore.setHoveredTarget(key, {
          target,
          label,
          ...(info.sublabel ? { sublabel: info.sublabel } : {}),
          clientX,
          clientY,
          accentHex: info.accentHex,
        });
      } else {
        interactionStore.setHoveredTarget(key, null);
      }
    },
    [interactionStore, paintBrush.hex, roomCustomization, toolMode]
  );

  const brushActions = useRoomEditorBrushActions({
    roomSize,
    slots,
    roomEditor,
    roomCustomization,
    toolMode,
    buildBrush,
    stairStyle,
    tableBrush,
    propEntry,
    paintBrush,
    ghostRotation,
    interactionStore,
    triggerFx,
    showToast,
    onOpenFloorPaintArc: paintArc.openPaintArcForFloor,
  });

  useEditorShortcutsAndKeys({
    isActive,
    slots,
    toolMode,
    buildBrush,
    presetsDrawerOpen,
    radialAnchor,
    hasPaintArcOpen: paintArc.paintArcAnchor !== null,
    roomEditorRef,
    roomCustomization,
    interactionStore,
    setToolMode,
    setToolModeRaw,
    setGhostRotation,
    setRadialAnchor,
    closePaintArc: () => paintArc.setPaintArcAnchor(null),
    setPresetsDrawerOpen,
    onDeleteZoneWithRiders: brushActions.handleDeleteZoneWithRiders,
    triggerFx,
    showToast,
  });

  const handleTargetTap = useCallback(
    (target: RoomEditorTarget, clientX: number, clientY: number) => {
      if (target.kind === 'ROOM_EDGE') return;
      soundFX.playUiClick();
      if (toolMode === 'PAINT') {
        setRadialAnchor(null);
        // Painting tables only paints the currently selected table
        if (target.kind === 'TABLE') {
          const sel = roomEditor.editorSelection;
          if (sel?.kind !== 'TABLE' || sel.slotIndex !== target.slotIndex) {
            roomEditor.setEditorSelection(target);
            paintArc.setPaintArcAnchor(null);
            return;
          }
        }
        paintArc.openPaintArcForTarget(target, clientX, clientY);
        return;
      }
      // Left-click selects only; radial menu opens exclusively on right-click
      paintArc.setPaintArcAnchor(null);
      setRadialAnchor(null);
    },
    [toolMode, roomEditor, paintArc.openPaintArcForTarget, paintArc.setPaintArcAnchor]
  );

  const handleTargetContextMenu = useCallback(
    (target: RoomEditorTarget, clientX: number, clientY: number) => {
      if (target.kind === 'ROOM_EDGE') return;
      soundFX.playUiClick();
      roomEditor.setEditorSelection(target);
      paintArc.setPaintArcAnchor(null);
      setRadialAnchor({ target, screenX: clientX, screenY: clientY });
    },
    [roomEditor, paintArc.setPaintArcAnchor]
  );

  const handleAnchorScreenUpdate = useCallback((screenX: number, screenY: number) => {
    if (!Number.isFinite(screenX) || !Number.isFinite(screenY)) return;
    setRadialAnchor((prev) => {
      if (!prev) return prev;
      if (
        Math.abs(prev.screenX - screenX) < 0.5 &&
        Math.abs(prev.screenY - screenY) < 0.5
      ) {
        return prev;
      }
      return { ...prev, screenX, screenY };
    });
  }, []);

  return {
    interactionStore,
    toolMode,
    setToolMode,
    buildBrush,
    setBuildBrush,
    floorBuildStory,
    setFloorBuildStory,
    storyXRayFade,
    toggleStoryXRayFade,
    needsStairsBeacons,
    handleJumpToStairBeacon,
    floorBuildLevelY,
    setFloorBuildLevelY,
    stairStyle,
    setStairStyle,
    fenceStyle,
    setFenceStyle,
    tableBrush,
    setTableBrush,
    propEntry,
    setPropEntry,
    paintBrush,
    setPaintBrush,
    ghostRotation,
    setGhostRotation,
    setDragGuides,
    toastWhisper,
    presetsDrawerOpen,
    setPresetsDrawerOpen,
    isOrbiting,
    setIsOrbiting,
    radialAnchor,
    setRadialAnchor,
    paintArcAnchor: paintArc.paintArcAnchor,
    setPaintArcAnchor: paintArc.setPaintArcAnchor,
    openPaintArcForTarget: paintArc.openPaintArcForTarget,
    handleApplyPaintArcSwatch: paintArc.applyPaintArcSwatch,
    triggerFx,
    showToast,
    handleHoverTarget,
    handleTargetTap,
    handleTargetContextMenu,
    handleAnchorScreenUpdate,
    ...brushActions,
  };
}

export type RoomEditorSessionHandle = ReturnType<typeof useRoomEditorSession>;
