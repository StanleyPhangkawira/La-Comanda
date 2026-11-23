import React, { useCallback, useRef, useState } from 'react';
import { FloorSimState } from '../../../../engine/floorSimHelpers';
import { TableSlot } from '../../../../types/game';
import { CustomRoomLayout, RoomEditorTarget } from '../../../../utils/customRoomLayout';
import { RoomCustomizationExtra } from '../../../../utils/roomCustomizationTypes';
import { soundFX } from '../../../../utils/sound';

export interface EditorUndoSnapshot {
  slots: TableSlot[];
  layout: CustomRoomLayout;
  extra?: RoomCustomizationExtra | null;
}

function deepCloneExtra(extra: RoomCustomizationExtra | null | undefined): RoomCustomizationExtra | null {
  if (!extra) return null;
  return JSON.parse(JSON.stringify(extra)) as RoomCustomizationExtra;
}

export function useEditorUndoHistory(params: {
  floorStateRef: React.MutableRefObject<FloorSimState>;
  customRoomLayoutRef: React.MutableRefObject<CustomRoomLayout>;
  customizationExtraRef?: React.MutableRefObject<RoomCustomizationExtra | null>;
  commitFloorState: (next: FloorSimState) => void;
  applyCustomRoomLayout: (nextLayout: CustomRoomLayout, clampExistingTables?: boolean) => void;
  onRestoreCustomizationExtra?: (extra: RoomCustomizationExtra) => void;
  setEditorSelection: React.Dispatch<React.SetStateAction<RoomEditorTarget | null>>;
}) {
  const {
    floorStateRef,
    customRoomLayoutRef,
    customizationExtraRef,
    commitFloorState,
    applyCustomRoomLayout,
    onRestoreCustomizationExtra,
    setEditorSelection,
  } = params;
  const undoStackRef = useRef<EditorUndoSnapshot[]>([]);
  const redoStackRef = useRef<EditorUndoSnapshot[]>([]);
  const lastMoveUndoTsRef = useRef<number>(0);
  const [, setHistoryRev] = useState(0);

  const cloneSlots = useCallback(
    (slots: TableSlot[]): TableSlot[] =>
      slots.map((s) => ({
        ...s,
        seatColors: s.seatColors ? [...s.seatColors] : [],
      })),
    []
  );
  const cloneLayout = useCallback(
    (layout: CustomRoomLayout): CustomRoomLayout => JSON.parse(JSON.stringify(layout)),
    []
  );

  const captureCurrent = useCallback(
    (): EditorUndoSnapshot => ({
      slots: cloneSlots(floorStateRef.current.slots),
      layout: cloneLayout(customRoomLayoutRef.current),
      extra: deepCloneExtra(customizationExtraRef?.current),
    }),
    [cloneSlots, cloneLayout, floorStateRef, customRoomLayoutRef, customizationExtraRef]
  );

  const pushUndoSnapshot = useCallback(
    (coalesceMove = false) => {
      const now = Date.now();
      if (coalesceMove && now - lastMoveUndoTsRef.current < 450 && undoStackRef.current.length > 0) {
        lastMoveUndoTsRef.current = now;
        return;
      }
      if (coalesceMove) lastMoveUndoTsRef.current = now;
      undoStackRef.current.push(captureCurrent());
      if (undoStackRef.current.length > 50) undoStackRef.current.shift();
      redoStackRef.current = [];
      setHistoryRev((n) => n + 1);
    },
    [captureCurrent]
  );

  const handleEditorUndo = useCallback(() => {
    const snap = undoStackRef.current.pop();
    if (!snap) return;
    redoStackRef.current.push(captureCurrent());
    soundFX.playUiBack();
    commitFloorState({ ...floorStateRef.current, slots: cloneSlots(snap.slots) });
    applyCustomRoomLayout(cloneLayout(snap.layout), false);
    if (snap.extra && onRestoreCustomizationExtra) {
      onRestoreCustomizationExtra(deepCloneExtra(snap.extra)!);
    }
    setEditorSelection(null);
    setHistoryRev((n) => n + 1);
  }, [
    captureCurrent,
    cloneSlots,
    cloneLayout,
    floorStateRef,
    commitFloorState,
    applyCustomRoomLayout,
    onRestoreCustomizationExtra,
    setEditorSelection,
  ]);

  const handleEditorRedo = useCallback(() => {
    const snap = redoStackRef.current.pop();
    if (!snap) return;
    undoStackRef.current.push(captureCurrent());
    soundFX.playUiNode();
    commitFloorState({ ...floorStateRef.current, slots: cloneSlots(snap.slots) });
    applyCustomRoomLayout(cloneLayout(snap.layout), false);
    if (snap.extra && onRestoreCustomizationExtra) {
      onRestoreCustomizationExtra(deepCloneExtra(snap.extra)!);
    }
    setEditorSelection(null);
    setHistoryRev((n) => n + 1);
  }, [
    captureCurrent,
    cloneSlots,
    cloneLayout,
    floorStateRef,
    commitFloorState,
    applyCustomRoomLayout,
    onRestoreCustomizationExtra,
    setEditorSelection,
  ]);

  return {
    pushUndoSnapshot,
    handleEditorUndo,
    handleEditorRedo,
    canUndo: undoStackRef.current.length > 0,
    canRedo: redoStackRef.current.length > 0,
  };
}

