import React, { useState } from 'react';
import { RotateCw } from 'lucide-react';
import {
  CROSS_WORLD_PROP_REGISTRY,
  CrossWorldPropCategory,
  CrossWorldPropEntry,
} from '../../../utils/editor/crossWorldPropRegistry';
import type { FenceStyleId } from '../../../utils/roomCustomizationTypes';
import { FENCE_STYLE_CATALOG } from '../../../utils/editor/fencePathSolver';
import {
  BuildBrushKind,
  getPropEntryDisplayName,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import { soundFX } from '../../../utils/sound';
import { BuildMiniSvg, PropMiniSvg } from './EditorMiniPreviewSvgs';
import { FenceMiniSvg } from './EditorStairAndFenceMiniSvgs';

export interface EditorPropsPreviewFanProps {
  buildBrush: BuildBrushKind;
  onSelectBuildBrush: (brush: BuildBrushKind) => void;
  propEntry: CrossWorldPropEntry;
  onSelectPropEntry: (entry: CrossWorldPropEntry) => void;
  fenceStyle: FenceStyleId;
  onSelectFenceStyle: (style: FenceStyleId) => void;
  onRestoreScenicWindows?: () => void;
  ghostRotation: number;
  onRotateGhost: () => void;
}

const SUB_BRUSH_SET = new Set<BuildBrushKind>([
  'WINDOW',
  'ARCHWAY',
  'FENCE',
  'RAISED_DECK',
  'SUNKEN_BAY',
  'MEZZ_WING',
  'ARCH_WING',
]);

/**
 * Extracted Props fan card strip hosting regular cross-world props, 12 paint-to-draw
 * restaurant fences, adaptive Windows & Arches, and legacy Decks — keeping
 * `EditorVisualPreviewCards.tsx` lean and well below 350 lines.
 */
export const EditorPropsPreviewFan: React.FC<EditorPropsPreviewFanProps> = ({
  buildBrush,
  onSelectBuildBrush,
  propEntry,
  onSelectPropEntry,
  fenceStyle,
  onSelectFenceStyle,
  onRestoreScenicWindows,
  ghostRotation,
  onRotateGhost,
}) => {
  const [propCat, setPropCat] = useState<
    'ALL' | 'FENCES' | 'OPENINGS' | 'DECKS' | CrossWorldPropCategory
  >('ALL');

  const filteredProps =
    propCat === 'ALL'
      ? CROSS_WORLD_PROP_REGISTRY
      : CROSS_WORLD_PROP_REGISTRY.filter((p) => p.category === propCat);

  const isSubBrush = SUB_BRUSH_SET.has(buildBrush);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'ALL', label: 'All' },
              { id: 'FENCES', label: 'Fences' },
              { id: 'OPENINGS', label: 'Windows & Arches' },
              { id: 'DECKS', label: 'Decks' },
              { id: 'BOTANICAL', label: 'Plants' },
              { id: 'DECOR', label: 'Decor' },
              { id: 'STRUCTURE', label: 'Dividers' },
              { id: 'SEATING', label: 'Lounge' },
              { id: 'LIGHTING', label: 'Lamps' },
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setPropCat(cat.id);
                if (cat.id === 'FENCES') {
                  onSelectBuildBrush('FENCE');
                }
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
        {propCat !== 'FENCES' && propCat !== 'OPENINGS' && (
          <button
            type="button"
            onClick={onRotateGhost}
            title="Rotate 45° (R)"
            className="flex shrink-0 items-center gap-1 rounded-full bg-white/8 px-2.5 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-white/15"
          >
            <RotateCw className="h-3 w-3" />
            <span>{Math.round(((ghostRotation * 180) / Math.PI) % 360)}°</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {propCat === 'FENCES'
          ? FENCE_STYLE_CATALOG.map((fc) => {
              const active = buildBrush === 'FENCE' && fenceStyle === fc.id;
              return (
                <button
                  key={fc.id}
                  type="button"
                  title={`${fc.label} — Drag on floor to paint`}
                  onClick={() => {
                    soundFX.playUiClick();
                    onSelectFenceStyle(fc.id);
                    onSelectBuildBrush('FENCE');
                  }}
                  className={`flex shrink-0 flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[10px] font-bold transition-all active:scale-95 ${
                    active
                      ? 'bg-amber-400/22 text-amber-200 ring-1 ring-amber-300/70'
                      : 'bg-white/5 text-[#FFF8E7]/75 hover:bg-white/10'
                  }`}
                >
                  <FenceMiniSvg spec={fc} />
                  <span className="whitespace-nowrap">{fc.shortLabel}</span>
                </button>
              );
            })
          : propCat === 'OPENINGS'
          ? (
              <>
                {(
                  [
                    { id: 'WINDOW', label: 'Wall Window' },
                    { id: 'ARCHWAY', label: 'Archway' },
                  ] as const
                ).map((b) => {
                  const active = buildBrush === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        onSelectBuildBrush(b.id);
                      }}
                      className={`flex shrink-0 flex-col items-center gap-1 rounded-xl px-4 py-1.5 text-[10px] font-bold transition-all active:scale-95 ${
                        active
                          ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/65'
                          : 'bg-white/5 text-[#FFF8E7]/75 hover:bg-white/10'
                      }`}
                    >
                      <BuildMiniSvg kind={b.id} />
                      <span>{b.label}</span>
                    </button>
                  );
                })}
                {onRestoreScenicWindows && (
                  <button
                    type="button"
                    title="Bring back any hidden exterior Scenic Windows"
                    onClick={() => {
                      soundFX.playUiClick();
                      onRestoreScenicWindows();
                    }}
                    className="flex shrink-0 flex-col items-center gap-1 rounded-xl bg-white/5 px-3.5 py-1.5 text-[10px] font-bold text-sky-200 transition-all hover:bg-white/12 active:scale-95"
                  >
                    <BuildMiniSvg kind="WINDOW" />
                    <span>Scenic Windows</span>
                  </button>
                )}
              </>
            )
          : propCat === 'DECKS'
          ? (
              [
                { id: 'RAISED_DECK', label: 'Deck / Loft' },
                { id: 'SUNKEN_BAY', label: 'Sunken Bay' },
                { id: 'MEZZ_WING', label: 'Mezzanine' },
                { id: 'ARCH_WING', label: 'Arch Wing' },
              ] as const
            ).map((b) => {
              const active = buildBrush === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onSelectBuildBrush(b.id);
                  }}
                  className={`flex shrink-0 flex-col items-center gap-1 rounded-xl px-2.5 py-1.5 text-[10px] font-bold transition-all active:scale-95 ${
                    active
                      ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/65'
                      : 'bg-white/5 text-[#FFF8E7]/75 hover:bg-white/10'
                  }`}
                >
                  <BuildMiniSvg kind={b.id} />
                  <span>{b.label}</span>
                </button>
              );
            })
          : filteredProps.map((entry) => {
              const active = !isSubBrush && propEntry.id === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    if (isSubBrush) onSelectBuildBrush('FREE_FLOOR');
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
