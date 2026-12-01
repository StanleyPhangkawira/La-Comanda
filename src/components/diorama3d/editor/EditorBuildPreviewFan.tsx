import React from 'react';
import { AlertTriangle, Eye, EyeOff, Link2, RotateCw, Unlink2 } from 'lucide-react';
import {
  CustomRoomShape,
  FenceStyleId,
  StaircaseStyleId,
} from '../../../utils/roomCustomizationTypes';
import {
  NeedsStairsBeacon,
  STAIRCASE_STYLE_CATALOG,
} from '../../../utils/editor/stairPlacementSolver';
import { FENCE_STYLE_CATALOG } from '../../../utils/editor/fencePathSolver';
import type { BuildBrushKind } from '../../diorama2d/viewer/editor/editorToolTypes';
import { soundFX } from '../../../utils/sound';
import { BuildMiniSvg } from './EditorMiniPreviewSvgs';
import { FenceMiniSvg, StaircaseMiniSvg } from './EditorStairAndFenceMiniSvgs';

type BuildCategory = 'FLOOR' | 'PLATFORM' | 'WALLS' | 'STAIRS_FENCES';

const ROOM_SHAPES: ReadonlyArray<{ id: CustomRoomShape; label: string }> = [
  { id: 'RECT', label: 'Rect' },
  { id: 'L_LOUNGE', label: 'L-Lounge' },
  { id: 'OCTAGON', label: 'Octagon' },
  { id: 'TERRACE', label: 'Terrace' },
  { id: 'COURTYARD', label: 'Courtyard' },
];

const PLATFORM_PIT_BRUSHES: ReadonlyArray<{ id: BuildBrushKind; label: string }> = [
  { id: 'RAISED_DECK', label: 'Stage +24' },
  { id: 'SUNKEN_BAY', label: 'Sunken Pit -24' },
  { id: 'MEZZ_LOFT', label: 'Mezz Loft +64' },
];

export interface EditorBuildPreviewFanProps {
  buildBrush: BuildBrushKind;
  onSelectBuildBrush: (brush: BuildBrushKind) => void;
  floorBuildStory: '1F' | '2F' | '3F';
  onSelectFloorBuildStory: (story: '1F' | '2F' | '3F') => void;
  storyXRayFade: boolean;
  onToggleStoryXRayFade: () => void;
  needsStairsBeacons?: readonly NeedsStairsBeacon[];
  onJumpToStairBeacon?: (beacon: NeedsStairsBeacon) => void;
  onRestoreScenicWindows?: () => void;
  stairStyle: StaircaseStyleId;
  onSelectStairStyle?: (style: StaircaseStyleId) => void;
  fenceStyle: FenceStyleId;
  onSelectFenceStyle?: (style: FenceStyleId) => void;
  activeRoomShape: CustomRoomShape;
  onSelectRoomShape: (shape: CustomRoomShape) => void;
  autoWrapContourWalls: boolean;
  onToggleAutoWrapContourWalls?: () => void;
  ghostRotation: number;
  onRotateGhost: () => void;
}

function categoryForBrush(brush: BuildBrushKind): BuildCategory {
  if (brush === 'RAISED_DECK' || brush === 'SUNKEN_BAY' || brush === 'MEZZ_LOFT') return 'PLATFORM';
  if (brush === 'WALL' || brush === 'WINDOW' || brush === 'ARCHWAY') return 'WALLS';
  if (brush === 'STAIR' || brush === 'FENCE') return 'STAIRS_FENCES';
  return 'FLOOR';
}

/**
 * Reorganized 4-category Architectural BUILD fan:
 * 1) Floor (`+ Floor`, `- Floor`, sticky `1F | 2F | 3F`, Story X-Ray, Starter Shapes, Auto-Walls)
 * 2) Platform / Pit (`Stage +24`, `Sunken Pit -24`, `Mezz Loft +64`)
 * 3) Walls & Openings (`Wall`, `Window`, `Archway`, `Scenic Windows` restore)
 * 4) Stairs & Fences (`Stair` + 12 designs + `Rotate 90°` + `Fence` + 12 designs)
 */
