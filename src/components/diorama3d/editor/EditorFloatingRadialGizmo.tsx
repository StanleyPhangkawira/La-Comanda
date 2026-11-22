import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Layers,
  Palette,
  Redo2,
  RotateCw,
  Sparkles,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { RoomEditorTarget } from '../../../utils/customRoomLayout';
import type {
  RoomCustomizationExtra,
  RoomCustomProp,
} from '../../../utils/roomCustomizationTypes';
import {
  CROSS_WORLD_MATERIAL_SWATCHES,
  CrossWorldMaterialCategory,
} from '../../../utils/editor/crossWorldMaterials';
import {
  CROSS_WORLD_PROP_REGISTRY,
  CrossWorldPropEntry,
} from '../../../utils/editor/crossWorldPropRegistry';
import type { ZonePortalKind } from '../../../engine/topology/floorZoneGraphTypes';

export interface EditorFloatingRadialGizmoProps {
  selection: RoomEditorTarget | null;
  customizationExtra: RoomCustomizationExtra;
  selectedFloorZoneId?: string | null;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSelectCrossWorldMaterial: (
    category: CrossWorldMaterialCategory,
    swatchId: string
  ) => void;
  onPlaceCrossWorldProp: (entry: CrossWorldPropEntry) => void;
  onPaintConnectedZone: (portalKind: ZonePortalKind) => void;
  onRotateSelectedProp?: (propId: string, deltaRad: number) => void;
  onScaleSelectedProp?: (propId: string, deltaScale: number) => void;
  onNudgeSelectedElevation?: (deltaY: number) => void;
  onDeleteSelected?: () => void;
}

type RadialToolTray = 'NONE' | 'SWATCHES' | 'PROPS' | 'FLOORS';

/**
 * Tiny Glade-inspired floating visual-first radial tool strip and quick swatch/prop popover:
 * communicates via color dots, world badges, and silhouettes with zero wordy chrome.
 */
