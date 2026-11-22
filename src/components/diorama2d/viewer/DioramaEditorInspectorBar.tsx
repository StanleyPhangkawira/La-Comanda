import React from 'react';
import {
  ArrowLeftRight,
  Copy,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { BistroColor, TableCapacity, TableSlot } from '../../../types/game';
import { BISTRO_COLOR_THEMES } from '../../../engine/tableProgression';
import { TableLayoutValidationSummary } from '../../../utils/tableEditorLayout';
import {
  CustomRoomLayout,
  KitchenPassSide,
  RoomEditorTarget,
  STATION_META,
} from '../../../utils/customRoomLayout';
import {
  PLACEABLE_PROP_CATALOG,
  RoomCustomizationExtra,
  RoomCustomProp,
  RoomElevationZone,
  SEATING_STYLE_OPTIONS,
  TableSeatingStyle,
} from '../../../utils/roomCustomizationTypes';

const SEAT_COLOR_OPTIONS: Array<{ id: BistroColor | null; label: string; hex: string }> = [
  { id: null, label: 'None', hex: '#5E4B56' },
  { id: 'CORAL', label: 'Coral', hex: BISTRO_COLOR_THEMES.CORAL.clothHex },
  { id: 'TEAL', label: 'Teal', hex: BISTRO_COLOR_THEMES.TEAL.clothHex },
  { id: 'GOLD', label: 'Gold', hex: BISTRO_COLOR_THEMES.GOLD.clothHex },
  { id: 'PLUM', label: 'Plum', hex: BISTRO_COLOR_THEMES.PLUM.clothHex },
  { id: 'GREEN', label: 'Green', hex: BISTRO_COLOR_THEMES.GREEN.clothHex },
];

const WAITING_SPACING_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 80, label: 'Tight' },
  { value: 96, label: 'Normal' },
  { value: 112, label: 'Wide' },
];

interface DioramaEditorInspectorBarProps {
  customRoomLayout: CustomRoomLayout;
  customizationExtra?: RoomCustomizationExtra | null;
  slots: TableSlot[];
  selection: RoomEditorTarget | null;
  validation: TableLayoutValidationSummary;
  onFlipKitchenPassSide: (passSide: KitchenPassSide) => void;
  onSetWaitingSpacing: (spacingY: number) => void;
  onResetTargetPosition: (target: RoomEditorTarget) => void;
  onHideWallItem?: (itemId: string, wall: 'back' | 'left' | 'right') => void;
  onExpandCounterBar?: (delta: 1 | -1) => void;
  onUpdateCapacity: (slotIndex: number, capacity: TableCapacity) => void;
  onSetTableSeatingStyle?: (slotIndex: number, style: TableSeatingStyle) => void;
  onToggleDecorated: (slotIndex: number) => void;
  onSetSeatColor: (slotIndex: number, color: BistroColor | null) => void;
  onDuplicateTable: (slotIndex: number) => void;
  onDeleteTable: (slotIndex: number) => void;
  onUpdateCustomProp?: (propId: string, patch: Partial<RoomCustomProp>) => void;
  onDeleteCustomProp?: (propId: string) => void;
  onUpdateElevationZone?: (zoneId: string, patch: Partial<RoomElevationZone>) => void;
  onCycleElevationMaterial?: (zoneId: string) => void;
  onDeleteElevationZone?: (zoneId: string) => void;
}

