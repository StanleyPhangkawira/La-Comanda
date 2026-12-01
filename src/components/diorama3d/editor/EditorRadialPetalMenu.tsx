import React, { useEffect, useState } from 'react';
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
 * Diegetic screen-space circular radial petal ring blooming around any selected 3D object,
 * plus the cursor-following hover whisper pill.
 */
export const EditorRadialPetalMenu: React.FC<EditorRadialPetalMenuProps> = ({
  anchor,
  hoverWhisper,
  isTossReady,
  isOrbiting,
  ...petalProps
}) => {
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const targetKey = anchor ? JSON.stringify(anchor.target) : '';

  useEffect(() => {
    setHoveredLabel(null);
  }, [targetKey]);

  const { title, actions } = anchor
    ? buildEditorRadialPetals({ anchor, ...petalProps })
    : { title: '', actions: [] };

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;

  const radius = actions.length <= 5 ? 74 : actions.length <= 8 ? 86 : 98;
  const cx = anchor
    ? Math.max(radius + 36, Math.min(vw - (radius + 36), anchor.screenX))
    : vw / 2;
  const cy = anchor
    ? Math.max(radius + 68, Math.min(vh - (radius + 116), anchor.screenY))
    : vh / 2;

  return (
    <>
      {/* Diegetic Circular Radial Petal Ring centered on the selected object */}
      {anchor && actions.length > 0 && !isOrbiting && (
        <div
          key={targetKey}
          className="pointer-events-none fixed inset-0 z-40"
        >
          {/* Subtle connecting orbit ring */}
          <div
            style={{
              left: `${cx}px`,
              top: `${cy}px`,
              width: `${radius * 2}px`,
              height: `${radius * 2}px`,
            }}
            className="animate-radial-pop fixed -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#F5E8D0]/22 bg-[#18111C]/12"
          />

          {/* Compact floating title / hovered action label above the ring */}
          <div
            style={{
              left: `${cx}px`,
              top: `${Math.max(54, cy - radius - 34)}px`,
            }}
            className="fixed -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#F5E8D0]/20 bg-[#18111C]/92 px-2.5 py-0.5 text-[10px] font-black tracking-wide text-amber-200 shadow-[0_6px_16px_rgba(8,4,12,0.5)] backdrop-blur-sm whitespace-nowrap"
          >
            {hoveredLabel ?? title}
          </div>

          {/* Center close button */}
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              soundFX.playUiClick();
              petalProps.onClose();
            }}
            onMouseEnter={() => setHoveredLabel('Close (Esc)')}
            onMouseLeave={() => setHoveredLabel(null)}
            title="Deselect (Esc)"
            style={{ left: `${cx}px`, top: `${cy}px` }}
            className="pointer-events-auto fixed flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#F5E8D0]/22 bg-[#18111C]/78 text-[#FFF8E7]/75 shadow-[0_4px_12px_rgba(8,4,12,0.45)] backdrop-blur-sm transition-all hover:scale-110 hover:border-amber-300/60 hover:bg-[#18111C]/95 hover:text-amber-200 active:scale-95"
          >
            <X className="h-3.5 w-3.5" />
          </button>

          {/* Circular radial action petals */}
          {actions.map((act, idx) => {
            const angleRad = -Math.PI / 2 + (idx / actions.length) * Math.PI * 2;
            const px = cx + Math.cos(angleRad) * radius;
            const py = cy + Math.sin(angleRad) * radius;

            return (
              <button
                key={act.id}
                type="button"
                disabled={act.disabled}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseEnter={() => setHoveredLabel(act.label)}
                onMouseLeave={() => setHoveredLabel(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  soundFX.playUiClick();
                  act.onClick();
                }}
                title={act.label}
                style={{ left: `${px}px`, top: `${py}px` }}
                className={`animate-radial-pop pointer-events-auto fixed flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border shadow-[0_8px_20px_rgba(8,4,12,0.58)] backdrop-blur-md transition-transform duration-150 hover:z-50 hover:scale-115 active:scale-95 disabled:opacity-35 ${
                  act.danger
                    ? 'border-rose-400/50 bg-[#3B0D18]/94 text-rose-200 hover:bg-rose-600 hover:text-white'
                    : act.active
                    ? 'border-amber-300 bg-amber-400 text-[#1E130A]'
                    : 'border-[#F5E8D0]/25 bg-[#18111C]/94 text-[#FFF8E7]/92 hover:border-amber-300/70 hover:bg-[#261B2E]'
                }`}
              >
                {act.icon}
              </button>
            );
          })}
        </div>
      )}

      {/* Fleeting Toss Whisper */}
      {isTossReady && (
        <div className="pointer-events-none fixed left-1/2 top-14 z-50 -translate-x-1/2 rounded-full border border-rose-400/60 bg-[#3B0D18]/96 px-3.5 py-1 text-[11px] font-black text-rose-100 shadow-lg">
          Release to toss
        </div>
      )}
    </>
  );
};
