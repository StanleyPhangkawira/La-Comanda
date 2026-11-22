import React, { useCallback, useRef } from 'react';
import { FloorSimState } from '../../../../engine/floorSimHelpers';
import { TableSlot } from '../../../../types/game';
import { CustomRoomLayout, RoomEditorTarget } from '../../../../utils/customRoomLayout';
import { soundFX } from '../../../../utils/sound';

export interface EditorUndoSnapshot {
  slots: TableSlot[];
  layout: CustomRoomLayout;
}

export function useEditorUndoHistory(params: {
  floorStateRef: React.MutableRefObject<FloorSimState>;
  customRoomLayoutRef: React.MutableRefObject<CustomRoomLayout>;
  commitFloorState: (next: FloorSimState) => void;
  applyCustomRoomLayout: (nextLayout: CustomRoomLayout, clampExistingTables?: boolean) => void;
  setEditorSelection: React.Dispatch<React.SetStateAction<RoomEditorTarget | null>>;
}) {
  const { floorStateRef, customRoomLayoutRef, commitFloorState, applyCustomRoomLayout, setEditorSelection } = params;
  const undoStackRef = useRef<EditorUndoSnapshot[]>([]);
  const redoStackRef = useRef<EditorUndoSnapshot[]>([]);
  const lastMoveUndoTsRef = useRef<number>(0);

  const cloneSlots = useCallback(
    (slots: TableSlot[]): TableSlot[] => slots.map((s) => ({ ...s })),
    []
  );
  const cloneLayout = useCallback(
    (layout: CustomRoomLayout): CustomRoomLayout => JSON.parse(JSON.stringify(layout)),
    []
  );

  const pushUndoSnapshot = useCallback(
    (coalesceMove = false) => {
      const now = Date.now();
      if (coalesceMove && now - lastMoveUndoTsRef.current < 450 && undoStackRef.current.length > 0) {
        lastMoveUndoTsRef.current = now;
        return;
      }
      if (coalesceMove) lastMoveUndoTsRef.current = now;
      undoStackRef.current.push({
        slots: cloneSlots(floorStateRef.current.slots),
        layout: cloneLayout(customRoomLayoutRef.current),
      });
      if (undoStackRef.current.length > 40) undoStackRef.current.shift();
      redoStackRef.current = [];
    },
    [cloneSlots, cloneLayout, floorStateRef, customRoomLayoutRef]
  );

  const handleEditorUndo = useCallback(() => {
    const snap = undoStackRef.current.pop();
    if (!snap) return;
    redoStackRef.current.push({
      slots: cloneSlots(floorStateRef.current.slots),
      layout: cloneLayout(customRoomLayoutRef.current),
    });
    soundFX.playUiClick();
    commitFloorState({ ...floorStateRef.current, slots: cloneSlots(snap.slots) });
    applyCustomRoomLayout(cloneLayout(snap.layout), false);
    setEditorSelection(null);
  }, [cloneSlots, cloneLayout, floorStateRef, customRoomLayoutRef, commitFloorState, applyCustomRoomLayout, setEditorSelection]);

  const handleEditorRedo = useCallback(() => {
    const snap = redoStackRef.current.pop();
    if (!snap) return;
    undoStackRef.current.push({
      slots: cloneSlots(floorStateRef.current.slots),
      layout: cloneLayout(customRoomLayoutRef.current),
    });
    soundFX.playUiClick();
    commitFloorState({ ...floorStateRef.current, slots: cloneSlots(snap.slots) });
    applyCustomRoomLayout(cloneLayout(snap.layout), false);
    setEditorSelection(null);
  }, [cloneSlots, cloneLayout, floorStateRef, customRoomLayoutRef, commitFloorState, applyCustomRoomLayout, setEditorSelection]);

  return { pushUndoSnapshot, handleEditorUndo, handleEditorRedo };
}