export const EditorBuildPreviewFan: React.FC<EditorBuildPreviewFanProps> = ({
  buildBrush,
  onSelectBuildBrush,
  floorBuildStory,
  onSelectFloorBuildStory,
  storyXRayFade,
  onToggleStoryXRayFade,
  needsStairsBeacons = [],
  onJumpToStairBeacon,
  onRestoreScenicWindows,
  stairStyle,
  onSelectStairStyle,
  fenceStyle,
  onSelectFenceStyle,
  activeRoomShape,
  onSelectRoomShape,
  autoWrapContourWalls,
  onToggleAutoWrapContourWalls,
  ghostRotation,
  onRotateGhost,
}) => {
  const activeCat = categoryForBrush(buildBrush);

  const selectCategory = (cat: BuildCategory) => {
    soundFX.playUiClick();
    if (cat === 'FLOOR' && activeCat !== 'FLOOR') onSelectBuildBrush('ADD_ROOM');
    else if (cat === 'PLATFORM' && activeCat !== 'PLATFORM') onSelectBuildBrush('RAISED_DECK');
    else if (cat === 'WALLS' && activeCat !== 'WALLS') onSelectBuildBrush('WALL');
    else if (cat === 'STAIRS_FENCES' && activeCat !== 'STAIRS_FENCES') onSelectBuildBrush('STAIR');
  };

  return (
    <div className="flex flex-col gap-2">
      {/* 4 Architectural Category Pills + Needs-Stairs Beacon Chip */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center justify-center gap-1.5">
          {(
            [
              { id: 'FLOOR', label: 'Floor', iconKind: buildBrush === 'CARVE_ROOM' ? 'CARVE_ROOM' : 'ADD_ROOM' },
              { id: 'PLATFORM', label: 'Platform / Pit', iconKind: 'RAISED_DECK' },
              { id: 'WALLS', label: 'Walls & Openings', iconKind: 'WALL' },
              { id: 'STAIRS_FENCES', label: 'Stairs & Fences', iconKind: 'STAIR' },
            ] as const
          ).map((c) => {
            const active = activeCat === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => selectCategory(c.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1 text-[10px] font-bold transition-all active:scale-95 ${
                  active
                    ? 'bg-amber-400/22 text-amber-200 ring-1 ring-amber-300/65'
                    : 'bg-white/5 text-[#FFF8E7]/75 hover:bg-white/10'
                }`}
              >
                <BuildMiniSvg kind={c.iconKind} />
                <span className="whitespace-nowrap">{c.label}</span>
              </button>
            );
          })}
        </div>

        {needsStairsBeacons.length > 0 && onJumpToStairBeacon && (
          <button
            type="button"
            title={`Place stairs for ${needsStairsBeacons[0].label}`}
            onClick={() => {
              soundFX.playUiClick();
              onJumpToStairBeacon(needsStairsBeacons[0]);
            }}
            className="flex shrink-0 items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-1 text-[10px] font-bold text-amber-200 ring-1 ring-amber-400/60 hover:bg-amber-500/30"
          >
            <AlertTriangle className="h-3 w-3 text-amber-300" />
            <span className="whitespace-nowrap">Needs Stairs ({needsStairsBeacons.length})</span>
          </button>
        )}
      </div>

      {/* Category 1: Floor (64px Sculpt, Sticky 1F/2F/3F, Story X-Ray, Story Shapes, Auto-Walls) */}
      {activeCat === 'FLOOR' && (
        <div className="flex flex-wrap items-center justify-center gap-1 border-t border-white/10 pt-1.5">
          {(
            [
              { id: 'ADD_ROOM', label: '+ Floor' },
              { id: 'CARVE_ROOM', label: '- Floor' },
            ] as const
          ).map((sub) => {
            const isActive = buildBrush === sub.id;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onSelectBuildBrush(sub.id);
                }}
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors ${
                  isActive
                    ? sub.id === 'CARVE_ROOM'
                      ? 'bg-rose-400 text-[#220912]'
                      : 'bg-emerald-400 text-[#0B1E16]'
                    : 'bg-white/6 text-[#FFF8E7]/75 hover:bg-white/12'
                }`}
              >
                {sub.label}
              </button>
            );
          })}

          <span className="mx-1 h-3 w-px bg-white/15" />
          {(['1F', '2F', '3F'] as const).map((st) => (
            <button
              key={st}
              type="button"
              title={`Sculpt ${st} story (keeps + / - Floor active)`}
              onClick={() => {
                soundFX.playUiClick();
                onSelectFloorBuildStory(st);
              }}
              className={`rounded-full px-2 py-0.5 text-[10px] font-black transition-colors ${
                floorBuildStory === st
                  ? 'bg-sky-400 text-[#071B2A]'
                  : 'bg-white/6 text-[#FFF8E7]/70 hover:bg-white/12'
              }`}
            >
              {st}
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onToggleStoryXRayFade();
            }}
            title={
              storyXRayFade
                ? 'Story X-Ray On (upper stories fade when editing lower levels)'
                : 'Story X-Ray Off (all stories solid)'
            }
            className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition-colors ${
              storyXRayFade
                ? 'bg-sky-400/20 text-sky-200 ring-1 ring-sky-300/50'
                : 'bg-white/6 text-[#FFF8E7]/60 hover:bg-white/12'
            }`}
          >
            {storyXRayFade ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            <span>X-Ray</span>
          </button>

          <span className="mx-1 h-3 w-px bg-white/15" />
          {ROOM_SHAPES.map((sh) => {
            const active = floorBuildStory === '1F' && activeRoomShape === sh.id;
            return (
              <button
                key={sh.id}
                type="button"
                title={`Apply ${sh.label} silhouette to ${floorBuildStory}`}
                onClick={() => {
                  soundFX.playEditorPop(0.95);
                  onSelectRoomShape(sh.id);
                }}
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold transition-colors ${
                  active
                    ? 'bg-amber-400 text-[#1E130A]'
                    : 'text-[#FFF8E7]/65 hover:bg-white/10 hover:text-[#FFF8E7]'
                }`}
              >
                {sh.label}
              </button>
            );
          })}

          {onToggleAutoWrapContourWalls && (
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleAutoWrapContourWalls();
              }}
              title={
                autoWrapContourWalls
                  ? 'Auto-wrap perimeter walls to sculpted 1F floor (click to unlink)'
                  : 'Walls decoupled from sculpted floor (click to link)'
              }
              className={`ml-1 flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition-colors ${
                autoWrapContourWalls
                  ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/60'
                  : 'bg-white/6 text-[#FFF8E7]/60 hover:bg-white/12'
              }`}
            >
              {autoWrapContourWalls ? <Link2 className="h-3 w-3" /> : <Unlink2 className="h-3 w-3" />}
              <span>Auto-Walls</span>
            </button>
          )}
        </div>
      )}

      {/* Category 2: Platform / Pit */}
      {activeCat === 'PLATFORM' && (
        <div className="flex items-center justify-center gap-2 border-t border-white/10 pt-1.5">
          {PLATFORM_PIT_BRUSHES.map((b) => {
            const active = buildBrush === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onSelectBuildBrush(b.id);
                }}
                className={`flex shrink-0 flex-col items-center gap-1 rounded-xl px-3.5 py-1.5 text-[10px] font-bold transition-all active:scale-95 ${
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
        </div>
      )}

      {/* Category 3: Walls & Openings */}
      {activeCat === 'WALLS' && (
        <div className="flex items-center justify-center gap-2 overflow-x-auto border-t border-white/10 pt-1.5">
          {(
            [
              { id: 'WALL', label: 'Wall' },
              { id: 'WINDOW', label: 'Window' },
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
              title="Restore any hidden exterior Scenic Windows"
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
        </div>
      )}

      {/* Category 4: Stairs & Fences (12 Stair designs + Rotate 90° + 12 Fence designs) */}
      {activeCat === 'STAIRS_FENCES' && (
        <div className="flex flex-col gap-1.5 border-t border-white/10 pt-1.5">
          <div className="flex items-center justify-center gap-2">
            {(
              [
                { id: 'STAIR', label: 'Stair' },
                { id: 'FENCE', label: 'Fence' },
              ] as const
            ).map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onSelectBuildBrush(sub.id);
                }}
                className={`flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[10px] font-bold transition-colors ${
                  buildBrush === sub.id
                    ? 'bg-amber-400 text-[#1E130A]'
                    : 'bg-white/6 text-[#FFF8E7]/75 hover:bg-white/12'
                }`}
              >
                <span>{sub.label}</span>
              </button>
            ))}
            {buildBrush === 'STAIR' && (
              <button
                type="button"
                onClick={onRotateGhost}
                title="Rotate Stairs 90° (R)"
                className="flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-white/18"
              >
                <RotateCw className="h-3 w-3" />
                <span>{Math.round(((ghostRotation * 180) / Math.PI) % 360)}°</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {buildBrush === 'STAIR'
              ? STAIRCASE_STYLE_CATALOG.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onSelectStairStyle?.(st.id);
                    }}
                    title={st.label}
                    className={`flex shrink-0 flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[10px] font-bold transition-all active:scale-95 ${
                      stairStyle === st.id
                        ? 'bg-amber-400/22 text-amber-200 ring-1 ring-amber-300/70'
                        : 'bg-white/5 text-[#FFF8E7]/75 hover:bg-white/10'
                    }`}
                  >
                    <StaircaseMiniSvg spec={st} />
                    <span className="whitespace-nowrap">{st.shortLabel}</span>
                  </button>
                ))
              : FENCE_STYLE_CATALOG.map((fc) => (
                  <button
                    key={fc.id}
                    type="button"
                    title={`${fc.label} — Drag on floor to paint`}
                    onClick={() => {
                      soundFX.playUiClick();
                      onSelectFenceStyle?.(fc.id);
                    }}
                    className={`flex shrink-0 flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[10px] font-bold transition-all active:scale-95 ${
                      fenceStyle === fc.id
                        ? 'bg-amber-400/22 text-amber-200 ring-1 ring-amber-300/70'
                        : 'bg-white/5 text-[#FFF8E7]/75 hover:bg-white/10'
                    }`}
                  >
                    <FenceMiniSvg spec={fc} />
                    <span className="whitespace-nowrap">{fc.shortLabel}</span>
                  </button>
                ))}
          </div>
        </div>
      )}
    </div>
  );
};
