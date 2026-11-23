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
  EditorHoverWhisper,
  EditorRadialAnchor,
  EditorTactileFxEvent,
  makeEditorTargetKey,
  PaintBrushSpec,
  RoomEditorToolMode,
  SEAT_PAINT_SWATCHES,
  TABLE_BRUSH_CATALOG,
  TableBrushSpec,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import type { EditorGhostPreviewOptions } from './ghostPreview3D';
import { useRoomEditorBrushActions } from './useRoomEditorBrushActions';
import { soundFX } from '../../../utils/sound';

export interface UseRoomEditorSessionParams {
  isActive: boolean;
  roomSize: DioramaRoomSize;
  slots: TableSlot[];
  roomEditor: ReturnType<typeof useDioramaRoomEditor>;
  roomCustomization: ReturnType<typeof useRoomCustomizationState>;
}

export function useRoomEditorSession({
  isActive,
  roomSize,
  slots,
  roomEditor,
  roomCustomization,
}: UseRoomEditorSessionParams) {
  const [toolMode, setToolModeRaw] = useState<RoomEditorToolMode>('MOVE');
  const [buildBrush, setBuildBrush] = useState<BuildBrushKind>('WALL_PULL');
  const [tableBrush, setTableBrush] = useState<TableBrushSpec>(TABLE_BRUSH_CATALOG[1]); // 4-Top
  const [propEntry, setPropEntry] = useState<CrossWorldPropEntry>(CROSS_WORLD_PROP_REGISTRY[0]);
  const [paintBrush, setPaintBrush] = useState<PaintBrushSpec>({
    category: 'SEAT',
    label: SEAT_PAINT_SWATCHES[1].label,
    hex: SEAT_PAINT_SWATCHES[1].hex,
    seatColor: SEAT_PAINT_SWATCHES[1].seatColor,
  });
  const [ghostRotation, setGhostRotation] = useState(0);
  const [liveGhost, setLiveGhost] = useState<EditorGhostPreviewOptions | null>(null);
  const [dragGuides, setDragGuides] = useState<EditorDragGuides | null>(null);
  const [hoveredTargetKey, setHoveredTargetKey] = useState<string | null>(null);
  const [hoverWhisper, setHoverWhisper] = useState<EditorHoverWhisper | null>(null);
  const [tactileFx, setTactileFx] = useState<EditorTactileFxEvent | null>(null);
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
      setTactileFx({
        id: fxSeqRef.current,
        kind,
        canonX,
        canonY,
        elevY,
        colorHex,
        targetKey,
      });
    },
    []
  );

  const roomEditorRef = useRef(roomEditor);
  roomEditorRef.current = roomEditor;

  const setToolMode = useCallback((next: RoomEditorToolMode) => {
    setToolModeRaw(next);
    setLiveGhost(null);
    setRadialAnchor(null);
    if (next !== 'MOVE') {
      roomEditorRef.current.setEditorSelection(null);
    }
    soundFX.playUiClick();
  }, []);

  // Clear transient editor overlays when closing Room Editor
  useEffect(() => {
    if (!isActive) {
      setLiveGhost(null);
      setDragGuides(null);
      setHoverWhisper(null);
      setHoveredTargetKey(null);
      setRadialAnchor(null);
      setPresetsDrawerOpen(false);
      setToolModeRaw('MOVE');
    }
  }, [isActive]);

  // Clear radial anchor if selection disappears
  useEffect(() => {
    if (!roomEditor.editorSelection) {
      setRadialAnchor(null);
    }
  }, [roomEditor.editorSelection]);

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
          liveGhost !== null;
        if (hasOpenContext) {
          setRadialAnchor(null);
          roomEditorRef.current.setEditorSelection(null);
          setPresetsDrawerOpen(false);
          setToolModeRaw('MOVE');
          setLiveGhost(null);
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
      else if (e.key === '6') setToolMode(toolMode === 'CLONE' ? 'ERASE' : 'CLONE');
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
  }, [isActive, setToolMode, showToast, toolMode, presetsDrawerOpen, radialAnchor, liveGhost]);

  const handleHoverTarget = useCallback(
    (
      target: RoomEditorTarget | null,
      label: string | null,
      clientX?: number,
      clientY?: number
    ) => {
      const key = makeEditorTargetKey(target);
      setHoveredTargetKey(key);
      setDragGuides((prev) => {
        if (!prev && !key) return null;
        if (prev && prev.hoveredTargetKey === key) return prev;
        return { ...(prev ?? {}), hoveredTargetKey: key };
      });
      if (target && label && clientX != null && clientY != null) {
        const sublabel =
          toolMode === 'PAINT'
            ? `Click to paint ${paintBrush.label}`
            : toolMode === 'CLONE'
            ? 'Click to clone'
            : toolMode === 'ERASE'
            ? 'Click to remove'
            : target.kind === 'ROOM_EDGE'
            ? 'Drag to resize room'
            : 'Drag · Tap for options';
        setHoverWhisper({
          target,
          label,
          sublabel,
          clientX,
          clientY,
          accentHex:
            toolMode === 'ERASE' ? '#FB7185' : toolMode === 'PAINT' ? paintBrush.hex : '#FDE68A',
        });
      } else {
        setHoverWhisper(null);
      }
    },
    [paintBrush.hex, paintBrush.label, toolMode]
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
    liveGhost,
    setLiveGhost,
    setHoverWhisper,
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

  const activeDragGuides = useMemo<EditorDragGuides | null>(
    () => (dragGuides || hoveredTargetKey ? { ...(dragGuides ?? {}), hoveredTargetKey } : null),
    [dragGuides, hoveredTargetKey]
  );

  return {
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
    liveGhost,
    activeDragGuides,
    setDragGuides,
    hoveredTargetKey,
    hoverWhisper,
    tactileFx,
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
