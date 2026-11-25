import React, { useCallback } from 'react';
import type { WorldWindowStyle } from '../../../../data/themes/types';
import {
  CustomRoomLayout,
  RoomEditorTarget,
  WallSide,
} from '../../../../utils/customRoomLayout';
import { soundFX } from '../../../../utils/sound';

/**
 * Focused wall-fixture actions (hide, paint Scenic Window style/frame/shutter color,
 * and restore hidden Scenic Windows) extracted from `useEditorLayoutActions.ts`.
 */
export function useWallItemEditorActions(params: {
  customRoomLayoutRef: React.RefObject<CustomRoomLayout>;
  applyCustomRoomLayout: (nextLayout: CustomRoomLayout, clampExistingTables?: boolean) => void;
  pushUndoSnapshot: (coalesceMove?: boolean) => void;
  setEditorSelection: React.Dispatch<React.SetStateAction<RoomEditorTarget | null>>;
}) {
  const { customRoomLayoutRef, applyCustomRoomLayout, pushUndoSnapshot, setEditorSelection } =
    params;

  const handleEditorHideWallItem = useCallback(
    (itemId: string, wall: WallSide) => {
      pushUndoSnapshot(false);
      soundFX.playUiBack();
      const cur = customRoomLayoutRef.current;
      const existing = cur.wallItems?.[itemId];
      applyCustomRoomLayout({
        ...cur,
        wallItems: {
          ...(cur.wallItems ?? {}),
          [itemId]: {
            ...(existing ?? {}),
            wall,
            hidden: true,
          },
        },
      });
      setEditorSelection(null);
    },
    [customRoomLayoutRef, pushUndoSnapshot, applyCustomRoomLayout, setEditorSelection]
  );

  const handleEditorPaintWallItem = useCallback(
    (
      itemId: string,
      wall: WallSide,
      patch: { windowStyle?: WorldWindowStyle; frameColor?: string; shutterColor?: string }
    ) => {
      pushUndoSnapshot(false);
      soundFX.playEditorPaint();
      const cur = customRoomLayoutRef.current;
      const existing = cur.wallItems?.[itemId];
      // Preserve existing along/height ONLY if previously moved; omit so unmoved windows stay in place!
      applyCustomRoomLayout({
        ...cur,
        wallItems: {
          ...(cur.wallItems ?? {}),
          [itemId]: {
            ...(existing ?? {}),
            wall,
            hidden: false,
            ...patch,
          },
        },
      });
    },
    [customRoomLayoutRef, pushUndoSnapshot, applyCustomRoomLayout]
  );

  const handleEditorRestoreScenicWindows = useCallback(() => {
    const cur = customRoomLayoutRef.current;
    const prevItems = cur.wallItems ?? {};
    let changed = false;
    const nextItems: typeof prevItems = { ...prevItems };
    for (const [id, tr] of Object.entries(prevItems)) {
      if (id.startsWith('window_3d_') && tr.hidden) {
        nextItems[id] = { ...tr, hidden: false };
        changed = true;
      }
    }
    if (!changed) return false;
    pushUndoSnapshot(false);
    soundFX.playEditorPop(1.06);
    applyCustomRoomLayout({ ...cur, wallItems: nextItems });
    return true;
  }, [customRoomLayoutRef, pushUndoSnapshot, applyCustomRoomLayout]);

  return {
    handleEditorHideWallItem,
    handleEditorPaintWallItem,
    handleEditorRestoreScenicWindows,
  };
}
