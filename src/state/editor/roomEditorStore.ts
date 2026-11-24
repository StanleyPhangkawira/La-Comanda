import { useSyncExternalStore } from 'react';
import type { TableSlot } from '../../types/game';
import type { DioramaRoomSize } from '../../components/diorama2d/dioramaPerspective';
import {
  CustomRoomLayout,
  createDefaultCustomRoomLayout,
} from '../../utils/customRoomLayout';
import {
  cloneRoomCustomizationExtra,
  createDefaultRoomCustomizationExtra,
  RoomCustomizationExtra,
} from '../../utils/roomCustomizationTypes';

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
}

export interface RoomEditorStore {
  getDocument: () => RoomEditorDocument;
  getLayout: () => CustomRoomLayout;
  getExtra: () => RoomCustomizationExtra;
  getSlots: () => TableSlot[];
  getHistoryStatus: () => RoomEditorHistoryStatus;
  getLayoutRev: () => number;
  getCustomizationRev: () => number;
  syncExternalSlots: (slots: TableSlot[]) => void;
  pushUndoSnapshot: (coalesceMove?: boolean) => void;
  beginDragUndoGroup: () => void;
  endDragUndoGroup: () => void;
  setLayout: (nextLayout: CustomRoomLayout) => void;
  setExtra: (
    updater: (prev: RoomCustomizationExtra) => RoomCustomizationExtra,
    opts?: { skipUndo?: boolean; coalesceUndo?: boolean }
  ) => RoomCustomizationExtra;
  remapTableStyles: (oldToNew: ReadonlyMap<number, number>) => void;
  restoreExtra: (snapshot: RoomCustomizationExtra) => void;
  resetExtra: (opts?: { skipUndo?: boolean }) => void;
  resetLayout: (roomSize: DioramaRoomSize) => CustomRoomLayout;
  undo: () => RoomEditorDocument | null;
  redo: () => RoomEditorDocument | null;
  clearHistory: () => void;
  subscribeDocument: (listener: () => void) => () => void;
  subscribeHistory: (listener: () => void) => () => void;
}

function cloneSlots(slots: readonly TableSlot[]): TableSlot[] {
  return slots.map((s) => ({
    ...s,
    seatColors: s.seatColors ? [...s.seatColors] : [],
  }));
}

function cloneLayout(layout: CustomRoomLayout): CustomRoomLayout {
  return JSON.parse(JSON.stringify(layout)) as CustomRoomLayout;
}

function cloneDocument(doc: RoomEditorDocument): RoomEditorDocument {
  return {
    slots: cloneSlots(doc.slots),
    customRoomLayout: cloneLayout(doc.customRoomLayout),
    customizationExtra: cloneRoomCustomizationExtra(doc.customizationExtra),
  };
}

/**
 * Unified single-source-of-truth Room Editor document & atomic Undo/Redo store.
 * Eliminates split state and circular ref bridges across tables, room layout,
 * custom props, elevation decks, multi-floor zones, and cross-world materials.
 */
