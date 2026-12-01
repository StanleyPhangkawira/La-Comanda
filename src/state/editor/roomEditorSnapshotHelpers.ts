import type { TableSlot } from '../../types/game';
import {
  cloneRoomCustomizationExtra,
  createDefaultRoomCustomizationExtra,
  RoomCustomizationExtra,
} from '../../utils/roomCustomizationTypes';
import {
  CustomRoomLayout,
  createDefaultCustomRoomLayout,
} from '../../utils/customRoomLayout';
import type { DioramaRoomSize } from '../../components/diorama2d/dioramaPerspective';
import type { EditorCommand, EditorCommandStack } from '../../utils/editor/editorCommandStack';

export interface RoomEditorDocument {
  slots: TableSlot[];
  customRoomLayout: CustomRoomLayout;
  customizationExtra: RoomCustomizationExtra;
}

export interface RoomEditorHistoryStatus {
  canUndo: boolean;
  canRedo: boolean;
  undoCount: number;
  redoCount: number;
  lastUndoLabel: string | null;
  nextRedoLabel: string | null;
}

export interface RoomEditorHistoryTransition {
  doc: RoomEditorDocument;
  label: string;
  affectedKeys: string[];
}

export interface SetExtraOptions {
  skipUndo?: boolean;
  coalesceUndo?: boolean;
  label?: string;
  coalesceKey?: string;
  affectedKeys?: string[];
}

export function cloneEditorSlots(slots: readonly TableSlot[]): TableSlot[] {
  return slots.map((s) => ({
    ...s,
    seatColors: s.seatColors ? [...s.seatColors] : [],
  }));
}

export function cloneEditorLayout(layout: CustomRoomLayout): CustomRoomLayout {
  return JSON.parse(JSON.stringify(layout)) as CustomRoomLayout;
}

export function cloneEditorDocument(doc: RoomEditorDocument): RoomEditorDocument {
  return {
    slots: cloneEditorSlots(doc.slots),
    customRoomLayout: cloneEditorLayout(doc.customRoomLayout),
    customizationExtra: cloneRoomCustomizationExtra(doc.customizationExtra),
  };
}

export function createInitialRoomEditorDocument(
  initialRoomSize: DioramaRoomSize
): RoomEditorDocument {
  return {
    slots: [],
    customRoomLayout: createDefaultCustomRoomLayout(initialRoomSize),
    customizationExtra: createDefaultRoomCustomizationExtra(),
  };
}

export interface SnapBox {
  before: RoomEditorDocument;
  after: RoomEditorDocument | null;
  coalesceKey?: string;
  ts: number;
}

export function createSnapBoxCommand(params: {
  id: string;
  label: string;
  coalesceKey?: string;
  affectedKeys?: string[];
  box: SnapBox;
  getDoc: () => RoomEditorDocument;
  applyDoc: (next: RoomEditorDocument) => void;
}): EditorCommand {
  const { id, label, coalesceKey, affectedKeys, box, getDoc, applyDoc } = params;
  return {
    id,
    label,
    coalesceKey,
    affectedKeys,
    execute: () => {
      if (!box.after) return;
      applyDoc(cloneEditorDocument(box.after));
    },
    undo: () => {
      box.after = cloneEditorDocument(getDoc());
      applyDoc(cloneEditorDocument(box.before));
    },
  };
}

export function computeHistoryStatus(commandStack: EditorCommandStack): RoomEditorHistoryStatus {
  const summary = commandStack.getHistorySummary();
  return {
    canUndo: commandStack.canUndo(),
    canRedo: commandStack.canRedo(),
    undoCount: summary.undoCount,
    redoCount: summary.redoCount,
    lastUndoLabel: summary.lastLabel,
    nextRedoLabel: summary.nextRedoLabel,
  };
}

export function areHistoryStatusesEqual(
  a: RoomEditorHistoryStatus,
  b: RoomEditorHistoryStatus
): boolean {
  return (
    a.canUndo === b.canUndo &&
    a.canRedo === b.canRedo &&
    a.undoCount === b.undoCount &&
    a.redoCount === b.redoCount &&
    a.lastUndoLabel === b.lastUndoLabel &&
    a.nextRedoLabel === b.nextRedoLabel
  );
}
