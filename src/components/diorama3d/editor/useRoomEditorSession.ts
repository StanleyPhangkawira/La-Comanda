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
import { createRoomEditorInteractionStore } from '../../../state/roomEditorInteractionStore';
import { useRoomEditorBrushActions } from './useRoomEditorBrushActions';
import { setActiveWallPanelBridge } from '../../diorama2d/viewer/editor/useWallPanelActions';
import {
  Diorama2DThemeId,
  getDioramaThemeById,
  getDioramaThemeForWorld,
} from '../../diorama2d/diorama2dThemes';
import { getRoomBounds } from '../../diorama2d/dioramaPerspective';
import {
  getCocinaHoodCanonPose,
  getWallSpecCanonPose,
  isFixtureSupportedByWallPanels,
} from '../../../utils/editor/wallFixtureAttachment';
import { getWorldWallItemSpecs } from '../world1DecorZoneSync';
import { soundFX } from '../../../utils/sound';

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
  const [isOrbiting, setIsOrbiting] = useState(false);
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
      targetKey?: string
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

  const setToolMode = useCallback(
    (next: RoomEditorToolMode) => {
      setToolModeRaw(next);
      interactionStore.setLiveGhost(null);
      setRadialAnchor(null);
      if (next !== 'MOVE') {
        roomEditorRef.current.setEditorSelection(null);
      }
      soundFX.playUiClick();
    },
    [interactionStore]
  );

  // Clear transient editor overlays when closing Room Editor
  useEffect(() => {
    if (!isActive) {
      interactionStore.reset();
      setRadialAnchor(null);
      setPresetsDrawerOpen(false);
      setToolModeRaw('MOVE');
    }
  }, [isActive, interactionStore]);

  // Clear radial anchor if selection disappears
  useEffect(() => {
    if (!roomEditor.editorSelection) {
      setRadialAnchor(null);
    }
  }, [roomEditor.editorSelection]);

  // Register live wall-panel bridge for self-contained 4-way resize handles, radial petals & shortcuts
  useEffect(() => {
    if (!isActive) {
      setActiveWallPanelBridge(null);
      return;
    }
    setActiveWallPanelBridge({
      resizeWallPanel: roomCustomization.handleResizeWallPanel,
      rotateWallPanel: (wallId, deltaRad) => {
        roomCustomization.handleRotateWallPanel(wallId, deltaRad);
        const w = roomCustomization.extraRef.current.wallPanels?.find((p) => p.id === wallId);
        if (w) triggerFx('STRETCH', w.x, w.y, 12, '#FDE68A', `wall_panel:${wallId}`);
      },
      cycleWallMaterial: (wallId) => {
        roomCustomization.handleCycleWallPanelMaterial(wallId);
        const w = roomCustomization.extraRef.current.wallPanels?.find((p) => p.id === wallId);
        if (w) triggerFx('PAINT', w.x, w.y, 24, '#FDE68A', `wall_panel:${wallId}`);
        showToast('Painted wall tile');
      },
      cloneWallPanel: (wallId) => {
        const cloned = roomCustomization.handleCloneWallPanel(wallId);
        if (cloned) {
          triggerFx('STAMP', cloned.x, cloned.y, 12, '#FDE68A', `wall_panel:${cloned.id}`);
          showToast('Cloned wall');
        }
        return cloned;
      },
      deleteWallPanel: (wallId) => {
        const w = roomCustomization.extraRef.current.wallPanels?.find((p) => p.id === wallId);
        roomCustomization.handleDeleteWallPanel(wallId);
        if (w) triggerFx('TOSS', w.x, w.y, 24, '#FB7185');
        showToast('Removed wall');
      },
      setDragUndoGroup: (active) => {
        if (active) roomEditorRef.current.beginDragUndoGroup();
        else roomEditorRef.current.endDragUndoGroup();
      },
    });
    return () => setActiveWallPanelBridge(null);
  }, [isActive, roomCustomization, triggerFx, showToast]);

  // Emit subtle break-puff FX whenever a wall mutation causes attached fixtures or COCINA hood to detach
  const prevSupportedFixturesRef = useRef<Map<string, { x: number; y: number; elevationY: number }>>(
    new Map()
  );
  useEffect(() => {
    if (!isActive) {
      prevSupportedFixturesRef.current.clear();
      return;
    }
    const wallPanels = roomCustomization.extra.wallPanels;
    const layout = roomEditor.customRoomLayout;
    const bounds = getRoomBounds(roomSize, layout);
    const activeTheme = bonusThemeId
      ? getDioramaThemeById(bonusThemeId)
      : getDioramaThemeForWorld(worldNumber);
    const specs = getWorldWallItemSpecs(
      activeTheme,
      roomSize,
      roomCustomization.extra.roomShape,
      true,
      false,
      layout
    );
    const nextSupported = new Map<string, { x: number; y: number; elevationY: number }>();
    for (const spec of specs) {
      const pose = getWallSpecCanonPose(spec, bounds, layout.wallItems);
      if (wallPanels === undefined || isFixtureSupportedByWallPanels(pose, spec.halfW, spec.halfH, wallPanels)) {
        nextSupported.set(spec.id, pose);
      }
    }
    const hoodPose = getCocinaHoodCanonPose(bounds);
    if (
      wallPanels === undefined ||
      isFixtureSupportedByWallPanels(hoodPose, hoodPose.halfW, hoodPose.halfH, wallPanels)
    ) {
      nextSupported.set('cocina_range_hood', hoodPose);
    }

    if (prevSupportedFixturesRef.current.size > 0) {
      let brokeCount = 0;
      for (const [fid, prevPose] of prevSupportedFixturesRef.current.entries()) {
        if (!nextSupported.has(fid)) {
          triggerFx('TOSS', prevPose.x, prevPose.y, prevPose.elevationY, '#FCA5A5');
          brokeCount += 1;
        }
      }
      if (brokeCount > 0) {
        soundFX.playEditorToss();
      }
    }
    prevSupportedFixturesRef.current = nextSupported;
  }, [
    isActive,
    roomSize,
    worldNumber,
    bonusThemeId,
    roomCustomization.extra.wallPanels,
    roomCustomization.extra.roomShape,
    roomEditor.customRoomLayout,
    triggerFx,
  ]);

  // Tactile keyboard shortcuts (1-6, R, G, Esc, Undo/Redo)
  useEffect(() => {
    if (!isActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          roomEditorRef.current.handleEditorRedo();
          showToast('Redone');
        } else {
          roomEditorRef.current.handleEditorUndo();
          showToast('Undone');
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        roomEditorRef.current.handleEditorRedo();
        showToast('Redone');
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        const hasOpenContext =
          presetsDrawerOpen ||
          radialAnchor !== null ||
          roomEditorRef.current.editorSelection !== null ||
          toolMode !== 'MOVE' ||
          interactionStore.getState().liveGhost !== null;
        if (hasOpenContext) {
          setRadialAnchor(null);
          roomEditorRef.current.setEditorSelection(null);
          setPresetsDrawerOpen(false);
          setToolModeRaw('MOVE');
          interactionStore.setLiveGhost(null);
          soundFX.playUiClick();
        } else {
          roomEditorRef.current.handleCloseTableEditor();
        }
        return;
      }
      if (e.key === '1') setToolMode('MOVE');
      else if (e.key === '2') setToolMode('BUILD');
      else if (e.key === '3') setToolMode('TABLES');
      else if (e.key === '4') setToolMode('PROPS');
      else if (e.key === '5') setToolMode('PAINT');
      else if (e.key === '6') setToolMode('CLONE');
      else if (e.key === '7') setToolMode('ERASE');
      else if (e.key.toLowerCase() === 'r' && toolMode === 'PROPS') {
        setGhostRotation((r) => +(r + Math.PI / 4).toFixed(3));
        soundFX.playEditorPop(1.12);
      } else if (e.key.toLowerCase() === 'g') {
        roomEditorRef.current.setEditorSnapGrid((v) => {
          showToast(!v ? 'Grid Snap On' : 'Freeform Snap');
          return !v;
        });
        soundFX.playUiClick();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isActive, setToolMode, showToast, toolMode, presetsDrawerOpen, radialAnchor, interactionStore]);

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
        const sublabel = invalidReason
          ? invalidReason
          : toolMode === 'PAINT'
          ? `Click to paint ${paintBrush.label}`
          : toolMode === 'CLONE'
          ? 'Click to clone'
          : toolMode === 'ERASE'
          ? 'Click to remove'
          : target.kind === 'ROOM_EDGE'
          ? 'Drag to resize room'
          : 'Drag · Tap for options';
        interactionStore.setHoveredTarget(key, {
          target,
          label,
          sublabel,
          clientX,
          clientY,
          accentHex:
            invalidReason || toolMode === 'ERASE'
              ? '#FB7185'
              : toolMode === 'PAINT'
              ? paintBrush.hex
              : '#FDE68A',
        });
      } else {
        interactionStore.setHoveredTarget(key, null);
      }
    },
    [interactionStore, paintBrush.hex, paintBrush.label, toolMode]
  );

  const brushActions = useRoomEditorBrushActions({
    roomSize,
    slots,
    roomEditor,
    roomCustomization,
    toolMode,
    buildBrush,
    tableBrush,
    propEntry,
    paintBrush,
    ghostRotation,
    interactionStore,
    triggerFx,
    showToast,
  });

  const handleTargetTap = useCallback(
    (target: RoomEditorTarget, clientX: number, clientY: number) => {
      if (target.kind === 'ROOM_EDGE') return;
      soundFX.playUiClick();
      setRadialAnchor({ target, screenX: clientX, screenY: clientY });
    },
    []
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
    triggerFx,
    showToast,
    handleHoverTarget,
    handleTargetTap,
    handleAnchorScreenUpdate,
    ...brushActions,
  };
}

export type RoomEditorSessionHandle = ReturnType<typeof useRoomEditorSession>;
