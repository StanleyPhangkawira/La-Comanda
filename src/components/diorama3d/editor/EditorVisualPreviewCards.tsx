import React, { useState } from 'react';
import { Copy, Eraser, RotateCw } from 'lucide-react';
import {
  CROSS_WORLD_PROP_REGISTRY,
  CrossWorldPropCategory,
  CrossWorldPropEntry,
} from '../../../utils/editor/crossWorldPropRegistry';
import {
  CROSS_WORLD_MATERIAL_SWATCHES,
  CrossWorldMaterialCategory,
} from '../../../utils/editor/crossWorldMaterials';
import { CustomRoomShape } from '../../../utils/roomCustomizationTypes';
import {
  BuildBrushKind,
  getPropEntryDisplayName,
  PaintBrushCategory,
  PaintBrushSpec,
  RoomEditorToolMode,
  SEAT_PAINT_SWATCHES,
  TABLE_BRUSH_CATALOG,
  TableBrushSpec,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import { soundFX } from '../../../utils/sound';
import { EditorMaterialPreviewStrip } from './EditorMaterialPreviewStrip';
import { BuildMiniSvg, PropMiniSvg, TableMiniSvg } from './EditorMiniPreviewSvgs';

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
  activeRoomShape: CustomRoomShape;
  onSelectRoomShape: (shape: CustomRoomShape) => void;
  tableBrush: TableBrushSpec;
  onSelectTableBrush: (spec: TableBrushSpec) => void;
  propEntry: CrossWorldPropEntry;
  onSelectPropEntry: (entry: CrossWorldPropEntry) => void;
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
  activeRoomShape,
  onSelectRoomShape,
  tableBrush,
  onSelectTableBrush,
  propEntry,
  onSelectPropEntry,
  ghostRotation,
  onRotateGhost,
  paintBrush,
  onSelectPaintBrush,
  onApplyMaterialImmediate,
  onSelectToolMode,
  isOrbiting,
}) => {
  const [propCat, setPropCat] = useState<'ALL' | CrossWorldPropCategory>('ALL');
  const [paintTab, setPaintTab] = useState<PaintBrushCategory>('SEAT');

  if (toolMode === 'MOVE') return null;

  const filteredProps =
    propCat === 'ALL'
      ? CROSS_WORLD_PROP_REGISTRY
      : CROSS_WORLD_PROP_REGISTRY.filter((p) => p.category === propCat);

  const paintSwatches =
    paintTab === 'SEAT'
      ? []
      : CROSS_WORLD_MATERIAL_SWATCHES.filter((s) => s.category === paintTab);

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-[74px] z-40 flex justify-center px-3 transition-opacity duration-200 ${
        isOrbiting ? 'opacity-25' : 'opacity-100'
      }`}
    >
      <div className="pointer-events-auto max-w-[min(92vw,740px)] rounded-2xl border border-[#F5E8D0]/20 bg-[#18111C]/96 px-3 py-2.5 shadow-[0_14px_36px_rgba(8,4,12,0.58)]">
        {/* BUILD FAN */}
        {toolMode === 'BUILD' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-center gap-1.5 overflow-x-auto">
              {(
                [
                  { id: 'ADD_ROOM', label: '+ Room' },
                  { id: 'CARVE_ROOM', label: 'Carve' },
                  { id: 'WALL', label: 'Wall' },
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
              })}
            </div>
            {/* Compact Room Silhouette Switcher */}
            <div className="flex items-center justify-center gap-1 border-t border-white/10 pt-1.5">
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
            </div>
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

        {/* PROPS FAN */}
        {toolMode === 'PROPS' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 overflow-x-auto">
                {(
                  [
                    { id: 'ALL', label: 'All' },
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
                    }}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors ${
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
        )}

        {/* PAINT SWATCH FAN */}
        {toolMode === 'PAINT' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-center gap-1">
              {(
                [
                  { id: 'SEAT', label: 'Seats' },
                  { id: 'FLOOR', label: 'Floor' },
                  { id: 'WALL', label: 'Walls' },
                  { id: 'TABLE', label: 'Tables' },
                  { id: 'RUG', label: 'Rug' },
                  { id: 'WAITING', label: 'Line' },
                  { id: 'TRIM', label: 'Trim' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setPaintTab(tab.id);
                  }}
                  className={`rounded-full px-3 py-0.5 text-[10px] font-bold transition-colors ${
                    paintTab === tab.id
                      ? 'bg-amber-400 text-[#1E130A]'
                      : 'text-[#FFF8E7]/65 hover:bg-white/10'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {paintTab === 'SEAT' ? (
              <div className="flex items-center justify-center gap-2">
                {SEAT_PAINT_SWATCHES.map((sw) => {
                  const active =
                    paintBrush.category === 'SEAT' && paintBrush.seatColor === sw.seatColor;
                  return (
                    <button
                      key={sw.label}
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        onSelectPaintBrush({
                          category: 'SEAT',
                          label: sw.label,
                          hex: sw.hex,
                          seatColor: sw.seatColor,
                        });
                      }}
                      className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold transition-all ${
                        active
                          ? 'bg-white/15 text-[#FFF8E7] ring-1 ring-amber-300'
                          : 'bg-white/5 text-[#FFF8E7]/75 hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-white/40"
                        style={{ backgroundColor: sw.hex }}
                      />
                      <span>{sw.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <EditorMaterialPreviewStrip
                swatches={paintSwatches}
                activeSwatchId={paintBrush.swatchId}
                onSelectSwatch={onSelectPaintBrush}
                onApplyMaterialImmediate={onApplyMaterialImmediate}
              />
            )}
          </div>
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
