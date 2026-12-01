import React, { useState } from 'react';
import { RotateCw } from 'lucide-react';
import {
  CROSS_WORLD_PROP_REGISTRY,
  CrossWorldPropCategory,
  CrossWorldPropEntry,
} from '../../../utils/editor/crossWorldPropRegistry';
import { getPropEntryDisplayName } from '../../diorama2d/viewer/editor/editorToolTypes';
import { soundFX } from '../../../utils/sound';
import { PropMiniSvg } from './EditorMiniPreviewSvgs';

export interface EditorPropsPreviewFanProps {
  propEntry: CrossWorldPropEntry;
  onSelectPropEntry: (entry: CrossWorldPropEntry) => void;
  ghostRotation: number;
  onRotateGhost: () => void;
}

const PROP_CATEGORY_TABS: ReadonlyArray<{
  id: 'ALL' | CrossWorldPropCategory;
  label: string;
}> = [
  { id: 'ALL', label: 'All' },
  { id: 'BOTANICAL', label: 'Plants' },
  { id: 'DECOR', label: 'Decor' },
  { id: 'STRUCTURE', label: 'Dividers' },
  { id: 'SEATING', label: 'Lounge' },
  { id: 'LIGHTING', label: 'Lamps' },
];

/**
 * Clean Furniture & Decor Props fan (`All`, `Plants`, `Decor`, `Dividers`, `Lounge`, `Lamps`).
 * All architectural tools (Fences, Walls, Openings, Platforms/Pits) live cleanly in `BUILD`.
 */
export const EditorPropsPreviewFan: React.FC<EditorPropsPreviewFanProps> = ({
  propEntry,
  onSelectPropEntry,
  ghostRotation,
  onRotateGhost,
}) => {
  const [propCat, setPropCat] = useState<'ALL' | CrossWorldPropCategory>('ALL');

  const filteredProps =
    propCat === 'ALL'
      ? CROSS_WORLD_PROP_REGISTRY
      : CROSS_WORLD_PROP_REGISTRY.filter((p) => p.category === propCat);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto">
          {PROP_CATEGORY_TABS.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setPropCat(cat.id);
              }}
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors ${
                propCat === cat.id
                  ? 'bg-amber-400 text-[#1E130A]'
                  : 'text-[#FFF8E7]/65 hover:bg-white/10'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onRotateGhost}
          title="Rotate 45° (R)"
          className="flex shrink-0 items-center gap-1 rounded-full bg-white/8 px-2.5 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-white/15"
        >
          <RotateCw className="h-3 w-3" />
          <span>{Math.round(((ghostRotation * 180) / Math.PI) % 360)}°</span>
        </button>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {filteredProps.map((entry) => {
          const active = propEntry.id === entry.id;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onSelectPropEntry(entry);
              }}
              className={`flex shrink-0 flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[10px] font-bold transition-all ${
                active
                  ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/65'
                  : 'bg-white/5 text-[#FFF8E7]/75 hover:bg-white/10'
              }`}
            >
              <PropMiniSvg
                kind={entry.baseKind}
                accent={entry.accentHex}
                secondary={entry.secondaryHex}
              />
              <span className="whitespace-nowrap">{getPropEntryDisplayName(entry)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
