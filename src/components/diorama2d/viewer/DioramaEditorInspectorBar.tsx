import React from 'react';
import {
  ArrowLeftRight,
  Copy,
  RotateCcw,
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
  slots: TableSlot[];
  selection: RoomEditorTarget | null;
  validation: TableLayoutValidationSummary;
  onFlipKitchenPassSide: (passSide: KitchenPassSide) => void;
  onSetWaitingSpacing: (spacingY: number) => void;
  onResetTargetPosition: (target: RoomEditorTarget) => void;
  onUpdateCapacity: (slotIndex: number, capacity: TableCapacity) => void;
  onToggleDecorated: (slotIndex: number) => void;
  onSetSeatColor: (slotIndex: number, color: BistroColor | null) => void;
  onDuplicateTable: (slotIndex: number) => void;
  onDeleteTable: (slotIndex: number) => void;
}

export const DioramaEditorInspectorBar: React.FC<DioramaEditorInspectorBarProps> = ({
  customRoomLayout,
  slots,
  selection,
  validation,
  onFlipKitchenPassSide,
  onSetWaitingSpacing,
  onResetTargetPosition,
  onUpdateCapacity,
  onToggleDecorated,
  onSetSeatColor,
  onDuplicateTable,
  onDeleteTable,
}) => {
  const selectedSlot =
    selection?.kind === 'TABLE'
      ? slots.find((s) => s.slotIndex === selection.slotIndex) ?? null
      : null;
  const selectedStatus =
    selectedSlot !== null ? validation.bySlotIndex[selectedSlot.slotIndex] ?? null : null;
  const activeSeatColor = selectedSlot?.seatColors?.[0] ?? null;

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 max-w-[95vw] pointer-events-none">
      {selectedSlot ? (
        <div className="pointer-events-auto px-3.5 py-2 rounded-xl bg-[#120D14]/92 backdrop-blur-md border border-[#5E4A6B] shadow-2xl flex items-center gap-2.5 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
          <div className="flex items-center gap-2 font-mono text-xs font-bold whitespace-nowrap shrink-0">
            <span className="text-[#F7BA55]">T{selectedSlot.tableNumber}</span>
            <span className="text-[#A89BB0]">
              ({Math.round(selectedSlot.x)}, {Math.round(selectedSlot.y)})
            </span>
            {selectedStatus && (
              <>
                <span className="text-[#6E567A]">·</span>
                <span
                  className={
                    selectedStatus.isValid ? 'text-[#34D399]' : 'text-[#FB7185]'
                  }
                >
                  {selectedStatus.isValid
                    ? 'Walkable'
                    : selectedStatus.reason ?? 'Blocked'}
                </span>
              </>
            )}
          </div>

          <div className="w-px h-5 bg-[#473A4F] shrink-0" />

          {/* Capacity Selector */}
          <div className="flex items-center gap-1 shrink-0">
            {([2, 4, 6] as TableCapacity[]).map((cap) => {
              const active = selectedSlot.capacity === cap;
              return (
                <button
                  key={`cap-${cap}`}
                  type="button"
                  onClick={() => onUpdateCapacity(selectedSlot.slotIndex, cap)}
                  className={`min-h-[32px] px-2.5 rounded-lg font-mono font-bold text-xs cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#F7BA55] text-[#1E1118]'
                      : 'bg-[#261B2E] text-[#D7C4AB] hover:bg-[#382745]'
                  }`}
                >
                  {cap}p
                </button>
              );
            })}
          </div>

          <div className="w-px h-5 bg-[#473A4F] shrink-0" />

          {/* Decor Toggle */}
          <button
            type="button"
            onClick={() => onToggleDecorated(selectedSlot.slotIndex)}
            className={`min-h-[32px] px-2.5 rounded-lg font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              selectedSlot.isDecorated
                ? 'bg-[#EC4899] text-white'
                : 'bg-[#261B2E] text-[#D7C4AB] hover:bg-[#382745]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Decor</span>
          </button>

          <div className="w-px h-5 bg-[#473A4F] shrink-0" />

          {/* Seat Color Swatches */}
          <div className="flex items-center gap-1 shrink-0" aria-label="Seat colors">
            {SEAT_COLOR_OPTIONS.map((opt) => {
              const isSelectedColor = activeSeatColor === opt.id;
              return (
                <button
                  key={opt.label}
                  type="button"
                  title={`Seat color: ${opt.label}`}
                  onClick={() => onSetSeatColor(selectedSlot.slotIndex, opt.id)}
                  className={`w-6 h-6 rounded-md flex items-center justify-center cursor-pointer transition-transform ${
                    isSelectedColor
                      ? 'ring-2 ring-[#FDE68A] scale-110'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{
                    backgroundColor: opt.hex,
                  }}
                >
                  {opt.id === null && (
                    <span className="block w-3.5 h-0.5 bg-[#E8D8C0] rotate-45" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="w-px h-5 bg-[#473A4F] shrink-0" />

          {/* Duplicate & Delete */}
          <button
            type="button"
            onClick={() => onDuplicateTable(selectedSlot.slotIndex)}
            title="Duplicate selected table (D)"
            className="min-h-[32px] px-2.5 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#BAE6FD] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy</span>
          </button>

          <button
            type="button"
            disabled={slots.length <= 1}
            onClick={() => onDeleteTable(selectedSlot.slotIndex)}
            title="Delete selected table (Del)"
            className="min-h-[32px] px-2.5 rounded-lg bg-[#4C1D2A] hover:bg-[#6B2539] disabled:opacity-40 disabled:cursor-not-allowed text-[#FDA4AF] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>
      ) : selection?.kind === 'KITCHEN' ? (
        <div className="pointer-events-auto px-3.5 py-2 rounded-xl bg-[#120D14]/92 backdrop-blur-md border border-[#F472B6]/60 shadow-2xl flex items-center gap-2.5 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
          <div className="flex items-center gap-2 font-mono text-xs font-bold whitespace-nowrap shrink-0">
            <span className="text-[#F472B6]">Chef &amp; Pass Counter</span>
            <span className="text-[#A89BB0]">
              ({Math.round(customRoomLayout.kitchenZone.x)}, {Math.round(customRoomLayout.kitchenZone.y)})
            </span>
          </div>

          <div className="w-px h-5 bg-[#473A4F] shrink-0" />

          <div className="flex items-center gap-1 shrink-0">
            <ArrowLeftRight className="w-3.5 h-3.5 text-[#A89BB0] mr-0.5" />
            {(['left', 'right'] as KitchenPassSide[]).map((side) => {
              const active = customRoomLayout.kitchenZone.passSide === side;
              return (
                <button
                  key={side}
                  type="button"
                  onClick={() => onFlipKitchenPassSide(side)}
                  className={`min-h-[32px] px-2.5 rounded-lg font-display font-bold text-xs cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#F472B6] text-[#1A0D16]'
                      : 'bg-[#261B2E] text-[#D7C4AB] hover:bg-[#382745]'
                  }`}
                >
                  Pass: {side === 'left' ? 'Left' : 'Right'}
                </button>
              );
            })}
          </div>

          <div className="w-px h-5 bg-[#473A4F] shrink-0" />

          <button
            type="button"
            onClick={() => onResetTargetPosition(selection)}
            className="min-h-[32px] px-2.5 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#D7C4AB] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Pos</span>
          </button>
        </div>
      ) : selection?.kind === 'WAITING_LINE' ? (
        <div className="pointer-events-auto px-3.5 py-2 rounded-xl bg-[#120D14]/92 backdrop-blur-md border border-[#FACC15]/60 shadow-2xl flex items-center gap-2.5 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
          <div className="flex items-center gap-2 font-mono text-xs font-bold whitespace-nowrap shrink-0">
            <span className="text-[#FACC15]">Customer Waiting Line</span>
            <span className="text-[#A89BB0]">
              ({Math.round(customRoomLayout.waitingZone.x)}, {Math.round(customRoomLayout.waitingZone.topY)})
            </span>
          </div>

          <div className="w-px h-5 bg-[#473A4F] shrink-0" />

          <div className="flex items-center gap-1 shrink-0">
            <span className="text-[11px] font-mono font-bold text-[#A89BB0] mr-1">
              Spacing
            </span>
            {WAITING_SPACING_OPTIONS.map((opt) => {
              const active = Math.abs(customRoomLayout.waitingZone.spacingY - opt.value) <= 6;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onSetWaitingSpacing(opt.value)}
                  className={`min-h-[32px] px-2.5 rounded-lg font-display font-bold text-xs cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#FACC15] text-[#1E1118]'
                      : 'bg-[#261B2E] text-[#D7C4AB] hover:bg-[#382745]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="w-px h-5 bg-[#473A4F] shrink-0" />

          <button
            type="button"
            onClick={() => onResetTargetPosition(selection)}
            className="min-h-[32px] px-2.5 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#D7C4AB] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Pos</span>
          </button>
        </div>
      ) : selection?.kind === 'STATION' ? (
        <div className="pointer-events-auto px-3.5 py-2 rounded-xl bg-[#120D14]/92 backdrop-blur-md border border-[#38BDF8]/60 shadow-2xl flex items-center gap-2.5 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
          <div className="flex items-center gap-2 font-mono text-xs font-bold whitespace-nowrap shrink-0">
            <span className="text-[#38BDF8]">
              {STATION_META[selection.stationId].label}
            </span>
            <span className="text-[#A89BB0]">
              ({Math.round(customRoomLayout.stations[selection.stationId].x)},{' '}
              {Math.round(customRoomLayout.stations[selection.stationId].y)})
            </span>
            <span className="text-[#6E567A]">·</span>
            <span className="text-[#D7C4AB]">
              {STATION_META[selection.stationId].blocksWalk
                ? 'Solid Obstacle'
                : 'Walk-through'}
            </span>
          </div>

          <div className="w-px h-5 bg-[#473A4F] shrink-0" />

          <button
            type="button"
            onClick={() => onResetTargetPosition(selection)}
            className="min-h-[32px] px-2.5 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#D7C4AB] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Pos</span>
          </button>
        </div>
      ) : (
        <div className="px-3.5 py-1.5 rounded-lg bg-[#120D14]/86 backdrop-blur-md border border-[#473A4F] text-[#D7C4AB] font-display font-bold text-xs whitespace-nowrap shadow-lg">
          Drag any Table, Station, Waiting Line, or Chef Area anywhere in the room · Arrow keys nudge · Resize W×H or try Layouts above
        </div>
      )}
    </div>
  );
};
