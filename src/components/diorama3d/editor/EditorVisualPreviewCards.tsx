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
import {
  CustomRoomShape,
  PlaceablePropKind,
} from '../../../utils/roomCustomizationTypes';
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

function TableMiniSvg({ spec }: { spec: TableBrushSpec }) {
  const isBooth = spec.seatingStyle === 'LOUNGE_BOOTH';
  const isBar = spec.seatingStyle === 'BARISTA_COUNTER';
  if (isBar) {
    return (
      <svg viewBox="0 0 48 32" className="h-7 w-11">
        <rect x="6" y="7" width="36" height="10" rx="3" fill="#B47B44" stroke="#FDE68A" strokeWidth="1.2" />
        <circle cx="15" cy="23" r="4" fill="#F59E0B" />
        <circle cx="33" cy="23" r="4" fill="#F59E0B" />
      </svg>
    );
  }
  if (isBooth) {
    return (
      <svg viewBox="0 0 48 32" className="h-7 w-11">
        <rect x="6" y="5" width="36" height="7" rx="3" fill="#C2410C" />
        <rect x="11" y="14" width="26" height="11" rx="3" fill="#F5E8D0" stroke="#D6A44A" strokeWidth="1.2" />
      </svg>
    );
  }
  const w = spec.capacity >= 6 ? 30 : spec.capacity === 4 ? 22 : 16;
  const x = (48 - w) / 2;
  return (
    <svg viewBox="0 0 48 32" className="h-7 w-11">
      <rect x={x} y="9" width={w} height="14" rx="3" fill="#F5E8D0" stroke="#D6A44A" strokeWidth="1.2" />
      <circle cx={x - 4} cy="16" r="2.8" fill="#F59E0B" />
      <circle cx={x + w + 4} cy="16" r="2.8" fill="#F59E0B" />
      {spec.capacity >= 4 && (
        <>
          <circle cx="24" cy="4.5" r="2.6" fill="#F59E0B" />
          <circle cx="24" cy="27.5" r="2.6" fill="#F59E0B" />
        </>
      )}
      {spec.capacity >= 6 && (
        <>
          <circle cx="15" cy="4.5" r="2.4" fill="#F59E0B" />
          <circle cx="33" cy="27.5" r="2.4" fill="#F59E0B" />
        </>
      )}
    </svg>
  );
}

