import React from 'react';
import { Copy, Eraser, Link2, RotateCw, Unlink2 } from 'lucide-react';
import {
  CrossWorldPropEntry,
} from '../../../utils/editor/crossWorldPropRegistry';
import {
  CrossWorldMaterialCategory,
} from '../../../utils/editor/crossWorldMaterials';
import {
  CustomRoomShape,
  FenceStyleId,
  StaircaseStyleId,
} from '../../../utils/roomCustomizationTypes';
import { STAIRCASE_STYLE_CATALOG } from '../../../utils/editor/stairPlacementSolver';
import { StaircaseMiniSvg } from './EditorStairAndFenceMiniSvgs';
import { EditorPropsPreviewFan } from './EditorPropsPreviewFan';
import {
  BuildBrushKind,
  PaintBrushSpec,
  RoomEditorToolMode,
  TABLE_BRUSH_CATALOG,
  TableBrushSpec,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import { soundFX } from '../../../utils/sound';
import { BuildMiniSvg, TableMiniSvg } from './EditorMiniPreviewSvgs';

const ROOM_SHAPES: ReadonlyArray<{ id: CustomRoomShape; label: string }> = [
  { id: 'RECT', label: 'Rect' },
  { id: 'L_LOUNGE', label: 'L-Lounge' },
  { id: 'OCTAGON', label: 'Octagon' },
  { id: 'TERRACE', label: 'Terrace' },
  { id: 'COURTYARD', label: 'Courtyard' },
];

interface EditorVisualPreviewCardsProps {
  toolMode: RoomEditorToolMode;
  buildBrush: BuildBrushKind;
  onSelectBuildBrush: (brush: BuildBrushKind) => void;
  floorBuildLevelY?: number;
  onSelectFloorBuildLevelY?: (elevY: number) => void;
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
  paintBrush: PaintBrushSpec;
  onSelectPaintBrush: (spec: PaintBrushSpec) => void;
  onApplyMaterialImmediate: (cat: CrossWorldMaterialCategory, swatchId: string, label: string, hex: string) => void;
  onSelectToolMode: (mode: RoomEditorToolMode) => void;
  isOrbiting: boolean;
}

/**
 * Compact visual SVG preview card fan docked directly above EditorBottomToolDock.
 * Replaces text-heavy drawers with instant miniature previews + live 3D hover ghosts.
 */
export const EditorVisualPreviewCards: React.FC<EditorVisualPreviewCardsProps> = ({
  toolMode,
  buildBrush,
  onSelectBuildBrush,
  floorBuildLevelY = 0,
  onSelectFloorBuildLevelY,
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
  paintBrush,
  onSelectPaintBrush,
  onApplyMaterialImmediate,
  onSelectToolMode,
  isOrbiting,
}) => {
  // Move & Paint open ZERO bottom drawer (Paint blooms a curved swatch arc on click!)
  if (toolMode === 'MOVE' || toolMode === 'PAINT') return null;

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-[74px] z-40 flex justify-center px-3 transition-opacity duration-200 ${
        isOrbiting ? 'opacity-25' : 'opacity-100'
      }`}
    >
      <div className="pointer-events-auto max-w-[min(92vw,740px)] rounded-2xl border border-[#F5E8D0]/20 bg-[#18111C]/96 px-3 py-2.5 shadow-[0_14px_36px_rgba(8,4,12,0.58)]">
        {/* BUILD FAN — ONLY Floor, Wall, and Stairs (with 12 world staircase designs) */}
        {toolMode === 'BUILD' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-center gap-2 overflow-x-auto">
              {(
                [
                  { id: 'ADD_ROOM', label: 'Floor' },
                  { id: 'WALL', label: 'Wall' },
                  { id: 'STAIR', label: 'Stairs' },
                ] as const
              ).map((b) => {
                const active =
                  buildBrush === b.id ||
                  (b.id === 'ADD_ROOM' &&
                    (buildBrush === 'FREE_FLOOR' || buildBrush === 'CARVE_ROOM'));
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
            </div>

            {/* 12 World Staircase Designs picker when Stairs is active */}
            {buildBrush === 'STAIR' && onSelectStairStyle && (
              <div className="flex items-center gap-1.5 overflow-x-auto border-t border-white/10 pt-1.5 pb-0.5">
                {STAIRCASE_STYLE_CATALOG.map((st) => {
                  const active = stairStyle === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        onSelectStairStyle(st.id);
                      }}
                      title={st.label}
                      className={`flex shrink-0 flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[10px] font-bold transition-all active:scale-95 ${
                        active
                          ? 'bg-amber-400/22 text-amber-200 ring-1 ring-amber-300/70'
                          : 'bg-white/5 text-[#FFF8E7]/75 hover:bg-white/10'
                      }`}
                    >
                      <StaircaseMiniSvg spec={st} />
                      <span className="whitespace-nowrap">{st.shortLabel}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={onRotateGhost}
                  title="Turn Stairs 90° (R)"
                  className="ml-1 flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-amber-200 hover:bg-white/18"
                >
                  <RotateCw className="h-3 w-3" />
                  <span>{Math.round(((ghostRotation * 180) / Math.PI) % 360)}°</span>
                </button>
              </div>
            )}

            {/* Unified Floor controls: + Floor / - Floor + Floor Height (1F / 2F / 3F) + Silhouettes + Walls */}
            {buildBrush !== 'STAIR' && buildBrush !== 'WALL' && (
              <div className="flex flex-wrap items-center justify-center gap-1 border-t border-white/10 pt-1.5">
                {(
                  [
                    { id: 'ADD_ROOM', label: '+ Floor' },
                    { id: 'CARVE_ROOM', label: '- Floor' },
                  ] as const
                ).map((sub) => {
                  const isActive =
                    sub.id === 'ADD_ROOM'
                      ? buildBrush === 'ADD_ROOM' || buildBrush === 'FREE_FLOOR'
                      : buildBrush === 'CARVE_ROOM';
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
                {onSelectFloorBuildLevelY && (
                  <>
                    <span className="mx-1 h-3 w-px bg-white/15" />
                    {(
                      [
                        { y: 0, label: '1F' },
                        { y: 128, label: '2F' },
                        { y: 256, label: '3F' },
                      ] as const
                    ).map((lvl) => (
                      <button
                        key={lvl.y}
                        type="button"
                        title={`Paint custom-shape floor on ${lvl.label}`}
                        onClick={() => {
                          soundFX.playUiClick();
                          onSelectFloorBuildLevelY(lvl.y);
                          if (buildBrush === 'CARVE_ROOM') onSelectBuildBrush('ADD_ROOM');
                        }}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black transition-colors ${
                          floorBuildLevelY === lvl.y
                            ? 'bg-sky-400 text-[#071B2A]'
                            : 'bg-white/6 text-[#FFF8E7]/70 hover:bg-white/12'
                        }`}
                      >
                        {lvl.label}
                      </button>
                    ))}
                  </>
                )}
                <span className="mx-1 h-3 w-px bg-white/15" />
                {ROOM_SHAPES.map((sh) => {
                  const active = activeRoomShape === sh.id;
                  return (
                    <button
                      key={sh.id}
                      type="button"
                      onClick={() => {
                        soundFX.playEditorPop(0.95);
                        onSelectRoomShape(sh.id);
                      }}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors ${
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
                        ? 'Auto-wrap perimeter walls to sculpted floor (click to decouple)'
                        : 'Walls decoupled from sculpted floor (click to couple)'
                    }
                    className={`ml-1 flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition-colors ${
                      autoWrapContourWalls
                        ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/60'
                        : 'bg-white/6 text-[#FFF8E7]/60 hover:bg-white/12'
                    }`}
                  >
                    {autoWrapContourWalls ? (
                      <Link2 className="h-3 w-3" />
                    ) : (
                      <Unlink2 className="h-3 w-3" />
                    )}
                    <span>Walls</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* TABLES FAN */}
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

        {/* PROPS FAN (extracted into EditorPropsPreviewFan with 12 Fences + Windows & Arches + Decks + Props) */}
        {toolMode === 'PROPS' && (
          <EditorPropsPreviewFan
            buildBrush={buildBrush}
            onSelectBuildBrush={onSelectBuildBrush}
            propEntry={propEntry}
            onSelectPropEntry={onSelectPropEntry}
            fenceStyle={fenceStyle}
            onSelectFenceStyle={onSelectFenceStyle ?? (() => {})}
            onRestoreScenicWindows={onRestoreScenicWindows}
            ghostRotation={ghostRotation}
            onRotateGhost={onRotateGhost}
          />
        )}

        {/* CLONE / ERASE SUB-SWITCHER */}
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
