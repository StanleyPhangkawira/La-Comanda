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
  const cx = anchor ? Math.max(106, Math.min(vw - 106, anchor.screenX)) : 0;
  const cy = anchor ? Math.max(112, Math.min(vh - 196, anchor.screenY)) : 0;
  const radius = actions.length > 7 ? 74 : actions.length > 5 ? 66 : 58;

  return (
    <>
      {/* Diegetic Radial Petal Ring */}
      {anchor && actions.length > 0 && !isOrbiting && (
        <div
          key={JSON.stringify(anchor.target)}
          className="pointer-events-none fixed left-0 top-0 z-40"
          style={{ transform: `translate(${cx.toFixed(0)}px, ${cy.toFixed(0)}px)` }}
        >
          {/* Subtle Center Title & Dismiss Dot */}
          <div className="pointer-events-auto absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                petalProps.onClose();
              }}
              title={`${title} · Close`}
              className="animate-radial-pop flex h-8 w-8 items-center justify-center rounded-full border border-[#F5E8D0]/30 bg-[#18111C]/95 text-[#FFF8E7]/80 shadow-md transition-transform hover:scale-105 hover:text-amber-200 active:scale-95"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {actions.map((act, idx) => {
            const angle = -Math.PI / 2 + (Math.PI * 2 * idx) / actions.length;
            const px = Math.cos(angle) * radius;
            const py = Math.sin(angle) * radius;
            return (
              <div
                key={act.id}
                className="pointer-events-auto absolute left-0 top-0"
                style={{
                  transform: `translate(calc(-50% + ${px.toFixed(1)}px), calc(-50% + ${py.toFixed(1)}px))`,
                }}
              >
                <button
                  type="button"
                  disabled={act.disabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    soundFX.playUiClick();
                    act.onClick();
                  }}
                  title={act.label}
                  style={{ animationDelay: `${idx * 16}ms` }}
                  className={`animate-radial-pop group relative flex h-10 w-10 items-center justify-center rounded-full border shadow-[0_6px_18px_rgba(8,4,12,0.55)] transition-transform hover:scale-110 active:scale-95 disabled:opacity-35 ${
                    act.danger
                      ? 'border-rose-400/50 bg-[#3B0D18]/96 text-rose-200 hover:bg-rose-600 hover:text-white'
                      : act.active
                      ? 'border-amber-300 bg-amber-400 text-[#1E130A]'
                      : 'border-[#F5E8D0]/25 bg-[#18111C]/96 text-[#FFF8E7] hover:border-amber-300/70'
                  }`}
                >
                  {act.icon}
                  <span className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#18111C]/92 px-1.5 py-0.5 text-[9px] font-bold text-[#FFF8E7] opacity-0 shadow transition-opacity group-hover:opacity-100">
                    {act.label}
                  </span>
                </button>
              </div>
            );
          })}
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
