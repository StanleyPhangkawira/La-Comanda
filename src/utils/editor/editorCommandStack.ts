export interface EditorCommand {
  id: string;
  label: string;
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
  undo: () => boolean;
  redo: () => boolean;
  canUndo: () => boolean;
  canRedo: () => boolean;
  clear: () => void;
  getHistorySummary: () => EditorHistorySummary;
}

/**
 * Bounded Command-pattern Undo/Redo stack (`execute` runs immediately, pushes onto undo stack,
 * and clears redo branch).
 */
export function createEditorCommandStack(maxHistory = 64): EditorCommandStack {
  let undoStack: EditorCommand[] = [];
  let redoStack: EditorCommand[] = [];
  const cap = Math.max(1, maxHistory);

  return {
    execute: (command: EditorCommand) => {
      command.execute();
      undoStack.push(command);
      if (undoStack.length > cap) {
        undoStack = undoStack.slice(undoStack.length - cap);
      }
      redoStack = [];
    },
    undo: () => {
      const cmd = undoStack.pop();
      if (!cmd) return false;
      cmd.undo();
      redoStack.push(cmd);
      return true;
    },
    redo: () => {
      const cmd = redoStack.pop();
      if (!cmd) return false;
      cmd.execute();
      undoStack.push(cmd);
      return true;
    },
    canUndo: () => undoStack.length > 0,
    canRedo: () => redoStack.length > 0,
    clear: () => {
      undoStack = [];
      redoStack = [];
    },
    getHistorySummary: () => ({
      undoCount: undoStack.length,
      redoCount: redoStack.length,
      lastLabel: undoStack[undoStack.length - 1]?.label ?? null,
      nextRedoLabel: redoStack[redoStack.length - 1]?.label ?? null,
    }),
  };
}