export const DioramaEditorInspectorBar: React.FC<DioramaEditorInspectorBarProps> = ({
  customRoomLayout,
  customizationExtra,
  slots,
  selection,
  validation,
  onFlipKitchenPassSide,
  onSetWaitingSpacing,
  onResetTargetPosition,
  onHideWallItem,
  onExpandCounterBar,
  onUpdateCapacity,
  onSetTableSeatingStyle,
  onToggleDecorated,
  onSetSeatColor,
  onDuplicateTable,
  onDeleteTable,
  onUpdateCustomProp,
  onDeleteCustomProp,
  onUpdateElevationZone,
  onCycleElevationMaterial,
  onDeleteElevationZone,
}) => {
  const selectedSlot =
    selection?.kind === 'TABLE'
      ? slots.find((s) => s.slotIndex === selection.slotIndex) ?? null
      : null;
  const selectedStatus =
    selectedSlot !== null ? validation.bySlotIndex[selectedSlot.slotIndex] ?? null : null;
  const activeSeatColor = selectedSlot?.seatColors?.[0] ?? null;
  const activeSeatingStyle: TableSeatingStyle =
    selectedSlot !== null
      ? customizationExtra?.tableStylesBySlot[selectedSlot.slotIndex] ?? 'STANDARD'
      : 'STANDARD';

  const selectedProp =
    selection?.kind === 'PROP'
      ? customizationExtra?.customProps.find((p) => p.id === selection.propId) ?? null
      : null;

  const selectedZone =
    selection?.kind === 'ELEVATION'
      ? customizationExtra?.elevationZones.find((z) => z.id === selection.zoneId) ?? null
      : null;

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 max-w-[95vw] pointer-events-none">
      {selectedSlot ? (
        <div className="pointer-events-auto px-3.5 py-2 rounded-xl bg-[#120D14]/96 border border-[#5E4A6B] shadow-2xl flex items-center gap-2 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
          <div className="flex items-center gap-1.5 font-mono text-xs font-bold whitespace-nowrap shrink-0">
            <span className="text-[#F7BA55]">
              {selectedSlot.tableVariant === 'COUNTER_BAR'
                ? `Counter Bar (${slots.filter((s) => s.tableVariant === 'COUNTER_BAR').length} Stools)`
                : `T${selectedSlot.tableNumber}`}
            </span>
            {selectedSlot.tableVariant === 'COUNTER_BAR' && onExpandCounterBar && (
              <div className="flex items-center gap-1 bg-[#201628] rounded-lg p-0.5 ml-1">
                <button
                  type="button"
                  onClick={() => onExpandCounterBar(-1)}
                  title="Remove 1 Bar Stool (min 3)"
                  className="min-h-[26px] px-2 rounded bg-[#2E2038] hover:bg-[#412E4F] text-[#FDE68A] font-mono font-bold text-xs cursor-pointer whitespace-nowrap"
                >
                  - Stool
                </button>
                <button
                  type="button"
                  onClick={() => onExpandCounterBar(1)}
                  title="Add 1 Bar Stool (max 10)"
                  className="min-h-[26px] px-2 rounded bg-[#0284C7] hover:bg-[#0369A1] text-white font-mono font-bold text-xs cursor-pointer whitespace-nowrap"
                >
                  + Stool
                </button>
              </div>
            )}
            <span className="text-[#A89BB0]">
              ({Math.round(selectedSlot.x)}, {Math.round(selectedSlot.y)})
            </span>
            {selectedStatus && (
              <span className={selectedStatus.isValid ? 'text-[#34D399]' : 'text-[#FB7185]'}>
                · {selectedStatus.isValid ? 'OK' : selectedStatus.reason ?? 'Blocked'}
              </span>
            )}
          </div>

          <div className="w-px h-5 bg-[#473A4F] shrink-0" />

          {/* Capacity Selector */}
          <div className="flex items-center gap-1 shrink-0">
            {([2, 4, 6] as TableCapacity[]).map((cap) => (
              <button
                key={`cap-${cap}`}
                type="button"
                onClick={() => onUpdateCapacity(selectedSlot.slotIndex, cap)}
                className={`min-h-[30px] px-2 rounded-lg font-mono font-bold text-xs cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedSlot.capacity === cap
                    ? 'bg-[#F7BA55] text-[#1E1118]'
                    : 'bg-[#261B2E] text-[#D7C4AB] hover:bg-[#382745]'
                }`}
              >
                {cap}p
              </button>
            ))}
          </div>

          {/* Seating Style (Standard / Barista / Booth) */}
          {onSetTableSeatingStyle && (
            <>
              <div className="w-px h-5 bg-[#473A4F] shrink-0" />
              <div className="flex items-center gap-1 shrink-0">
                {SEATING_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSetTableSeatingStyle(selectedSlot.slotIndex, opt.id)}
                    className={`min-h-[30px] px-2 rounded-lg font-display font-bold text-xs cursor-pointer whitespace-nowrap shrink-0 ${
                      activeSeatingStyle === opt.id
                        ? 'bg-[#38BDF8] text-[#0F172A]'
                        : 'bg-[#261B2E] text-[#D7C4AB] hover:bg-[#382745]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="w-px h-5 bg-[#473A4F] shrink-0" />

          {/* Decor Toggle */}
          <button
            type="button"
            onClick={() => onToggleDecorated(selectedSlot.slotIndex)}
            className={`min-h-[30px] px-2 rounded-lg font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
              selectedSlot.isDecorated
                ? 'bg-[#EC4899] text-white'
                : 'bg-[#261B2E] text-[#D7C4AB] hover:bg-[#382745]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Decor</span>
          </button>

          {/* Seat Color Swatches */}
          <div className="flex items-center gap-1 shrink-0" aria-label="Seat colors">
            {SEAT_COLOR_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                title={`Seat color: ${opt.label}`}
                onClick={() => onSetSeatColor(selectedSlot.slotIndex, opt.id)}
                className={`w-5 h-5 rounded-md flex items-center justify-center cursor-pointer ${
                  activeSeatColor === opt.id
                    ? 'ring-2 ring-[#FDE68A] scale-110'
                    : 'opacity-80 hover:opacity-100'
                }`}
                style={{ backgroundColor: opt.hex }}
              >
                {opt.id === null && <span className="block w-3 h-0.5 bg-[#E8D8C0] rotate-45" />}
              </button>
            ))}
          </div>

          <div className="w-px h-5 bg-[#473A4F] shrink-0" />

          <button
            type="button"
            onClick={() => onDuplicateTable(selectedSlot.slotIndex)}
            className="min-h-[30px] px-2 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#BAE6FD] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy</span>
          </button>

          <button
            type="button"
            disabled={slots.length <= 1}
            onClick={() => onDeleteTable(selectedSlot.slotIndex)}
            className="min-h-[30px] px-2 rounded-lg bg-[#4C1D2A] hover:bg-[#6B2539] disabled:opacity-40 text-[#FDA4AF] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>
      ) : selectedProp && onUpdateCustomProp && onDeleteCustomProp ? (
        <div className="pointer-events-auto px-3.5 py-2 rounded-xl bg-[#120D14]/96 border border-[#22D3EE]/60 shadow-2xl flex items-center gap-2 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
          <span className="font-mono text-xs font-bold text-[#22D3EE] whitespace-nowrap">
            {PLACEABLE_PROP_CATALOG.find((c) => c.kind === selectedProp.kind)?.label ?? selectedProp.kind}
          </span>
          <div className="w-px h-5 bg-[#473A4F]" />
          <button
            type="button"
            onClick={() =>
              onUpdateCustomProp(selectedProp.id, {
                rotation: selectedProp.rotation + Math.PI * 0.25,
              })
            }
            className="min-h-[30px] px-2.5 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#E0F2FE] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Rotate 45°</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateCustomProp(selectedProp.id, {
                scale: Math.max(0.7, Number((selectedProp.scale - 0.15).toFixed(2))),
              })
            }
            className="min-h-[30px] px-2 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#FDE68A] cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-xs text-[#D7C4AB] tabular-nums">
            {Math.round(selectedProp.scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() =>
              onUpdateCustomProp(selectedProp.id, {
                scale: Math.min(1.45, Number((selectedProp.scale + 0.15).toFixed(2))),
              })
            }
            className="min-h-[30px] px-2 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#FDE68A] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteCustomProp(selectedProp.id)}
            className="min-h-[30px] px-2.5 rounded-lg bg-[#4C1D2A] hover:bg-[#6B2539] text-[#FDA4AF] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>
      ) : selectedZone && onUpdateElevationZone && onDeleteElevationZone ? (
        <div className="pointer-events-auto px-3.5 py-2 rounded-xl bg-[#120D14]/96 border border-[#C084FC]/60 shadow-2xl flex items-center gap-2 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
          <span className="font-mono text-xs font-bold text-[#E9D5FF] whitespace-nowrap">
            {selectedZone.elevation >= 0 ? `Deck +${selectedZone.elevation}` : `Sunken ${selectedZone.elevation}`}
          </span>
          <div className="w-px h-5 bg-[#473A4F]" />
          <button
            type="button"
            onClick={() =>
              onUpdateElevationZone(selectedZone.id, {
                elevation: Math.max(-24, selectedZone.elevation - 8),
              })
            }
            className="min-h-[30px] px-2 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#FDE68A] font-mono text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            Lower
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateElevationZone(selectedZone.id, {
                elevation: Math.min(56, selectedZone.elevation + 8),
              })
            }
            className="min-h-[30px] px-2 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#FDE68A] font-mono text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            Raise
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateElevationZone(selectedZone.id, { hasSteps: !selectedZone.hasSteps })
            }
            className={`min-h-[30px] px-2 rounded-lg font-display font-bold text-xs cursor-pointer whitespace-nowrap ${
              selectedZone.hasSteps ? 'bg-[#38BDF8] text-[#0F172A]' : 'bg-[#261B2E] text-[#D7C4AB]'
            }`}
          >
            Steps
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateElevationZone(selectedZone.id, { hasRailing: !selectedZone.hasRailing })
            }
            className={`min-h-[30px] px-2 rounded-lg font-display font-bold text-xs cursor-pointer whitespace-nowrap ${
              selectedZone.hasRailing ? 'bg-[#F7BA55] text-[#1E1118]' : 'bg-[#261B2E] text-[#D7C4AB]'
            }`}
          >
            Rail
          </button>
          {onCycleElevationMaterial && (
            <button
              type="button"
              onClick={() => onCycleElevationMaterial(selectedZone.id)}
              className="min-h-[30px] px-2 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#BAE6FD] font-display font-bold text-xs cursor-pointer whitespace-nowrap"
            >
              Finish
            </button>
          )}
          <button
            type="button"
            onClick={() => onDeleteElevationZone(selectedZone.id)}
            className="min-h-[30px] px-2.5 rounded-lg bg-[#4C1D2A] hover:bg-[#6B2539] text-[#FDA4AF] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>
      ) : selection?.kind === 'KITCHEN' ? (
        <div className="pointer-events-auto px-3.5 py-2 rounded-xl bg-[#120D14]/96 border border-[#F472B6]/60 shadow-2xl flex items-center gap-2.5 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
          <span className="font-mono text-xs font-bold text-[#F472B6] whitespace-nowrap">
            Chef Area
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <ArrowLeftRight className="w-3.5 h-3.5 text-[#A89BB0]" />
            {(['left', 'right'] as KitchenPassSide[]).map((side) => (
              <button
                key={side}
                type="button"
                onClick={() => onFlipKitchenPassSide(side)}
                className={`min-h-[30px] px-2.5 rounded-lg font-display font-bold text-xs cursor-pointer whitespace-nowrap ${
                  customRoomLayout.kitchenZone.passSide === side
                    ? 'bg-[#F472B6] text-[#1A0D16]'
                    : 'bg-[#261B2E] text-[#D7C4AB]'
                }`}
              >
                Pass: {side === 'left' ? 'Left' : 'Right'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onResetTargetPosition(selection)}
            className="min-h-[30px] px-2.5 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#D7C4AB] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      ) : selection?.kind === 'WAITING_LINE' ? (
        <div className="pointer-events-auto px-3.5 py-2 rounded-xl bg-[#120D14]/96 border border-[#FACC15]/60 shadow-2xl flex items-center gap-2.5 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
          <span className="font-mono text-xs font-bold text-[#FACC15] whitespace-nowrap">
            Waiting Line
          </span>
          {WAITING_SPACING_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onSetWaitingSpacing(opt.value)}
              className={`min-h-[30px] px-2.5 rounded-lg font-display font-bold text-xs cursor-pointer whitespace-nowrap ${
                Math.abs(customRoomLayout.waitingZone.spacingY - opt.value) <= 6
                  ? 'bg-[#FACC15] text-[#1E1118]'
                  : 'bg-[#261B2E] text-[#D7C4AB]'
              }`}
            >
              {opt.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onResetTargetPosition(selection)}
            className="min-h-[30px] px-2.5 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#D7C4AB] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      ) : selection?.kind === 'STATION' ? (
        <div className="pointer-events-auto px-3.5 py-2 rounded-xl bg-[#120D14]/96 border border-[#38BDF8]/60 shadow-2xl flex items-center gap-2.5 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
          <span className="font-mono text-xs font-bold text-[#38BDF8] whitespace-nowrap">
            {STATION_META[selection.stationId].label}
          </span>
          <button
            type="button"
            onClick={() => onResetTargetPosition(selection)}
            className="min-h-[30px] px-2.5 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#D7C4AB] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      ) : selection?.kind === 'DECOR_ZONE' ? (
        <div className="pointer-events-auto px-3.5 py-2 rounded-xl bg-[#120D14]/96 border border-[#F59E0B]/60 shadow-2xl flex items-center gap-2.5 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
          <span className="font-mono text-xs font-bold text-[#FDE68A] whitespace-nowrap">
            {selection.decorId === 'middleCarpet' ? 'Center Rug' : 'Kitchen Floor'}
          </span>
          <button
            type="button"
            onClick={() => onResetTargetPosition(selection)}
            className="min-h-[30px] px-2.5 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#D7C4AB] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      ) : selection?.kind === 'WALL_ITEM' ? (
        <div className="pointer-events-auto px-3.5 py-2 rounded-xl bg-[#120D14]/96 border border-[#C084FC]/60 shadow-2xl flex items-center gap-2.5 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
          <span className="font-mono text-xs font-bold text-[#E9D5FF] whitespace-nowrap">
            {selection.itemId
              .replace(/^window_3d_(\d+)$/, (_, n) => `Window ${Number(n) + 1}`)
              .replace(/^back_sconce_(\d+)$/, (_, n) => `Back Sconce ${Number(n) + 1}`)
              .replace(/^left_sconce_(\d+)$/, (_, n) => `Left Sconce ${Number(n) + 1}`)
              .replace(/^right_sconce_(\d+)$/, (_, n) => `Right Sconce ${Number(n) + 1}`)
              .replace(/^left_plaque_(\d+)$/, (_, n) => `Left Art ${Number(n) + 1}`)
              .replace(/^right_plaque_(\d+)$/, (_, n) => `Right Art ${Number(n) + 1}`)
              .replace(/^back_plate_(\d+)$/, (_, n) => `Wall Plate ${Number(n) + 1}`)}
          </span>
          <span className="px-1.5 py-0.5 rounded bg-[#2A1D35] text-[10px] font-mono font-bold text-[#C084FC] uppercase whitespace-nowrap">
            {selection.wall} wall
          </span>
          <button
            type="button"
            onClick={() => onResetTargetPosition(selection)}
            className="min-h-[30px] px-2.5 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#D7C4AB] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          {onHideWallItem && (
            <button
              type="button"
              onClick={() => onHideWallItem(selection.itemId, selection.wall)}
              className="min-h-[30px] px-2.5 rounded-lg bg-[#7F1D1D] hover:bg-[#991B1B] text-[#FECACA] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
          )}
        </div>
      ) : selection?.kind === 'ROOM_EDGE' ? (
        <div className="pointer-events-auto px-3.5 py-2 rounded-xl bg-[#120D14]/96 border border-[#22D3EE]/60 shadow-2xl flex items-center gap-2.5 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
          <span className="font-mono text-xs font-bold text-[#67E8F9] whitespace-nowrap">
            {selection.edge.toUpperCase()} WALL · {customRoomLayout.roomWidth}×{customRoomLayout.roomHeight}
          </span>
          <button
            type="button"
            onClick={() => onResetTargetPosition(selection)}
            className="min-h-[30px] px-2.5 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#D7C4AB] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Room Size</span>
          </button>
        </div>
      ) : (
        <div className="px-3.5 py-1.5 rounded-lg bg-[#120D14]/92 border border-[#473A4F] text-[#D7C4AB] font-display font-bold text-xs whitespace-nowrap shadow-lg">
          Drag Tables, Stations, Decks, or Props · Click to inspect style &amp; seating
        </div>
      )}
    </div>
  );
};