export const EditorFloatingRadialGizmo: React.FC<EditorFloatingRadialGizmoProps> = ({
  selection,
  customizationExtra,
  selectedFloorZoneId,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSelectCrossWorldMaterial,
  onPlaceCrossWorldProp,
  onPaintConnectedZone,
  onRotateSelectedProp,
  onScaleSelectedProp,
  onNudgeSelectedElevation,
  onDeleteSelected,
}) => {
  const [tray, setTray] = useState<RadialToolTray>('NONE');
  const [matCat, setMatCat] = useState<CrossWorldMaterialCategory>('FLOOR');

  const selectedProp: RoomCustomProp | undefined =
    selection?.kind === 'PROP'
      ? customizationExtra.customProps.find((p) => p.id === selection.propId)
      : undefined;

  const canNudgeHeight =
    selection?.kind === 'ELEVATION' ||
    Boolean(selectedFloorZoneId) ||
    Boolean(selectedProp);

  const visibleSwatches = CROSS_WORLD_MATERIAL_SWATCHES.filter(
    (s) => s.category === matCat
  );

  return (
    <div className="fixed left-3 bottom-20 z-[36] flex flex-col gap-1.5 pointer-events-auto">
      {/* Popover Tray (Swatches / Cross-World Props / Multi-Floor Tools) */}
      {tray === 'SWATCHES' && (
        <div className="p-2 rounded-2xl bg-[#1F1524]/95 border border-[#4E3C5C] shadow-2xl max-w-[290px]">
          <div className="flex items-center gap-1 mb-2">
            {(['FLOOR', 'WALL', 'TRIM', 'ACCENT'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setMatCat(cat)}
                title={cat}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold tracking-wide cursor-pointer ${
                  matCat === cat
                    ? 'bg-[#F59E0B] text-[#1E1118]'
                    : 'bg-[#2C1F33] text-[#D7C4AB]'
                }`}
              >
                {cat.slice(0, 1) + cat.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {visibleSwatches.map((sw) => {
              const isActive =
                (matCat === 'FLOOR' && customizationExtra.activeMaterials?.floor === sw.id) ||
                (matCat === 'WALL' && customizationExtra.activeMaterials?.wall === sw.id) ||
                (matCat === 'TRIM' && customizationExtra.activeMaterials?.trim === sw.id);
              return (
                <button
                  key={sw.id}
                  onClick={() => onSelectCrossWorldMaterial(matCat, sw.id)}
                  title={`${sw.worldLabel} ${sw.category}`}
                  className={`w-9 h-9 rounded-full border-2 flex items-center justify-center cursor-pointer transition-transform hover:scale-110 ${
                    isActive ? 'border-[#34D399] ring-2 ring-[#34D399]/40' : 'border-[#473A4F]'
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${sw.primaryHex} 55%, ${sw.secondaryHex} 55%)`,
                  }}
                >
                  <span className="text-[8px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                    {sw.worldLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tray === 'PROPS' && (
        <div className="p-2 rounded-2xl bg-[#1F1524]/95 border border-[#4E3C5C] shadow-2xl max-w-[300px]">
          <div className="grid grid-cols-4 gap-1.5">
            {CROSS_WORLD_PROP_REGISTRY.map((entry) => (
              <button
                key={entry.id}
                onClick={() => onPlaceCrossWorldProp(entry)}
                title={`${entry.originLabel} ${entry.baseKind}`}
                className="px-1.5 py-2 rounded-xl bg-[#2A1D31] hover:bg-[#3A2844] border border-[#4E3C5C] flex flex-col items-center gap-1 cursor-pointer transition-transform hover:scale-105"
              >
                <span
                  className="w-6 h-6 rounded-full border border-white/30 flex items-center justify-center text-[9px] font-black text-white"
                  style={{
                    background: `linear-gradient(135deg, ${entry.accentHex} 50%, ${entry.secondaryHex} 50%)`,
                  }}
                >
                  {entry.originLabel}
                </span>
                <span className="text-[9px] font-bold text-[#E7D8C3] leading-none">
                  {entry.category.slice(0, 5)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {tray === 'FLOORS' && (
        <div className="p-2 rounded-2xl bg-[#1F1524]/95 border border-[#4E3C5C] shadow-2xl flex items-center gap-1.5">
          {(['stair', 'ramp', 'archway'] as const).map((kind) => (
            <button
              key={kind}
              onClick={() => onPaintConnectedZone(kind)}
              title={`+${kind}`}
              className="px-2.5 py-1.5 rounded-xl bg-[#2B1F33] hover:bg-[#3C2B47] border border-[#6EE7B7]/40 text-[#6EE7B7] font-bold text-[11px] flex items-center gap-1 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>+{kind === 'stair' ? 'Stair' : kind === 'ramp' ? 'Ramp' : 'Arch'}</span>
            </button>
          ))}
        </div>
      )}

      {/* Primary Visual Radial Pill */}
      <div className="px-2 py-1.5 rounded-full bg-[#1F1524]/92 border border-[#5B476B] shadow-2xl flex items-center gap-1">
        <button
          onClick={() => setTray((t) => (t === 'SWATCHES' ? 'NONE' : 'SWATCHES'))}
          title="Materials"
          className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
            tray === 'SWATCHES' ? 'bg-[#F59E0B] text-[#1E1118]' : 'bg-[#2C1F33] text-[#FDE68A]'
          }`}
        >
          <Palette className="w-4 h-4" />
        </button>

        <button
          onClick={() => setTray((t) => (t === 'PROPS' ? 'NONE' : 'PROPS'))}
          title="Cross-World Props"
          className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
            tray === 'PROPS' ? 'bg-[#F59E0B] text-[#1E1118]' : 'bg-[#2C1F33] text-[#A5F3FC]'
          }`}
        >
          <Sparkles className="w-4 h-4" />
        </button>

        <button
          onClick={() => setTray((t) => (t === 'FLOORS' ? 'NONE' : 'FLOORS'))}
          title="Zones & Stairs"
          className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
            tray === 'FLOORS' ? 'bg-[#34D399] text-[#1E1118]' : 'bg-[#2C1F33] text-[#6EE7B7]'
          }`}
        >
          <Layers className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-[#473A4F] mx-0.5" />

        {selectedProp && onRotateSelectedProp && onScaleSelectedProp && (
          <>
            <button
              onClick={() => onRotateSelectedProp(selectedProp.id, Math.PI / 6)}
              title="Rotate"
              className="w-8 h-8 rounded-full bg-[#2C1F33] hover:bg-[#3C2B47] text-[#FDE68A] flex items-center justify-center cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onScaleSelectedProp(selectedProp.id, 0.12)}
              title="Scale Up"
              className="w-8 h-8 rounded-full bg-[#2C1F33] hover:bg-[#3C2B47] text-[#E7D8C3] flex items-center justify-center cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onScaleSelectedProp(selectedProp.id, -0.12)}
              title="Scale Down"
              className="w-8 h-8 rounded-full bg-[#2C1F33] hover:bg-[#3C2B47] text-[#E7D8C3] flex items-center justify-center cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
          </>
        )}

        {canNudgeHeight && onNudgeSelectedElevation && (
          <>
            <button
              onClick={() => onNudgeSelectedElevation(8)}
              title="Raise"
              className="w-8 h-8 rounded-full bg-[#2C1F33] hover:bg-[#3C2B47] text-[#6EE7B7] flex items-center justify-center cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onNudgeSelectedElevation(-8)}
              title="Lower"
              className="w-8 h-8 rounded-full bg-[#2C1F33] hover:bg-[#3C2B47] text-[#FDA4AF] flex items-center justify-center cursor-pointer"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
          </>
        )}

        <button
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo"
          className="w-8 h-8 rounded-full bg-[#2C1F33] hover:bg-[#3C2B47] disabled:opacity-35 text-[#FDE68A] flex items-center justify-center cursor-pointer"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo"
          className="w-8 h-8 rounded-full bg-[#2C1F33] hover:bg-[#3C2B47] disabled:opacity-35 text-[#FDE68A] flex items-center justify-center cursor-pointer"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        {selection && onDeleteSelected && (
          <button
            onClick={onDeleteSelected}
            title="Remove"
            className="w-8 h-8 rounded-full bg-[#7F1D1D]/80 hover:bg-[#991B1B] text-[#FECACA] flex items-center justify-center cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
