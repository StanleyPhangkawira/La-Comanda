import React from 'react';
import {
  RoomEditorInteractionStore,
  useEditorDragBadge,
} from '../../../state/roomEditorInteractionStore';

export interface EditorCursorDragBadgeProps {
  interactionStore: RoomEditorInteractionStore;
}

/**
 * Ultra-compact translucent floating pill tracking the cursor ONLY during active
 * Room Editor resize, stretch, scale, rotate, or vertical-lift drags.
 * Leaf subscriber isolated from parent React re-renders.
 */
export const EditorCursorDragBadge: React.FC<EditorCursorDragBadgeProps> = ({
  interactionStore,
}) => {
  const badge = useEditorDragBadge(interactionStore);
  const visible = Boolean(badge?.visible && badge.text);

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const x = badge ? Math.min(vw - 148, Math.max(12, badge.clientX + 20)) : -999;
  const y = badge ? Math.max(14, badge.clientY - 34) : -999;

  return (
    <div
      className={`pointer-events-none fixed left-0 top-0 z-50 transition-opacity duration-150 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
      style={{ transform: `translate3d(${x}px, ${y}px, 0)` }}
    >
      <div className="whitespace-nowrap rounded-full border border-[#FFF8E7]/25 bg-[#18111C]/90 px-3 py-1 font-mono text-[11px] font-semibold tracking-tight text-[#FFF8E7] shadow-[0_8px_22px_rgba(12,8,16,0.45)] backdrop-blur-md">
        {badge?.text ?? ''}
      </div>
    </div>
  );
};
