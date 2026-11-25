export interface EditorCommand {
  id: string;
  label: string;
  /** Optional key used to coalesce consecutive incremental edits within the merge window. */
  coalesceKey?: string;
  /** Target keys (`table:0`, `prop:p1`, `elev:z1`, `wall_panel:w1`) affected by this command. */
  affectedKeys?: string[];
  timestamp?: number;
  execute: () => void;
  undo: () => void;
}

export interface EditorHistorySummary {
  undoCount: number;
  redoCount: number;
  lastLabel: string | null;
  nextRedoLabel: string | null;
}

export interface EditorCommandStack {
  execute: (command: EditorCommand) => void;
  /** Records an already-applied mutation command without re-running `command.execute()`. */
  pushExecuted: (command: EditorCommand) => void;
  undo: () => boolean;
  redo: () => boolean;
  undoCommand: () => EditorCommand | null;
  redoCommand: () => EditorCommand | null;
  beginTransaction: (label: string, affectedKeys?: string[]) => void;
  commitTransaction: () => boolean;
  cancelTransaction: () => void;
  isTransactionActive: () => boolean;
  canUndo: () => boolean;
  canRedo: () => boolean;
  clear: () => void;
  getHistorySummary: () => EditorHistorySummary;
}

const DEFAULT_COALESCE_WINDOW_MS = 450;

function mergeAffectedKeys(a?: string[], b?: string[]): string[] | undefined {
  if (!a?.length && !b?.length) return undefined;
  const merged = new Set<string>();
  a?.forEach((k) => merged.add(k));
  b?.forEach((k) => merged.add(k));
  return Array.from(merged);
}

/**
 * Bounded Command-pattern Undo/Redo stack with target-aware coalescing and
 * multi-step `CompoundCommand` transaction grouping.
 */
export function createEditorCommandStack(maxHistory = 64): EditorCommandStack {
  let undoStack: EditorCommand[] = [];
  let redoStack: EditorCommand[] = [];
  const cap = Math.max(1, maxHistory);

  let activeTx: {
    label: string;
    affectedKeys: Set<string>;
    commands: EditorCommand[];
  } | null = null;

  const pushOntoUndo = (command: EditorCommand) => {
    const now = command.timestamp ?? Date.now();
    const stamped: EditorCommand = { ...command, timestamp: now };

    if (activeTx) {
      activeTx.commands.push(stamped);
      stamped.affectedKeys?.forEach((k) => activeTx!.affectedKeys.add(k));
      redoStack = [];
      return;
    }

    const top = undoStack[undoStack.length - 1];
    if (
      stamped.coalesceKey &&
      top &&
      top.coalesceKey === stamped.coalesceKey &&
      now - (top.timestamp ?? 0) < DEFAULT_COALESCE_WINDOW_MS
    ) {
      const prevUndo = top.undo;
      const nextExecute = stamped.execute;
      undoStack[undoStack.length - 1] = {
        ...top,
        label: stamped.label || top.label,
        timestamp: now,
        affectedKeys: mergeAffectedKeys(top.affectedKeys, stamped.affectedKeys),
        execute: nextExecute,
        undo: prevUndo,
      };
      redoStack = [];
      return;
    }

    undoStack.push(stamped);
    if (undoStack.length > cap) {
      undoStack = undoStack.slice(undoStack.length - cap);
    }
    redoStack = [];
  };

  const undoCommand = (): EditorCommand | null => {
    if (activeTx) {
      commitTransaction();
    }
    const cmd = undoStack.pop();
    if (!cmd) return null;
    cmd.undo();
    redoStack.push(cmd);
    return cmd;
  };

  const redoCommand = (): EditorCommand | null => {
    if (activeTx) {
      commitTransaction();
    }
    const cmd = redoStack.pop();
    if (!cmd) return null;
    cmd.execute();
    undoStack.push(cmd);
    return cmd;
  };

  const commitTransaction = (): boolean => {
    if (!activeTx) return false;
    const tx = activeTx;
    activeTx = null;
    if (tx.commands.length === 0) return false;

    const cmds = tx.commands;
    const compound: EditorCommand = {
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: tx.label,
      affectedKeys: tx.affectedKeys.size > 0 ? Array.from(tx.affectedKeys) : undefined,
      timestamp: Date.now(),
      execute: () => {
        for (let i = 0; i < cmds.length; i++) cmds[i].execute();
      },
      undo: () => {
        for (let i = cmds.length - 1; i >= 0; i--) cmds[i].undo();
      },
    };
    undoStack.push(compound);
    if (undoStack.length > cap) {
      undoStack = undoStack.slice(undoStack.length - cap);
    }
    redoStack = [];
    return true;
  };

  return {
    execute: (command: EditorCommand) => {
      command.execute();
      pushOntoUndo(command);
    },
    pushExecuted: (command: EditorCommand) => {
      pushOntoUndo(command);
    },
    undo: () => undoCommand() !== null,
    redo: () => redoCommand() !== null,
    undoCommand,
    redoCommand,
    beginTransaction: (label: string, affectedKeys?: string[]) => {
      if (activeTx) commitTransaction();
      activeTx = {
        label,
        affectedKeys: new Set(affectedKeys ?? []),
        commands: [],
      };
    },
    commitTransaction,
    cancelTransaction: () => {
      if (!activeTx) return;
      const cmds = activeTx.commands;
      activeTx = null;
      for (let i = cmds.length - 1; i >= 0; i--) {
        cmds[i].undo();
      }
    },
    isTransactionActive: () => activeTx !== null,
    canUndo: () => undoStack.length > 0 || Boolean(activeTx && activeTx.commands.length > 0),
    canRedo: () => redoStack.length > 0,
    clear: () => {
      activeTx = null;
      undoStack = [];
      redoStack = [];
    },
    getHistorySummary: () => ({
      undoCount: undoStack.length + (activeTx && activeTx.commands.length > 0 ? 1 : 0),
      redoCount: redoStack.length,
      lastLabel:
        activeTx && activeTx.commands.length > 0
          ? activeTx.label
          : undoStack[undoStack.length - 1]?.label ?? null,
      nextRedoLabel: redoStack[redoStack.length - 1]?.label ?? null,
    }),
  };
}
