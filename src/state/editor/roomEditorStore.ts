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
import {
  createEditorCommandStack,
  EditorCommand,
} from '../../utils/editor/editorCommandStack';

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

export interface RoomEditorStore {
  getDocument: () => RoomEditorDocument;
  getLayout: () => CustomRoomLayout;
  getExtra: () => RoomCustomizationExtra;
  getSlots: () => TableSlot[];
  getHistoryStatus: () => RoomEditorHistoryStatus;
  getLayoutRev: () => number;
  getCustomizationRev: () => number;
  syncExternalSlots: (slots: TableSlot[]) => void;
  pushUndoSnapshot: (coalesceMove?: boolean, label?: string, affectedKeys?: string[]) => void;
  executeCommand: (command: EditorCommand) => void;
  beginDragUndoGroup: (label?: string, affectedKeys?: string[]) => void;
  endDragUndoGroup: () => void;
  setLayout: (nextLayout: CustomRoomLayout) => void;
  setExtra: (
    updater: (prev: RoomCustomizationExtra) => RoomCustomizationExtra,
    opts?: SetExtraOptions
  ) => RoomCustomizationExtra;
  remapTableStyles: (oldToNew: ReadonlyMap<number, number>) => void;
  restoreExtra: (snapshot: RoomCustomizationExtra) => void;
  resetExtra: (opts?: { skipUndo?: boolean }) => void;
  resetLayout: (roomSize: DioramaRoomSize) => CustomRoomLayout;
  undo: () => RoomEditorDocument | null;
  redo: () => RoomEditorDocument | null;
  undoWithMeta: () => RoomEditorHistoryTransition | null;
  redoWithMeta: () => RoomEditorHistoryTransition | null;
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
 * Unified single-source-of-truth Room Editor document & command-based atomic Undo/Redo store.
 * Powered directly by `createEditorCommandStack` so every edit carries an action label,
 * surgical inverse closures, target-key metadata, and transaction-grouped drag undo.
 */
export function createRoomEditorStore(
  initialRoomSize: DioramaRoomSize = 'STANDARD',
  maxHistory = 64
): RoomEditorStore {
  let doc: RoomEditorDocument = {
    slots: [],
    customRoomLayout: createDefaultCustomRoomLayout(initialRoomSize),
    customizationExtra: createDefaultRoomCustomizationExtra(),
  };

  let layoutRev = 0;
  let customizationRev = 0;
  let cmdSeq = 0;
  const commandStack = createEditorCommandStack(maxHistory);

  let dragUndoActive = false;
  let dragUndoCaptured = false;
  let dragUndoLabel = 'Edit Room';
  let dragUndoAffectedKeys: string[] | undefined;

  let historyStatus: RoomEditorHistoryStatus = {
    canUndo: false,
    canRedo: false,
    undoCount: 0,
    redoCount: 0,
    lastUndoLabel: null,
    nextRedoLabel: null,
  };

  const docListeners = new Set<() => void>();
  const historyListeners = new Set<() => void>();

  const emitDoc = () => {
    docListeners.forEach((fn) => fn());
  };

  const syncHistoryStatus = () => {
    const summary = commandStack.getHistorySummary();
    const next: RoomEditorHistoryStatus = {
      canUndo: commandStack.canUndo(),
      canRedo: commandStack.canRedo(),
      undoCount: summary.undoCount,
      redoCount: summary.redoCount,
      lastUndoLabel: summary.lastLabel,
      nextRedoLabel: summary.nextRedoLabel,
    };
    if (
      next.canUndo === historyStatus.canUndo &&
      next.canRedo === historyStatus.canRedo &&
      next.undoCount === historyStatus.undoCount &&
      next.redoCount === historyStatus.redoCount &&
      next.lastUndoLabel === historyStatus.lastUndoLabel &&
      next.nextRedoLabel === historyStatus.nextRedoLabel
    ) {
      return;
    }
    historyStatus = next;
    historyListeners.forEach((fn) => fn());
  };

  const recordDocumentSnapshotCommand = (
    coalesceMove = false,
    label = 'Edit Layout',
    affectedKeys?: string[]
  ) => {
    if (dragUndoActive && dragUndoCaptured) {
      return;
    }
    if (dragUndoActive) {
      dragUndoCaptured = true;
    }
    const beforeSnap = cloneDocument(doc);
    let afterSnap: RoomEditorDocument | null = null;
    cmdSeq += 1;
    const cmd: EditorCommand = {
      id: `doc_cmd_${cmdSeq}`,
      label: dragUndoActive ? dragUndoLabel : label,
      coalesceKey: coalesceMove ? 'doc:move' : undefined,
      affectedKeys: dragUndoActive ? dragUndoAffectedKeys ?? affectedKeys : affectedKeys,
      execute: () => {
        if (!afterSnap) return;
        doc = cloneDocument(afterSnap);
        layoutRev += 1;
        customizationRev += 1;
      },
      undo: () => {
        afterSnap = cloneDocument(doc);
        doc = cloneDocument(beforeSnap);
        layoutRev += 1;
        customizationRev += 1;
      },
    };
    commandStack.pushExecuted(cmd);
    syncHistoryStatus();
  };

  const undoWithMeta = (): RoomEditorHistoryTransition | null => {
    dragUndoActive = false;
    dragUndoCaptured = false;
    const cmd = commandStack.undoCommand();
    if (!cmd) return null;
    syncHistoryStatus();
    emitDoc();
    return {
      doc,
      label: cmd.label,
      affectedKeys: cmd.affectedKeys ?? [],
    };
  };

  const redoWithMeta = (): RoomEditorHistoryTransition | null => {
    dragUndoActive = false;
    dragUndoCaptured = false;
    const cmd = commandStack.redoCommand();
    if (!cmd) return null;
    syncHistoryStatus();
    emitDoc();
    return {
      doc,
      label: cmd.label,
      affectedKeys: cmd.affectedKeys ?? [],
    };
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

    pushUndoSnapshot: recordDocumentSnapshotCommand,

    executeCommand: (command) => {
      commandStack.execute(command);
      layoutRev += 1;
      customizationRev += 1;
      syncHistoryStatus();
      emitDoc();
    },

    beginDragUndoGroup: (label = 'Drag Element', affectedKeys) => {
      dragUndoActive = true;
      dragUndoCaptured = false;
      dragUndoLabel = label;
      dragUndoAffectedKeys = affectedKeys;
    },

    endDragUndoGroup: () => {
      dragUndoActive = false;
      dragUndoCaptured = false;
      dragUndoAffectedKeys = undefined;
    },

    setLayout: (nextLayout) => {
      doc = { ...doc, customRoomLayout: nextLayout };
      layoutRev += 1;
      emitDoc();
    },

    setExtra: (updater, opts) => {
      const prevExtra = cloneRoomCustomizationExtra(doc.customizationExtra);
      const nextExtra = updater(doc.customizationExtra);
      if (!opts?.skipUndo) {
        if (dragUndoActive) {
          recordDocumentSnapshotCommand(
            Boolean(opts?.coalesceUndo),
            opts?.label ?? dragUndoLabel,
            opts?.affectedKeys ?? dragUndoAffectedKeys
          );
        } else {
          const nextClone = cloneRoomCustomizationExtra(nextExtra);
          cmdSeq += 1;
          commandStack.pushExecuted({
            id: `extra_cmd_${cmdSeq}`,
            label: opts?.label ?? 'Edit Room',
            coalesceKey: opts?.coalesceKey ?? (opts?.coalesceUndo ? 'extra:coalesce' : undefined),
            affectedKeys: opts?.affectedKeys,
            execute: () => {
              doc = { ...doc, customizationExtra: cloneRoomCustomizationExtra(nextClone) };
              customizationRev += 1;
            },
            undo: () => {
              doc = { ...doc, customizationExtra: cloneRoomCustomizationExtra(prevExtra) };
              customizationRev += 1;
            },
          });
          syncHistoryStatus();
        }
      }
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
      const prevExtra = cloneRoomCustomizationExtra(doc.customizationExtra);
      const fresh = createDefaultRoomCustomizationExtra();
      if (!opts?.skipUndo) {
        cmdSeq += 1;
        commandStack.pushExecuted({
          id: `reset_extra_${cmdSeq}`,
          label: 'Clear Room Extras',
          execute: () => {
            doc = { ...doc, customizationExtra: createDefaultRoomCustomizationExtra() };
            customizationRev += 1;
          },
          undo: () => {
            doc = { ...doc, customizationExtra: cloneRoomCustomizationExtra(prevExtra) };
            customizationRev += 1;
          },
        });
        syncHistoryStatus();
      }
      doc = { ...doc, customizationExtra: fresh };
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

    undo: () => undoWithMeta()?.doc ?? null,
    redo: () => redoWithMeta()?.doc ?? null,
    undoWithMeta,
    redoWithMeta,

    clearHistory: () => {
      commandStack.clear();
      dragUndoActive = false;
      dragUndoCaptured = false;
      dragUndoAffectedKeys = undefined;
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
