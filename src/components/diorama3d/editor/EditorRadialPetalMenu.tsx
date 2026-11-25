import React from 'react';
import { X } from 'lucide-react';
import {
  buildEditorRadialPetals,
  RadialPetalsBuilderInput,
} from './editorRadialPetalsBuilder';
import {
  EditorHoverWhisper,
  EditorRadialAnchor,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import { soundFX } from '../../../utils/sound';

interface EditorRadialPetalMenuProps extends Omit<RadialPetalsBuilderInput, 'anchor'> {
  anchor: EditorRadialAnchor | null;
  hoverWhisper: EditorHoverWhisper | null;
  isTossReady: boolean;
  isOrbiting: boolean;
}

/**
 * Diegetic screen-space radial petal ring blooming around a tapped 3D object,
 * plus the ultra-clean cursor-following hover whisper pill.
 */
export const EditorRadialPetalMenu: React.FC<EditorRadialPetalMenuProps> = ({
  anchor,
  hoverWhisper,
  isTossReady,
  isOrbiting,
  ...petalProps
}) => {
  const { title, actions } = anchor
    ? buildEditorRadialPetals({ anchor, ...petalProps })
    : { title: '', actions: [] };

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;

  return (
    <>
      {/* Sleek Floating Selection Action Bar (docked cleanly beneath top corner pills so it NEVER overlaps Presets/Done or Undo/Redo) */}
      {anchor && actions.length > 0 && !isOrbiting && (
        <div
          key={JSON.stringify(anchor.target)}
          className="pointer-events-none fixed inset-x-0 top-[58px] z-40 flex justify-center px-3"
        >
          <div className="animate-radial-pop pointer-events-auto flex items-center gap-1 rounded-full border border-[#F5E8D0]/22 bg-[#18111C]/95 px-2.5 py-1.5 shadow-[0_12px_28px_rgba(8,4,12,0.58)] backdrop-blur-md">
            <span className="px-2 text-[11px] font-black tracking-wide text-amber-200/95">
              {title}
            </span>
            <div className="mx-0.5 h-4 w-px bg-white/15" />
            {actions.map((act) => (
              <button
                key={act.id}
                type="button"
                disabled={act.disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  soundFX.playUiClick();
                  act.onClick();
                }}
                title={act.label}
                className={`group relative flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-bold transition-all active:scale-95 disabled:opacity-35 ${
                  act.danger
                    ? 'border-rose-400/40 bg-[#3B0D18]/90 text-rose-200 hover:bg-rose-600 hover:text-white'
                    : act.active
                    ? 'border-amber-300 bg-amber-400 text-[#1E130A]'
                    : 'border-white/10 bg-white/6 text-[#FFF8E7]/90 hover:border-amber-300/60 hover:bg-white/12'
                }`}
              >
                {act.icon}
                <span className="hidden sm:inline">{act.label}</span>
              </button>
            ))}
            <div className="mx-0.5 h-4 w-px bg-white/15" />
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                petalProps.onClose();
              }}
              title="Deselect (Esc)"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#FFF8E7]/70 transition-colors hover:bg-white/12 hover:text-amber-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Fleeting Cursor-Following Hover / Toss Whisper */}
      {isTossReady ? (
        <div className="pointer-events-none fixed left-1/2 top-14 z-50 -translate-x-1/2 rounded-full border border-rose-400/60 bg-[#3B0D18]/96 px-3.5 py-1 text-[11px] font-black text-rose-100 shadow-lg">
          Release to toss
        </div>
      ) : (
        hoverWhisper &&
        !anchor &&
        !isOrbiting && (
          <div
            className="pointer-events-none fixed left-0 top-0 z-40 rounded-full border border-[#F5E8D0]/20 bg-[#18111C]/94 px-3 py-1 shadow-[0_6px_18px_rgba(8,4,12,0.45)]"
            style={{
              transform: `translate(${Math.max(
                12,
                Math.min(vw - 230, hoverWhisper.clientX + 14)
              )}px, ${Math.max(54, Math.min(vh - 110, hoverWhisper.clientY - 36))}px)`,
            }}
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#FFF8E7]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: hoverWhisper.accentHex ?? '#FDE68A' }}
              />
              <span>{hoverWhisper.label}</span>
              {hoverWhisper.sublabel && (
                <span className="text-[10px] font-medium text-[#FFF8E7]/55">
                  · {hoverWhisper.sublabel}
                </span>
              )}
            </div>
          </div>
        )
      )}
    </>
  );
};