export function createRoomEditorStore(
  initialRoomSize: DioramaRoomSize = 'STANDARD',
  maxHistory = 50
): RoomEditorStore {
  let doc: RoomEditorDocument = {
    slots: [],
    customRoomLayout: createDefaultCustomRoomLayout(initialRoomSize),
    customizationExtra: createDefaultRoomCustomizationExtra(),
  };

  let layoutRev = 0;
  let customizationRev = 0;
  let undoStack: RoomEditorDocument[] = [];
  let redoStack: RoomEditorDocument[] = [];
  let lastMoveUndoTs = 0;
  let dragUndoActive = false;
  let dragUndoCaptured = false;

  let historyStatus: RoomEditorHistoryStatus = {
    canUndo: false,
    canRedo: false,
    undoCount: 0,
    redoCount: 0,
  };

  const docListeners = new Set<() => void>();
  const historyListeners = new Set<() => void>();

  const emitDoc = () => {
    docListeners.forEach((fn) => fn());
  };

  const syncHistoryStatus = () => {
    const next: RoomEditorHistoryStatus = {
      canUndo: undoStack.length > 0,
      canRedo: redoStack.length > 0,
      undoCount: undoStack.length,
      redoCount: redoStack.length,
    };
    if (
      next.canUndo === historyStatus.canUndo &&
      next.canRedo === historyStatus.canRedo &&
      next.undoCount === historyStatus.undoCount &&
      next.redoCount === historyStatus.redoCount
    ) {
      return;
    }
    historyStatus = next;
    historyListeners.forEach((fn) => fn());
  };

  const pushUndoSnapshot = (coalesceMove = false) => {
    const now = Date.now();
    if (dragUndoActive && dragUndoCaptured) {
      lastMoveUndoTs = now;
      return;
    }
    if (coalesceMove && now - lastMoveUndoTs < 450 && undoStack.length > 0) {
      lastMoveUndoTs = now;
      return;
    }
    lastMoveUndoTs = now;
    if (dragUndoActive) {
      dragUndoCaptured = true;
    }
    undoStack.push(cloneDocument(doc));
    if (undoStack.length > maxHistory) undoStack.shift();
    redoStack = [];
    syncHistoryStatus();
  };

  return {
    getDocument: () => doc,
    getLayout: () => doc.customRoomLayout,
    getExtra: () => doc.customizationExtra,
    getSlots: () => doc.slots,
    getHistoryStatus: () => historyStatus,
    getLayoutRev: () => layoutRev,
    getCustomizationRev: () => customizationRev,

    syncExternalSlots: (slots) => {
      if (doc.slots === slots) return;
      doc = { ...doc, slots };
    },

    pushUndoSnapshot,

    beginDragUndoGroup: () => {
      dragUndoActive = true;
      dragUndoCaptured = false;
    },

    endDragUndoGroup: () => {
      dragUndoActive = false;
      dragUndoCaptured = false;
    },

    setLayout: (nextLayout) => {
      doc = { ...doc, customRoomLayout: nextLayout };
      layoutRev += 1;
      emitDoc();
    },

    setExtra: (updater, opts) => {
      if (!opts?.skipUndo) {
        pushUndoSnapshot(Boolean(opts?.coalesceUndo));
      }
      const nextExtra = updater(doc.customizationExtra);
      doc = { ...doc, customizationExtra: nextExtra };
      customizationRev += 1;
      emitDoc();
      return nextExtra;
    },

    remapTableStyles: (oldToNew) => {
      const prevStyles = doc.customizationExtra.tableStylesBySlot;
      const entries = Object.entries(prevStyles);
      if (entries.length === 0) return;
      const nextStyles: typeof prevStyles = {};
      let changed = false;
      for (const [k, style] of entries) {
        const oldIdx = Number(k);
        const mapped = oldToNew.get(oldIdx);
        if (mapped === undefined) {
          changed = true;
          continue;
        }
        if (mapped !== oldIdx) changed = true;
        nextStyles[mapped] = style;
      }
      if (!changed) return;
      doc = {
        ...doc,
        customizationExtra: {
          ...doc.customizationExtra,
          tableStylesBySlot: nextStyles,
        },
      };
      customizationRev += 1;
      emitDoc();
    },

    restoreExtra: (snapshot) => {
      const cloned = cloneRoomCustomizationExtra(snapshot);
      doc = { ...doc, customizationExtra: cloned };
      customizationRev += 1;
      emitDoc();
    },

    resetExtra: (opts) => {
      if (!opts?.skipUndo) {
        pushUndoSnapshot(false);
      }
      doc = { ...doc, customizationExtra: createDefaultRoomCustomizationExtra() };
      customizationRev += 1;
      emitDoc();
    },

    resetLayout: (roomSize) => {
      const fresh = createDefaultCustomRoomLayout(roomSize);
      doc = { ...doc, customRoomLayout: fresh };
      layoutRev += 1;
      emitDoc();
      return fresh;
    },

    undo: () => {
      dragUndoActive = false;
      dragUndoCaptured = false;
      const snap = undoStack.pop();
      if (!snap) return null;
      redoStack.push(cloneDocument(doc));
      doc = cloneDocument(snap);
      layoutRev += 1;
      customizationRev += 1;
      syncHistoryStatus();
      emitDoc();
      return doc;
    },

    redo: () => {
      dragUndoActive = false;
      dragUndoCaptured = false;
      const snap = redoStack.pop();
      if (!snap) return null;
      undoStack.push(cloneDocument(doc));
      doc = cloneDocument(snap);
      layoutRev += 1;
      customizationRev += 1;
      syncHistoryStatus();
      emitDoc();
      return doc;
    },

    clearHistory: () => {
      undoStack = [];
      redoStack = [];
      lastMoveUndoTs = 0;
      dragUndoActive = false;
      dragUndoCaptured = false;
      syncHistoryStatus();
    },

    subscribeDocument: (listener) => {
      docListeners.add(listener);
      return () => {
        docListeners.delete(listener);
      };
    },

    subscribeHistory: (listener) => {
      historyListeners.add(listener);
      return () => {
        historyListeners.delete(listener);
      };
    },
  };
}

export function useRoomEditorDocument(store: RoomEditorStore): RoomEditorDocument {
  return useSyncExternalStore(
    store.subscribeDocument,
    store.getDocument,
    store.getDocument
  );
}

export function useRoomEditorHistory(store: RoomEditorStore): RoomEditorHistoryStatus {
  return useSyncExternalStore(
    store.subscribeHistory,
    store.getHistoryStatus,
    store.getHistoryStatus
  );
}
