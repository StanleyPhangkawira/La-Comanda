import React from 'react';
import {
  Check,
  Compass,
  FolderOpen,
  Lock,
  Magnet,
  Redo2,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import { soundFX } from '../../../utils/sound';

interface EditorTopCornerPillsProps {
  canUndo: boolean;
  canRedo: boolean;
  lastUndoLabel?: string | null;
  nextRedoLabel?: string | null;
  onUndo: () => void;
  onRedo: () => void;
  snapGrid: boolean;
  onToggleSnapGrid: () => void;
  allowOrbitInspect?: boolean;
  onToggleAllowOrbitInspect?: () => void;
  onReset3DCamera?: () => void;
  presetsOpen: boolean;
  onTogglePresetsOpen: () => void;
  toastWhisper: string | null;
  invalidCount: number;
  isOrbiting: boolean;
  onDone: () => void;
}

/**
 * Minimal Tiny Glade-inspired corner controls replacing the old flooded top navbar.
 * Single Undo/Redo pair, Snap toggle, Camera mode toggle, Presets drawer icon, and Done.
 * Zero Lights controls, zero duplicate buttons, zero backdrop-blur.
 */
export const EditorTopCornerPills: React.FC<EditorTopCornerPillsProps> = ({
  canUndo,
  canRedo,
  lastUndoLabel = null,
  nextRedoLabel = null,
  onUndo,
  onRedo,
  snapGrid,
  onToggleSnapGrid,
  allowOrbitInspect,
  onToggleAllowOrbitInspect,
  onReset3DCamera,
  presetsOpen,
  onTogglePresetsOpen,
  toastWhisper,
  invalidCount,
  isOrbiting,
  onDone,
}) => {
  return (
    <div
      className={`pointer-events-none fixed inset-x-3 top-3 z-40 flex items-start justify-between gap-2 transition-opacity duration-200 ${
        isOrbiting ? 'opacity-35' : 'opacity-100'
      }`}
    >
      {/* Top-Left Tiny Utility Pill */}
      <div
        data-editor-hud="true"
        className="pointer-events-auto flex items-center gap-1 rounded-full border border-[#F5E8D0]/20 bg-[#18111C]/95 p-1 shadow-[0_8px_22px_rgba(8,4,12,0.48)]"
      >
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onUndo();
          }}
          disabled={!canUndo}
          title={lastUndoLabel ? `Undo: ${lastUndoLabel} (Ctrl+Z)` : 'Undo (Ctrl+Z)'}
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#FFF8E7]/85 transition-colors hover:bg-white/10 disabled:opacity-30"
        >
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onRedo();
          }}
          disabled={!canRedo}
          title={nextRedoLabel ? `Redo: ${nextRedoLabel} (Ctrl+Shift+Z)` : 'Redo (Ctrl+Shift+Z)'}
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#FFF8E7]/85 transition-colors hover:bg-white/10 disabled:opacity-30"
        >
          <Redo2 className="h-3.5 w-3.5" />
        </button>

        <div className="mx-0.5 h-4 w-px bg-white/15" />

        <button
          type="button"
          onClick={onToggleSnapGrid}
          title="Toggle Grid Snap (G) · Hold Shift while dragging for freeform"
          className={`flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold transition-colors ${
            snapGrid
              ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/45'
              : 'text-[#FFF8E7]/65 hover:bg-white/10'
          }`}
        >
          <Magnet className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Snap</span>
        </button>

        {onToggleAllowOrbitInspect && (
          <button
            type="button"
            onClick={onToggleAllowOrbitInspect}
            title={allowOrbitInspect ? 'Free 3D Orbit Camera' : 'Locked Gameplay Camera'}
            className={`flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold transition-colors ${
              allowOrbitInspect
                ? 'bg-sky-400/20 text-sky-200 ring-1 ring-sky-300/45'
                : 'text-[#FFF8E7]/70 hover:bg-white/10'
            }`}
          >
            {allowOrbitInspect ? (
              <Compass className="h-3.5 w-3.5" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">{allowOrbitInspect ? 'Orbit' : 'Locked'}</span>
          </button>
        )}

        {allowOrbitInspect && onReset3DCamera && (
          <button
            type="button"
            onClick={onReset3DCamera}
            title="Reset Camera Angle"
            className="flex h-8 w-8 items-center justify-center rounded-full text-sky-200/80 transition-colors hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Top-Center Fleeting Toast Whisper / Blocked Warning */}
      <div className="pointer-events-none flex flex-col items-center gap-1">
        {toastWhisper && (
          <div className="rounded-full border border-amber-300/35 bg-[#18111C]/95 px-3.5 py-1 text-[11px] font-bold tracking-wide text-[#FFF8E7] shadow-[0_6px_18px_rgba(8,4,12,0.45)]">
            {toastWhisper}
          </div>
        )}
        {invalidCount > 0 && (
          <div className="rounded-full border border-rose-400/50 bg-[#3B0D18]/95 px-3 py-0.5 text-[10px] font-bold text-rose-200">
            {invalidCount} table{invalidCount > 1 ? 's' : ''} blocked
          </div>
        )}
      </div>

      {/* Top-Right Presets Icon + Done Pill */}
      <div
        data-editor-hud="true"
        className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-[#F5E8D0]/20 bg-[#18111C]/95 p-1 shadow-[0_8px_22px_rgba(8,4,12,0.48)]"
      >
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onTogglePresetsOpen();
          }}
          title="Room Presets, Templates & JSON"
          className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-[11px] font-bold transition-colors ${
            presetsOpen
              ? 'bg-amber-400/25 text-amber-200 ring-1 ring-amber-300/50'
              : 'text-[#FFF8E7]/85 hover:bg-white/10'
          }`}
        >
          <FolderOpen className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Presets</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onDone();
          }}
          className="flex h-8 items-center gap-1.5 rounded-full bg-amber-400 px-3.5 text-[11px] font-black text-[#1E130A] shadow-sm transition-transform hover:bg-amber-300 active:scale-95"
        >
          <Check className="h-3.5 w-3.5 stroke-[2.8]" />
          <span>Done</span>
        </button>
      </div>
    </div>
  );
};
