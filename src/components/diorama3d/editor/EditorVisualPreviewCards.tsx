import React from 'react';
import { Copy, Eraser } from 'lucide-react';
import type { CrossWorldPropEntry } from '../../../utils/editor/crossWorldPropRegistry';
import type {
  CustomRoomShape,
  FenceStyleId,
  StaircaseStyleId,
} from '../../../utils/roomCustomizationTypes';
import type { NeedsStairsBeacon } from '../../../utils/editor/stairPlacementSolver';
import { EditorBuildPreviewFan } from './EditorBuildPreviewFan';
import { EditorPropsPreviewFan } from './EditorPropsPreviewFan';
import {
  BuildBrushKind,
  RoomEditorToolMode,
  TABLE_BRUSH_CATALOG,
  TableBrushSpec,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import { soundFX } from '../../../utils/sound';
import { TableMiniSvg } from './EditorMiniPreviewSvgs';

interface EditorVisualPreviewCardsProps {
  toolMode: RoomEditorToolMode;
  buildBrush: BuildBrushKind;
  onSelectBuildBrush: (brush: BuildBrushKind) => void;
  floorBuildStory?: '1F' | '2F' | '3F';
  onSelectFloorBuildStory?: (story: '1F' | '2F' | '3F') => void;
  storyXRayFade?: boolean;
  onToggleStoryXRayFade?: () => void;
  needsStairsBeacons?: readonly NeedsStairsBeacon[];
  onJumpToStairBeacon?: (beacon: NeedsStairsBeacon) => void;
  onRestoreScenicWindows?: () => void;
  stairStyle?: StaircaseStyleId;
  onSelectStairStyle?: (style: StaircaseStyleId) => void;
  activeRoomShape: CustomRoomShape;
  onSelectRoomShape: (shape: CustomRoomShape) => void;
  autoWrapContourWalls?: boolean;
  onToggleAutoWrapContourWalls?: () => void;
  tableBrush: TableBrushSpec;
  onSelectTableBrush: (spec: TableBrushSpec) => void;
  propEntry: CrossWorldPropEntry;
  onSelectPropEntry: (entry: CrossWorldPropEntry) => void;
  fenceStyle?: FenceStyleId;
  onSelectFenceStyle?: (style: FenceStyleId) => void;
  ghostRotation: number;
  onRotateGhost: () => void;
  onSelectToolMode: (mode: RoomEditorToolMode) => void;
  isOrbiting: boolean;
}

/**
 * Compact visual SVG preview card fan docked directly above EditorBottomToolDock.
 * Delegates BUILD to `EditorBuildPreviewFan` and PROPS to `EditorPropsPreviewFan`.
 */
export const EditorVisualPreviewCards: React.FC<EditorVisualPreviewCardsProps> = ({
  toolMode,
  buildBrush,
  onSelectBuildBrush,
  floorBuildStory = '1F',
  onSelectFloorBuildStory,
  storyXRayFade = false,
  onToggleStoryXRayFade,
  needsStairsBeacons = [],
  onJumpToStairBeacon,
  onRestoreScenicWindows,
  stairStyle = 'stair_w1',
  onSelectStairStyle,
  activeRoomShape,
  onSelectRoomShape,
  autoWrapContourWalls = true,
  onToggleAutoWrapContourWalls,
  tableBrush,
  onSelectTableBrush,
  propEntry,
  onSelectPropEntry,
  fenceStyle = 'fence_wrought_iron',
  onSelectFenceStyle,
  ghostRotation,
  onRotateGhost,
  onSelectToolMode,
  isOrbiting,
}) => {
  if (toolMode === 'MOVE' || toolMode === 'PAINT') return null;

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-[74px] z-40 flex justify-center px-3 transition-opacity duration-200 ${
        isOrbiting ? 'opacity-25' : 'opacity-100'
      }`}
    >
      <div className="pointer-events-auto max-w-[min(92vw,780px)] rounded-2xl border border-[#F5E8D0]/20 bg-[#18111C]/96 px-3 py-2.5 shadow-[0_14px_36px_rgba(8,4,12,0.58)]">
        {toolMode === 'BUILD' && (
          <EditorBuildPreviewFan
            buildBrush={buildBrush}
            onSelectBuildBrush={onSelectBuildBrush}
            floorBuildStory={floorBuildStory}
            onSelectFloorBuildStory={onSelectFloorBuildStory ?? (() => {})}
            storyXRayFade={storyXRayFade}
            onToggleStoryXRayFade={onToggleStoryXRayFade ?? (() => {})}
            needsStairsBeacons={needsStairsBeacons}
            onJumpToStairBeacon={onJumpToStairBeacon}
            onRestoreScenicWindows={onRestoreScenicWindows}
            stairStyle={stairStyle}
            onSelectStairStyle={onSelectStairStyle}
            fenceStyle={fenceStyle}
            onSelectFenceStyle={onSelectFenceStyle}
            activeRoomShape={activeRoomShape}
            onSelectRoomShape={onSelectRoomShape}
            autoWrapContourWalls={autoWrapContourWalls}
            onToggleAutoWrapContourWalls={onToggleAutoWrapContourWalls}
            ghostRotation={ghostRotation}
            onRotateGhost={onRotateGhost}
          />
        )}

        {toolMode === 'TABLES' && (
          <div className="flex items-center justify-center gap-1.5 overflow-x-auto">
            {TABLE_BRUSH_CATALOG.map((spec) => {
              const active = tableBrush.id === spec.id;
              return (
                <button
                  key={spec.id}
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onSelectTableBrush(spec);
                  }}
                  className={`flex shrink-0 flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-bold transition-all ${
                    active
                      ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/65'
                      : 'bg-white/5 text-[#FFF8E7]/75 hover:bg-white/10'
                  }`}
                >
                  <TableMiniSvg spec={spec} />
                  <span>{spec.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {toolMode === 'PROPS' && (
          <EditorPropsPreviewFan
            propEntry={propEntry}
            onSelectPropEntry={onSelectPropEntry}
            ghostRotation={ghostRotation}
            onRotateGhost={onRotateGhost}
          />
        )}

        {(toolMode === 'CLONE' || toolMode === 'ERASE') && (
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => onSelectToolMode('CLONE')}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[11px] font-bold transition-all ${
                toolMode === 'CLONE'
                  ? 'bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-300/70'
                  : 'bg-white/5 text-[#FFF8E7]/70 hover:bg-white/10'
              }`}
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Clone Stamp</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectToolMode('ERASE')}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[11px] font-bold transition-all ${
                toolMode === 'ERASE'
                  ? 'bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/75'
                  : 'bg-white/5 text-[#FFF8E7]/70 hover:bg-white/10'
              }`}
            >
              <Eraser className="h-3.5 w-3.5" />
              <span>Erase Brush</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
