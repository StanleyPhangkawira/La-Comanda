import { useSyncExternalStore } from 'react';
import type { TableSlot } from '../../types/game';
import type { DioramaRoomSize } from '../../components/diorama2d/dioramaPerspective';
import { CustomRoomLayout, createDefaultCustomRoomLayout } from '../../utils/customRoomLayout';
import {
  cloneRoomCustomizationExtra,
  createDefaultRoomCustomizationExtra,
  RoomCustomizationExtra,
} from '../../utils/roomCustomizationTypes';
import { createEditorCommandStack, EditorCommand } from '../../utils/editor/editorCommandStack';
import {
  areHistoryStatusesEqual,
  cloneEditorDocument,
  computeHistoryStatus,
  createInitialRoomEditorDocument,
  createSnapBoxCommand,
  RoomEditorDocument,
  RoomEditorHistoryStatus,
  RoomEditorHistoryTransition,
  SetExtraOptions,
  SnapBox,
} from './roomEditorSnapshotHelpers';

export type {
  RoomEditorDocument,
  RoomEditorHistoryStatus,
  RoomEditorHistoryTransition,
  SetExtraOptions,
};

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
  commitAtomicDocumentEdit: (
    label: string,
    affectedKeys: string[] | undefined,
    mutator: (prev: RoomEditorDocument) => RoomEditorDocument,
    opts?: { coalesceKey?: string }
  ) => RoomEditorDocument;
  executeCommand: (command: EditorCommand) => void;
  beginDragUndoGroup: (label?: string, affectedKeys?: string[]) => void;
  endDragUndoGroup: () => void;
  setLayout: (nextLayout: CustomRoomLayout) => void;
  setExtra: (
    updater: (prev: RoomCustomizationExtra) => RoomCustomizationExtra,
    opts?: SetExtraOptions
  ) => RoomCustomizationExtra;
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

/**
 * Unified single-source-of-truth Room Editor document & command-based atomic Undo/Redo store.
 */