function PropMiniSvg({ kind, accent, secondary }: { kind: PlaceablePropKind; accent: string; secondary: string }) {
  if (kind === 'PLANTER') {
    return (
      <svg viewBox="0 0 40 32" className="h-7 w-9">
        <path d="M13 18 L27 18 L24 28 L16 28 Z" fill={accent} />
        <circle cx="20" cy="12" r="7" fill={secondary} />
        <circle cx="14" cy="14" r="4.5" fill={secondary} opacity="0.88" />
        <circle cx="26" cy="14" r="4.5" fill={secondary} opacity="0.88" />
      </svg>
    );
  }
  if (kind === 'AQUARIUM_TANK') {
    return (
      <svg viewBox="0 0 40 32" className="h-7 w-9">
        <rect x="6" y="7" width="28" height="16" rx="2" fill={accent} fillOpacity="0.65" stroke="#BAE6FD" strokeWidth="1.4" />
        <rect x="6" y="23" width="28" height="5" rx="1" fill={secondary} />
        <circle cx="16" cy="15" r="2" fill="#FDE047" />
        <circle cx="25" cy="13" r="1.6" fill="#FB923C" />
      </svg>
    );
  }
  if (kind === 'RUG') {
    return (
      <svg viewBox="0 0 40 32" className="h-7 w-9">
        <rect x="5" y="8" width="30" height="16" rx="3" fill={accent} stroke={secondary} strokeWidth="2" />
        <rect x="11" y="12" width="18" height="8" rx="1.5" fill={secondary} fillOpacity="0.7" />
      </svg>
    );
  }
  if (kind === 'PARTITION') {
    return (
      <svg viewBox="0 0 40 32" className="h-7 w-9">
        <rect x="6" y="6" width="8" height="20" rx="1.5" fill={accent} stroke={secondary} strokeWidth="1" />
        <rect x="16" y="6" width="8" height="20" rx="1.5" fill={accent} stroke={secondary} strokeWidth="1" />
        <rect x="26" y="6" width="8" height="20" rx="1.5" fill={accent} stroke={secondary} strokeWidth="1" />
      </svg>
    );
  }
  if (kind === 'LAMP_POST') {
    return (
      <svg viewBox="0 0 40 32" className="h-7 w-9">
        <rect x="18.5" y="11" width="3" height="17" fill={secondary} />
        <circle cx="20" cy="9" r="5.5" fill={accent} />
        <rect x="14" y="26" width="12" height="3" rx="1.5" fill={secondary} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 32" className="h-7 w-9">
      <rect x="6" y="9" width="28" height="10" rx="3" fill={accent} />
      <rect x="8" y="16" width="24" height="9" rx="2.5" fill={secondary} />
    </svg>
  );
}

function BuildMiniSvg({ kind }: { kind: BuildBrushKind }) {
  if (kind === 'WALL_PULL') {
    return (
      <svg viewBox="0 0 44 28" className="h-6 w-10">
        <rect x="10" y="6" width="24" height="16" rx="2" fill="none" stroke="#FDE68A" strokeWidth="1.8" strokeDasharray="3 2" />
        <path d="M4 14 L9 10 L9 18 Z M40 14 L35 10 L35 18 Z" fill="#FBBF24" />
      </svg>
    );
  }
  if (kind === 'RAISED_DECK') {
    return (
      <svg viewBox="0 0 44 28" className="h-6 w-10">
        <polygon points="8,16 22,8 36,16 22,22" fill="#C084FC" fillOpacity="0.65" stroke="#E9D5FF" strokeWidth="1.3" />
        <polygon points="8,16 22,22 22,26 8,20" fill="#7E22CE" />
        <polygon points="36,16 22,22 22,26 36,20" fill="#581C87" />
      </svg>
    );
  }
  if (kind === 'SUNKEN_BAY') {
    return (
      <svg viewBox="0 0 44 28" className="h-6 w-10">
        <polygon points="6,11 22,5 38,11 22,19" fill="#0EA5E9" fillOpacity="0.3" stroke="#7DD3FC" strokeWidth="1.3" />
        <polygon points="12,13 22,9 32,13 22,17" fill="#0369A1" stroke="#38BDF8" strokeWidth="1" />
      </svg>
    );
  }
  if (kind === 'MEZZ_WING') {
    return (
      <svg viewBox="0 0 44 28" className="h-6 w-10">
        <rect x="6" y="13" width="18" height="11" rx="2" fill="#34D399" fillOpacity="0.35" stroke="#6EE7B7" strokeWidth="1.2" />
        <rect x="20" y="5" width="18" height="11" rx="2" fill="#10B981" fillOpacity="0.7" stroke="#A7F3D0" strokeWidth="1.3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 44 28" className="h-6 w-10">
      <rect x="7" y="11" width="14" height="12" rx="2" fill="#34D399" fillOpacity="0.4" stroke="#6EE7B7" strokeWidth="1.2" />
      <rect x="23" y="11" width="14" height="12" rx="2" fill="#34D399" fillOpacity="0.4" stroke="#6EE7B7" strokeWidth="1.2" />
      <path d="M18 22 L18 14 A4 4 0 0 1 26 14 L26 22" fill="none" stroke="#FDE68A" strokeWidth="1.8" />
    </svg>
  );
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
                  { id: 'WALL_PULL', label: 'Pull Walls' },
                  { id: 'RAISED_DECK', label: 'Raised Deck' },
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
                    className={`flex shrink-0 flex-col items-center gap-1 rounded-xl px-2.5 py-1.5 text-[10px] font-bold transition-all ${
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
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {paintSwatches.map((sw) => {
                  const active = paintBrush.swatchId === sw.id;
                  return (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => {
                        onSelectPaintBrush({
                          category: sw.category,
                          label: sw.worldLabel,
                          hex: sw.primaryHex,
                          secondaryHex: sw.secondaryHex,
                          swatchId: sw.id,
                        });
                        onApplyMaterialImmediate(sw.category, sw.id, sw.worldLabel, sw.primaryHex);
                      }}
                      className={`flex shrink-0 flex-col items-center gap-1 rounded-xl px-2 py-1 text-[9.5px] font-bold transition-all ${
                        active
                          ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/65'
                          : 'bg-white/5 text-[#FFF8E7]/75 hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="flex h-6 w-9 overflow-hidden rounded-md border border-white/25"
                        style={{ backgroundColor: sw.primaryHex }}
                      >
                        <span className="h-full w-1/3" style={{ backgroundColor: sw.secondaryHex }} />
                        <span className="ml-auto h-full w-1/4" style={{ backgroundColor: sw.trimHex }} />
                      </span>
                      <span>{sw.worldLabel}</span>
                    </button>
                  );
                })}
              </div>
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
