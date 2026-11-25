import React, { useEffect } from 'react';
import type { useDioramaRoomEditor } from '../../diorama2d/viewer/useDioramaRoomEditor';
import type { useRoomCustomizationState } from '../../diorama2d/viewer/useRoomCustomizationState';
import { setActiveWallPanelBridge } from '../../diorama2d/viewer/editor/useWallPanelActions';
import type { EditorTactileFxEvent } from '../../diorama2d/viewer/editor/editorToolTypes';
import { editorSoundFX } from '../../../utils/editor/editorSoundFx';

export interface UseEditorWallPanelBridgeParams {
  isActive: boolean;
  roomEditorRef: React.MutableRefObject<ReturnType<typeof useDioramaRoomEditor>>;
  roomCustomization: ReturnType<typeof useRoomCustomizationState>;
  triggerFx: (
    kind: EditorTactileFxEvent['kind'],
    canonX: number,
    canonY: number,
    elevY: number,
    colorHex: string,
    targetKey?: string,
    rippleKeys?: string[]
  ) => void;
  showToast: (msg: string) => void;
}

/**
 * Registers the live wall-panel & wall-opening bridge used by direct 3D edge handles,
 * carved window/archway tools, default window resizers, and selection action bars.
 */
export function useEditorWallPanelBridge({
  isActive,
  roomEditorRef,
  roomCustomization,
  triggerFx,
  showToast,
}: UseEditorWallPanelBridgeParams) {
  useEffect(() => {
    if (!isActive) {
      setActiveWallPanelBridge(null);
      return;
    }
    setActiveWallPanelBridge({
      addWallPanel: (input) => {
        const created = roomCustomization.handleAddWallPanel(input);
        triggerFx('STAMP', created.x, created.y, 12, '#FDE68A', `wall_panel:${created.id}`);
        return created;
      },
      updateWallPanel: roomCustomization.handleUpdateWallPanel,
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
      carveWallOpeningAt: (wallId, canonX, canonY, elevationY, kind) => {
        const created = roomCustomization.handleCarveWallOpeningAt(
          wallId,
          canonX,
          canonY,
          elevationY,
          kind
        );
        if (created) {
          editorSoundFX.playPlace('STONE', 0.96);
          editorSoundFX.playSnapTick('JOIN');
          triggerFx(
            'STAMP',
            canonX,
            canonY,
            Math.max(12, elevationY),
            '#FDE68A',
            `wall_panel:${wallId}`
          );
          roomEditorRef.current.setEditorSelection({ kind: 'WALL_PANEL', wallId });
          showToast(kind === 'ARCHWAY' ? 'Carved Archway' : 'Carved Window');
        }
        return created;
      },
      resizeWallOpening: roomCustomization.handleResizeWallOpening,
      removeWallOpening: (wallId, openingId) => {
        const w = roomCustomization.extraRef.current.wallPanels?.find((p) => p.id === wallId);
        roomCustomization.handleRemoveWallOpening(wallId, openingId);
        editorSoundFX.playToss();
        if (w) triggerFx('TOSS', w.x, w.y, 48, '#FB7185');
        showToast('Closed opening');
      },
      resizeWallItem: (
        itemId,
        wall,
        scaleX,
        scaleY,
        defaultAlong,
        defaultHeight,
        coalesceUndo = false
      ) => {
        const store = roomEditorRef.current.editorStore;
        store.pushUndoSnapshot(coalesceUndo, 'Resize Window');
        const cur = store.getLayout();
        const prev = cur.wallItems?.[itemId];
        store.setLayout({
          ...cur,
          wallItems: {
            ...(cur.wallItems ?? {}),
            [itemId]: {
              wall: prev?.wall ?? wall,
              along: prev?.along ?? defaultAlong,
              height: prev?.height ?? defaultHeight,
              hidden: false,
              scaleX: Math.max(0.55, Math.min(1.65, +scaleX.toFixed(2))),
              scaleY: Math.max(0.55, Math.min(1.5, +scaleY.toFixed(2))),
            },
          },
        });
      },
      setDragUndoGroup: (active) => {
        if (active) roomEditorRef.current.beginDragUndoGroup();
        else roomEditorRef.current.endDragUndoGroup();
      },
    });
    return () => setActiveWallPanelBridge(null);
  }, [isActive, roomEditorRef, roomCustomization, triggerFx, showToast]);
}