export function createRoomEditorStore(
  initialRoomSize: DioramaRoomSize = 'STANDARD',
  maxHistory = 64
): RoomEditorStore {
  let doc: RoomEditorDocument = createInitialRoomEditorDocument(initialRoomSize);
  let layoutRev = 0;
  let customizationRev = 0;
  let cmdSeq = 0;
  const commandStack = createEditorCommandStack(maxHistory);

  let dragUndoActive = false;
  let dragUndoCaptured = false;
  let dragUndoLabel = 'Edit Room';
  let dragUndoAffectedKeys: string[] | undefined;
  let activeSnapBox: SnapBox | null = null;

  let historyStatus = computeHistoryStatus(commandStack);
  const docListeners = new Set<() => void>();
  const historyListeners = new Set<() => void>();

  const emitDoc = () => {
    docListeners.forEach((fn) => fn());
  };

  const applyRestoredDoc = (next: RoomEditorDocument) => {
    doc = next;
    layoutRev += 1;
    customizationRev += 1;
  };

  const syncHistoryStatus = () => {
    const next = computeHistoryStatus(commandStack);
    if (areHistoryStatusesEqual(next, historyStatus)) {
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
    if (dragUndoActive && dragUndoCaptured) return;
    if (dragUndoActive) dragUndoCaptured = true;
    const now = Date.now();
    const coalesceKey = coalesceMove ? 'doc:move' : undefined;
    const reuseBox =
      coalesceKey &&
      activeSnapBox &&
      activeSnapBox.coalesceKey === coalesceKey &&
      now - activeSnapBox.ts < 450;

    const box: SnapBox = reuseBox
      ? activeSnapBox!
      : { before: cloneEditorDocument(doc), after: null, coalesceKey, ts: now };
    box.ts = now;
    activeSnapBox = box;

    cmdSeq += 1;
    commandStack.pushExecuted(
      createSnapBoxCommand({
        id: `doc_cmd_${cmdSeq}`,
        label: dragUndoActive ? dragUndoLabel : label,
        coalesceKey,
        affectedKeys: dragUndoActive ? dragUndoAffectedKeys ?? affectedKeys : affectedKeys,
        box,
        getDoc: () => doc,
        applyDoc: applyRestoredDoc,
      })
    );
    syncHistoryStatus();
  };

  const commitAtomicDocumentEdit = (
    label: string,
    affectedKeys: string[] | undefined,
    mutator: (prev: RoomEditorDocument) => RoomEditorDocument,
    opts?: { coalesceKey?: string }
  ): RoomEditorDocument => {
    const beforeSnap = cloneEditorDocument(doc);
    const afterSnap = cloneEditorDocument(mutator(cloneEditorDocument(doc)));
    if (dragUndoActive) {
      recordDocumentSnapshotCommand(false, label, affectedKeys);
      doc = afterSnap;
      if (activeSnapBox) activeSnapBox.after = cloneEditorDocument(afterSnap);
      layoutRev += 1;
      customizationRev += 1;
      emitDoc();
      return doc;
    }
    const now = Date.now();
    const reuseBox =
      opts?.coalesceKey &&
      activeSnapBox &&
      activeSnapBox.coalesceKey === opts.coalesceKey &&
      now - activeSnapBox.ts < 450;
    const box: SnapBox = reuseBox
      ? { ...activeSnapBox!, after: afterSnap, ts: now }
      : { before: beforeSnap, after: afterSnap, coalesceKey: opts?.coalesceKey, ts: now };
    activeSnapBox = box;
    cmdSeq += 1;
    commandStack.pushExecuted(
      createSnapBoxCommand({
        id: `atomic_cmd_${cmdSeq}`,
        label,
        coalesceKey: opts?.coalesceKey,
        affectedKeys,
        box,
        getDoc: () => doc,
        applyDoc: applyRestoredDoc,
      })
    );
    doc = cloneEditorDocument(afterSnap);
    layoutRev += 1;
    customizationRev += 1;
    syncHistoryStatus();
    emitDoc();
    return doc;
  };

  const undoWithMeta = (): RoomEditorHistoryTransition | null => {
    dragUndoActive = false;
    dragUndoCaptured = false;
    activeSnapBox = null;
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
    activeSnapBox = null;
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
      if (activeSnapBox) activeSnapBox.after = cloneEditorDocument(doc);
    },

    pushUndoSnapshot: recordDocumentSnapshotCommand,
    commitAtomicDocumentEdit,

    executeCommand: (command) => {
      activeSnapBox = null;
      commandStack.execute(command);
      layoutRev += 1;
      customizationRev += 1;
      syncHistoryStatus();
      emitDoc();
    },

    beginDragUndoGroup: (label = 'Drag Element', affectedKeys) => {
      activeSnapBox = null;
      dragUndoActive = true;
      dragUndoCaptured = false;
      dragUndoLabel = label;
      dragUndoAffectedKeys = affectedKeys;
    },

    endDragUndoGroup: () => {
      if (activeSnapBox && dragUndoActive) {
        activeSnapBox.after = cloneEditorDocument(doc);
      }
      dragUndoActive = false;
      dragUndoCaptured = false;
      dragUndoAffectedKeys = undefined;
    },

    setLayout: (nextLayout) => {
      doc = { ...doc, customRoomLayout: nextLayout };
      if (activeSnapBox) activeSnapBox.after = cloneEditorDocument(doc);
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
          const cKey = opts?.coalesceKey ?? (opts?.coalesceUndo ? 'extra:coalesce' : undefined);
          const now = Date.now();
          const reuseExtraBox =
            cKey &&
            activeSnapBox &&
            activeSnapBox.coalesceKey === cKey &&
            now - activeSnapBox.ts < 450;
          const extraBox = reuseExtraBox
            ? activeSnapBox!
            : {
                before: { ...cloneEditorDocument(doc), customizationExtra: prevExtra },
                after: null as RoomEditorDocument | null,
                coalesceKey: cKey,
                ts: now,
              };
          extraBox.after = { ...cloneEditorDocument(doc), customizationExtra: nextClone };
          extraBox.ts = now;
          activeSnapBox = extraBox;
          cmdSeq += 1;
          commandStack.pushExecuted({
            id: `extra_cmd_${cmdSeq}`,
            label: opts?.label ?? 'Edit Room',
            coalesceKey: cKey,
            affectedKeys: opts?.affectedKeys,
            execute: () => {
              if (!extraBox.after) return;
              doc = {
                ...doc,
                customizationExtra: cloneRoomCustomizationExtra(extraBox.after.customizationExtra),
              };
              customizationRev += 1;
            },
            undo: () => {
              doc = {
                ...doc,
                customizationExtra: cloneRoomCustomizationExtra(extraBox.before.customizationExtra),
              };
              customizationRev += 1;
            },
          });
          syncHistoryStatus();
        }
      }
      doc = { ...doc, customizationExtra: nextExtra };
      if (activeSnapBox && dragUndoActive) {
        activeSnapBox.after = cloneEditorDocument(doc);
      }
      customizationRev += 1;
      emitDoc();
      return nextExtra;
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
