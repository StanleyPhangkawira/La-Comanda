import { useEffect, useRef } from 'react';
import type { TableSlot } from '../../../types/game';
import type { RoomEditorInteractionStore } from '../../../state/roomEditorInteractionStore';
import { countDistinctTableUnits } from '../../../utils/editor/counterBarEditorOps';
import type {
  BuildBrushKind,
  EditorRadialAnchor,
  EditorTactileFxEvent,
  RoomEditorToolMode,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import type { useDioramaRoomEditor } from '../../diorama2d/viewer/useDioramaRoomEditor';
import type { useRoomCustomizationState } from '../../diorama2d/viewer/useRoomCustomizationState';
import { soundFX } from '../../../utils/sound';
import { editorSoundFX } from '../../../utils/editor/editorSoundFx';

export interface UseEditorShortcutsParams {
  isActive: boolean;
  slots: TableSlot[];
  toolMode: RoomEditorToolMode;
  buildBrush: BuildBrushKind;
  presetsDrawerOpen: boolean;
  radialAnchor: EditorRadialAnchor | null;
  hasPaintArcOpen: boolean;
  roomEditorRef: React.MutableRefObject<ReturnType<typeof useDioramaRoomEditor>>;
  roomCustomization: ReturnType<typeof useRoomCustomizationState>;
  interactionStore: RoomEditorInteractionStore;
  setToolMode: (mode: RoomEditorToolMode) => void;
  setToolModeRaw: (mode: RoomEditorToolMode) => void;
  setGhostRotation: React.Dispatch<React.SetStateAction<number>>;
  setRadialAnchor: React.Dispatch<React.SetStateAction<EditorRadialAnchor | null>>;
  closePaintArc: () => void;
  setPresetsDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onDeleteZoneWithRiders: (zoneId: string) => void;
  triggerFx: (
    kind: EditorTactileFxEvent['kind'],
    canonX: number,
    canonY: number,
    elevY: number,
    colorHex: string,
    targetKey?: string
  ) => void;
  showToast: (msg: string) => void;
}

/**
 * Tactile Room Editor keyboard shortcuts & quick right-click tap cancel:
 * - Ctrl/Cmd+Z / Shift+Z / Y: Atomic Undo & Redo
 * - Delete / Backspace: Remove any selected table, prop, floor, wall, opening, fence, stair, or fixture
 * - R / Shift+R: Rotate selected prop, staircase, or wall in place (or rotate placement ghost)
 * - 1–7: Switch tools, G: Toggle Grid Snap, Esc / Quick Right-Click Tap: Cancel brush or close menu
 */
export function useEditorShortcutsAndKeys(params: UseEditorShortcutsParams): void {
  const {
    isActive,
    slots,
    toolMode,
    buildBrush,
    presetsDrawerOpen,
    radialAnchor,
    hasPaintArcOpen,
    roomEditorRef,
    roomCustomization,
    interactionStore,
    setToolMode,
    setToolModeRaw,
    setGhostRotation,
    setRadialAnchor,
    closePaintArc,
    setPresetsDrawerOpen,
    onDeleteZoneWithRiders,
    triggerFx,
    showToast,
  } = params;

  const rightDownRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!isActive) return;

    const clearOpenContext = (): boolean => {
      const hasTransient =
        presetsDrawerOpen ||
        radialAnchor !== null ||
        hasPaintArcOpen ||
        roomEditorRef.current.editorSelection !== null ||
        interactionStore.getState().liveGhost !== null;
      if (hasTransient) {
        setRadialAnchor(null);
        closePaintArc();
        roomEditorRef.current.setEditorSelection(null);
        setPresetsDrawerOpen(false);
        interactionStore.setLiveGhost(null);
        soundFX.playUiClick();
        return true;
      }
      if (toolMode !== 'MOVE') {
        setToolModeRaw('MOVE');
        soundFX.playUiClick();
        return true;
      }
      return false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 2) {
        rightDownRef.current = { x: e.clientX, y: e.clientY };
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 2 && rightDownRef.current) {
        const dist = Math.hypot(
          e.clientX - rightDownRef.current.x,
          e.clientY - rightDownRef.current.y
        );
        rightDownRef.current = null;
        // Quick right-click tap (not an orbit drag) cleanly cancels brush / closes floating arc
        // unless a 3D object context menu already handled this right-click.
        if (dist < 6 && !e.defaultPrevented) {
          clearOpenContext();
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          const tr = roomEditorRef.current.handleEditorRedo();
          if (tr) {
            editorSoundFX.playUndoRedo(true);
            showToast(tr.label ? `Redid · ${tr.label}` : 'Redone');
            if (tr.affectedKeys[0]) {
              triggerFx('STRETCH', 720, 436, 16, '#FDE68A', tr.affectedKeys[0]);
            }
          }
        } else {
          const tr = roomEditorRef.current.handleEditorUndo();
          if (tr) {
            editorSoundFX.playUndoRedo(false);
            showToast(tr.label ? `Undid · ${tr.label}` : 'Undone');
            if (tr.affectedKeys[0]) {
              triggerFx('STRETCH', 720, 436, 16, '#BAE6FD', tr.affectedKeys[0]);
            }
          }
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        const tr = roomEditorRef.current.handleEditorRedo();
        if (tr) {
          editorSoundFX.playUndoRedo(true);
          showToast(tr.label ? `Redid · ${tr.label}` : 'Redone');
          if (tr.affectedKeys[0]) {
            triggerFx('STRETCH', 720, 436, 16, '#FDE68A', tr.affectedKeys[0]);
          }
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        const sel = roomEditorRef.current.editorSelection;
        if (!sel) return;
        setRadialAnchor(null);
        closePaintArc();
        if (sel.kind === 'TABLE') {
          const dupIdx = roomEditorRef.current.handleEditorDuplicateTable(sel.slotIndex);
          editorSoundFX.playPlace('WOOD', 1.0);
          const tSlot = slots[sel.slotIndex];
          triggerFx('STAMP', (tSlot?.x ?? 720) + 32, (tSlot?.y ?? 436) + 20, tSlot?.surfaceElevationY ?? 0, '#34D399');
          if (typeof dupIdx === 'number' && dupIdx >= 0) {
            roomEditorRef.current.setEditorSelection({ kind: 'TABLE', slotIndex: dupIdx });
          }
          showToast('Duplicated table');
        } else if (sel.kind === 'PROP') {
          const cloned = roomCustomization.handleCloneProp(sel.propId);
          if (cloned) {
            roomEditorRef.current.setEditorSelection({ kind: 'PROP', propId: cloned.id });
            editorSoundFX.playPlace('SOFT', 0.9);
            triggerFx('STAMP', cloned.x, cloned.y, cloned.surfaceElevationY ?? 0, '#38BDF8', `prop:${cloned.id}`);
            showToast('Duplicated prop');
          }
        } else if (sel.kind === 'ELEVATION') {
          const cloned = roomCustomization.handleCloneElevationZone(sel.zoneId);
          if (cloned) {
            roomEditorRef.current.setEditorSelection({ kind: 'ELEVATION', zoneId: cloned.id });
            editorSoundFX.playPlace('STONE', 1.1);
            triggerFx('STAMP', cloned.x, cloned.y, Math.max(0, cloned.elevation), '#C084FC', `elev:${cloned.id}`);
            showToast('Duplicated floor');
          }
        } else if (sel.kind === 'WALL_PANEL') {
          const cloned = roomCustomization.handleCloneWallPanel(sel.wallId);
          if (cloned) {
            roomEditorRef.current.setEditorSelection({ kind: 'WALL_PANEL', wallId: cloned.id });
            editorSoundFX.playPlace('STONE', 1.1);
            triggerFx('STAMP', cloned.x, cloned.y, cloned.bottomY + 12, '#FDE68A', `wall_panel:${cloned.id}`);
            showToast('Duplicated wall');
          }
        } else if (sel.kind === 'WALL_OPENING') {
          const cloned = roomCustomization.handleCloneWallOpening(sel.wallId, sel.openingId);
          if (cloned) {
            roomEditorRef.current.setEditorSelection({
              kind: 'WALL_OPENING',
              wallId: sel.wallId,
              openingId: cloned.id,
            });
            editorSoundFX.playPlace('WOOD', 1.04);
            showToast(cloned.kind === 'ARCHWAY' ? 'Duplicated archway' : 'Duplicated window');
          }
        } else if (sel.kind === 'STAIR') {
          const cloned = roomCustomization.handleCloneStaircase(sel.stairId);
          if (cloned) {
            roomEditorRef.current.setEditorSelection({ kind: 'STAIR', stairId: cloned.id });
            editorSoundFX.playPlace('WOOD', 1.08);
            triggerFx('STAMP', cloned.x, cloned.y, cloned.bottomY, '#FDE68A', `stair:${cloned.id}`);
            showToast('Duplicated staircase');
          }
        } else if (sel.kind === 'FENCE') {
          const cloned = roomCustomization.handleCloneFenceRun(sel.fenceId);
          if (cloned) {
            roomEditorRef.current.setEditorSelection({ kind: 'FENCE', fenceId: cloned.id });
            editorSoundFX.playPlace('WOOD', 1.0);
            const pt = cloned.points[0];
            if (pt) triggerFx('STAMP', pt.x, pt.y, cloned.elevationY, '#FDE68A', `fence:${cloned.id}`);
            showToast('Duplicated fence');
          }
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (!clearOpenContext()) {
          roomEditorRef.current.handleCloseTableEditor();
        }
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        const sel = roomEditorRef.current.editorSelection;
        if (!sel) return;
        e.preventDefault();
        setRadialAnchor(null);
        closePaintArc();
        if (sel.kind === 'TABLE') {
          if (
            countDistinctTableUnits(slots) > 1 &&
            roomEditorRef.current.handleEditorDeleteTable(sel.slotIndex)
          ) {
            editorSoundFX.playToss();
            roomEditorRef.current.setEditorSelection(null);
            showToast('Removed table');
          } else {
            showToast('Keep at least 1 table');
          }
        } else if (sel.kind === 'PROP') {
          roomCustomization.handleDeleteCustomProp(sel.propId);
          roomEditorRef.current.setEditorSelection(null);
          editorSoundFX.playToss();
          showToast('Removed prop');
        } else if (sel.kind === 'ELEVATION') {
          onDeleteZoneWithRiders(sel.zoneId);
          editorSoundFX.playToss();
          showToast('Removed floor');
        } else if (sel.kind === 'WALL_OPENING') {
          roomCustomization.handleRemoveWallOpening(sel.wallId, sel.openingId);
          roomEditorRef.current.setEditorSelection(null);
          editorSoundFX.playToss();
          showToast('Removed opening');
        } else if (sel.kind === 'WALL_PANEL') {
          roomCustomization.handleDeleteWallPanel(sel.wallId);
          roomEditorRef.current.setEditorSelection(null);
          editorSoundFX.playToss();
          showToast('Removed wall');
        } else if (sel.kind === 'STAIR') {
          roomCustomization.handleDeleteStaircase(sel.stairId);
          roomEditorRef.current.setEditorSelection(null);
          editorSoundFX.playToss();
          showToast('Removed staircase');
        } else if (sel.kind === 'FENCE') {
          roomCustomization.handleDeleteFenceRun(sel.fenceId);
          roomEditorRef.current.setEditorSelection(null);
          editorSoundFX.playToss();
          showToast('Removed fence');
        } else if (sel.kind === 'WALL_ITEM') {
          roomEditorRef.current.handleEditorHideWallItem(sel.itemId, sel.wall);
          editorSoundFX.playToss();
          showToast('Hid wall fixture');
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
      else if (e.key.toLowerCase() === 'r') {
        const dir = e.shiftKey ? -1 : 1;
        const sel = roomEditorRef.current.editorSelection;
        const extra = roomCustomization.extraRef.current;
        if (sel?.kind === 'PROP') {
          const p = extra.customProps.find((cp) => cp.id === sel.propId);
          if (p) {
            roomCustomization.handleUpdateCustomProp(sel.propId, {
              rotation: +(p.rotation + dir * (Math.PI / 4)).toFixed(3),
            });
            soundFX.playEditorPop(1.1);
            return;
          }
        } else if (sel?.kind === 'STAIR') {
          const st = extra.staircases?.find((s) => s.id === sel.stairId);
          if (st) {
            roomCustomization.handleUpdateStaircase(sel.stairId, {
              rotationY: +(st.rotationY + dir * (Math.PI / 2)).toFixed(3),
            });
            soundFX.playEditorPop(1.1);
            return;
          }
        } else if (sel?.kind === 'WALL_PANEL') {
          roomCustomization.handleRotateWallPanel(sel.wallId, dir * (Math.PI / 2));
          soundFX.playEditorPop(1.1);
          return;
        }
        if (toolMode === 'PROPS' || (toolMode === 'BUILD' && buildBrush === 'STAIR')) {
          const step = toolMode === 'BUILD' && buildBrush === 'STAIR' ? Math.PI / 2 : Math.PI / 4;
          setGhostRotation((r) => +(r + dir * step).toFixed(3));
          soundFX.playEditorPop(1.12);
        }
      } else if (e.key.toLowerCase() === 'g') {
        roomEditorRef.current.setEditorSnapGrid((v) => {
          showToast(!v ? 'Grid Snap On' : 'Freeform Snap');
          return !v;
        });
        soundFX.playUiClick();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointerup', onPointerUp, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointerup', onPointerUp, true);
    };
  }, [
    isActive,
    slots,
    toolMode,
    buildBrush,
    presetsDrawerOpen,
    radialAnchor,
    hasPaintArcOpen,
    roomEditorRef,
    roomCustomization,
    interactionStore,
    setToolMode,
    setToolModeRaw,
    setGhostRotation,
    setRadialAnchor,
    closePaintArc,
    setPresetsDrawerOpen,
    onDeleteZoneWithRiders,
    triggerFx,
    showToast,
  ]);
}
