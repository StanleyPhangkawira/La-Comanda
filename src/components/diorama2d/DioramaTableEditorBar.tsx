import React, { useState } from 'react';
import {
  Check,
  Code2,
  LayoutGrid,
  Magnet,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { BistroColor, TableCapacity, TableSlot } from '../../types/game';
import { FloorRoomSize } from '../floor/floorCoords';
import {
  TableEditorPresetId,
  TableLayoutValidationSummary,
} from '../../utils/tableEditorLayout';
import {
  CustomRoomLayout,
  KitchenPassSide,
  ROOM_HEIGHT_MAX,
  ROOM_HEIGHT_MIN,
  ROOM_SIZE_PRESETS,
  ROOM_WIDTH_MAX,
  ROOM_WIDTH_MIN,
  RoomEditorTarget,
  RoomTemplateId,
} from '../../utils/customRoomLayout';
import { DioramaEditorInspectorBar } from './viewer/DioramaEditorInspectorBar';
import { DioramaRoomJsonModal } from './viewer/DioramaRoomJsonModal';

interface DioramaTableEditorBarProps {
  roomSize: FloorRoomSize;
  customRoomLayout: CustomRoomLayout;
  slots: TableSlot[];
  selection: RoomEditorTarget | null;
  validation: TableLayoutValidationSummary;
  snapGrid: boolean;
  onToggleSnapGrid: () => void;
  onResizeRoom: (nextWidth: number, nextHeight: number) => void;
  onApplyRoomTemplate: (templateId: RoomTemplateId) => void;
  onFlipKitchenPassSide: (passSide: KitchenPassSide) => void;
  onSetWaitingSpacing: (spacingY: number) => void;
  onResetTargetPosition: (target: RoomEditorTarget) => void;
  onAddTable: (capacity: TableCapacity) => void;
  onAutoArrange: () => void;
  onApplyPreset: (preset: TableEditorPresetId) => void;
  onUpdateCapacity: (slotIndex: number, capacity: TableCapacity) => void;
  onToggleDecorated: (slotIndex: number) => void;
  onSetSeatColor: (slotIndex: number, color: BistroColor | null) => void;
  onDuplicateTable: (slotIndex: number) => void;
  onDeleteTable: (slotIndex: number) => void;
  onImportJson: (rawJson: string) => { ok: boolean; error?: string };
  onDone: () => void;
}

export const DioramaTableEditorBar: React.FC<DioramaTableEditorBarProps> = ({
  roomSize,
  customRoomLayout,
  slots,
  selection,
  validation,
  snapGrid,
  onToggleSnapGrid,
  onResizeRoom,
  onApplyRoomTemplate,
  onFlipKitchenPassSide,
  onSetWaitingSpacing,
  onResetTargetPosition,
  onAddTable,
  onAutoArrange,
  onApplyPreset,
  onUpdateCapacity,
  onToggleDecorated,
  onSetSeatColor,
  onDuplicateTable,
  onDeleteTable,
  onImportJson,
  onDone,
}) => {
  const [layoutsMenuOpen, setLayoutsMenuOpen] = useState(false);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);

  const canShrinkW = customRoomLayout.roomWidth > ROOM_WIDTH_MIN;
  const canGrowW = customRoomLayout.roomWidth < ROOM_WIDTH_MAX;
  const canShrinkH = customRoomLayout.roomHeight > ROOM_HEIGHT_MIN;
  const canGrowH = customRoomLayout.roomHeight < ROOM_HEIGHT_MAX;

  return (
    <>
      {/* TOP FLOATING WHOLE-ROOM EDITOR BAR */}
      <div className="fixed top-2.5 left-2.5 right-2.5 z-40 flex flex-col items-center gap-1.5 pointer-events-none">
        <div className="pointer-events-auto max-w-[1320px] w-full px-3 py-1.5 rounded-xl bg-[#120D14]/92 backdrop-blur-md border border-[#473A4F] shadow-2xl flex items-center justify-between gap-2 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
          {/* Live unboxed readout */}
          <div className="flex items-center gap-1.5 font-mono text-xs font-bold whitespace-nowrap shrink-0">
            <span className="text-[#F7BA55]">Room Editor</span>
            <span className="text-[#6E567A]">·</span>
            <span className="text-[#38BDF8]">
              {customRoomLayout.roomWidth}×{customRoomLayout.roomHeight}
            </span>
            <span className="text-[#6E567A]">·</span>
            <span className="text-[#FFFDF7]">{validation.totalTables}T</span>
            <span className="text-[#6E567A]">·</span>
            <span className="text-[#E8D8C0]">{validation.totalSeats}S</span>
            <span className="text-[#6E567A]">·</span>
            <span
              className={
                validation.allWalkable ? 'text-[#34D399]' : 'text-[#FB7185]'
              }
            >
              {validation.allWalkable
                ? 'Walkable'
                : `${validation.invalidCount} Blocked`}
            </span>
          </div>

          <div className="w-px h-5 bg-[#473A4F] shrink-0" />

          {/* Room Width & Height Steppers */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="flex items-center gap-0.5 rounded-lg bg-[#201628] border border-[#473A4F] px-1 py-0.5">
              <span className="text-[10px] font-mono font-bold text-[#A89BB0] px-1">W</span>
              <button
                type="button"
                disabled={!canShrinkW}
                onClick={() =>
                  onResizeRoom(
                    customRoomLayout.roomWidth - 80,
                    customRoomLayout.roomHeight
                  )
                }
                title="Decrease room width (-80px)"
                className="w-6 h-6 rounded bg-[#2E2038] hover:bg-[#412E4F] disabled:opacity-35 text-[#FDE68A] flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={!canGrowW}
                onClick={() =>
                  onResizeRoom(
                    customRoomLayout.roomWidth + 80,
                    customRoomLayout.roomHeight
                  )
                }
                title="Increase room width (+80px)"
                className="w-6 h-6 rounded bg-[#2E2038] hover:bg-[#412E4F] disabled:opacity-35 text-[#FDE68A] flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>

            <div className="flex items-center gap-0.5 rounded-lg bg-[#201628] border border-[#473A4F] px-1 py-0.5">
              <span className="text-[10px] font-mono font-bold text-[#A89BB0] px-1">H</span>
              <button
                type="button"
                disabled={!canShrinkH}
                onClick={() =>
                  onResizeRoom(
                    customRoomLayout.roomWidth,
                    customRoomLayout.roomHeight - 40
                  )
                }
                title="Decrease room height (-40px)"
                className="w-6 h-6 rounded bg-[#2E2038] hover:bg-[#412E4F] disabled:opacity-35 text-[#FDE68A] flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={!canGrowH}
                onClick={() =>
                  onResizeRoom(
                    customRoomLayout.roomWidth,
                    customRoomLayout.roomHeight + 40
                  )
                }
                title="Increase room height (+40px)"
                className="w-6 h-6 rounded bg-[#2E2038] hover:bg-[#412E4F] disabled:opacity-35 text-[#FDE68A] flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setLayoutsMenuOpen((v) => !v)}
              title="Room size presets and whole-room level templates"
              className={`min-h-[34px] px-2.5 py-1 rounded-lg font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                layoutsMenuOpen
                  ? 'bg-[#38BDF8] text-[#0F172A]'
                  : 'bg-[#2A1F33] hover:bg-[#3B2C47] text-[#BAE6FD] border border-[#523F61]'
              }`}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Layouts</span>
            </button>
          </div>

          <div className="w-px h-5 bg-[#473A4F] shrink-0" />

          {/* Add table + Arrange + Snap + JSON */}
          <div className="flex items-center gap-1.5 shrink-0">
            {([2, 4, 6] as TableCapacity[]).map((cap) => (
              <button
                key={`add-${cap}`}
                type="button"
                onClick={() => onAddTable(cap)}
                title={`Add a ${cap}-seat table in the nearest open spot`}
                className="min-h-[34px] px-2 py-1 rounded-lg bg-[#2E856E] hover:bg-[#369B80] text-white font-display font-bold text-xs flex items-center gap-0.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{cap}p</span>
              </button>
            ))}

            <button
              type="button"
              onClick={onAutoArrange}
              title="Auto-arrange tables across all open space in this room"
              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#2A1F33] hover:bg-[#3B2C47] text-[#FDE68A] border border-[#523F61] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Arrange</span>
            </button>

            <button
              type="button"
              onClick={onToggleSnapGrid}
              title="Snap dragged items to a 16px alignment grid"
              className={`min-h-[34px] px-2.5 py-1 rounded-lg font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                snapGrid
                  ? 'bg-[#38BDF8] text-[#0F172A]'
                  : 'bg-[#221728] text-[#A89BB0] border border-[#473A4F] hover:bg-[#32223A]'
              }`}
            >
              <Magnet className="w-3.5 h-3.5" />
              <span>{snapGrid ? 'Snap' : 'Free'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLayoutsMenuOpen(false);
                setJsonModalOpen(true);
              }}
              title="Export or import custom level JSON"
              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#221728] hover:bg-[#32223A] text-[#E8D8C0] border border-[#473A4F] font-mono font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <Code2 className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>JSON</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onDone}
            className="min-h-[34px] px-3.5 py-1 rounded-lg bg-[#F7BA55] hover:bg-[#FACC6B] text-[#1E1118] font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-sm transition-colors"
          >
            <Check className="w-4 h-4" />
            <span>Done</span>
          </button>
        </div>

        {/* EXPANDABLE LAYOUTS & SIZE PRESETS STRIP */}
        {layoutsMenuOpen && (
          <div className="pointer-events-auto max-w-[1160px] w-full px-3 py-2 rounded-xl bg-[#120D14]/94 backdrop-blur-md border border-[#523F61] shadow-2xl flex flex-wrap items-center justify-between gap-2 text-[#FFFDF7]">
            {/* Size Presets */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-mono font-bold text-[#A89BB0] mr-1">
                Room Size
              </span>
              {ROOM_SIZE_PRESETS.map((preset) => {
                const isCurrent =
                  customRoomLayout.roomWidth === preset.width &&
                  customRoomLayout.roomHeight === preset.height;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onResizeRoom(preset.width, preset.height)}
                    className={`min-h-[30px] px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] cursor-pointer whitespace-nowrap transition-colors ${
                      isCurrent
                        ? 'bg-[#38BDF8] text-[#0F172A]'
                        : 'bg-[#251A2E] text-[#D7C4AB] hover:bg-[#352642]'
                    }`}
                  >
                    {preset.label} ({preset.width}×{preset.height})
                  </button>
                );
              })}
            </div>

            <div className="hidden lg:block w-px h-5 bg-[#473A4F]" />

            {/* Whole-Room Level Templates + Density Presets */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-mono font-bold text-[#A89BB0] mr-1">
                Templates
              </span>
              <button
                type="button"
                onClick={() => {
                  onApplyRoomTemplate('ISLAND_CHEF');
                  setLayoutsMenuOpen(false);
                }}
                title="Central Chef Island with dining tables on both left and right sides"
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#3B1F36] hover:bg-[#522B4B] text-[#F9A8D4] border border-[#F472B6]/45 font-display font-bold text-xs cursor-pointer whitespace-nowrap transition-colors"
              >
                Island Chef
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyRoomTemplate('SPLIT_WING');
                  setLayoutsMenuOpen(false);
                }}
                title="Waiting line shifted inward with VIP tables on the left side of the queue"
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#362815] hover:bg-[#4A371D] text-[#FDE68A] border border-[#FACC15]/45 font-display font-bold text-xs cursor-pointer whitespace-nowrap transition-colors"
              >
                Split Wing
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyPreset('DENSE');
                  setLayoutsMenuOpen(false);
                }}
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#251A2E] hover:bg-[#352642] text-[#BAE6FD] font-display font-bold text-xs cursor-pointer whitespace-nowrap transition-colors"
              >
                {roomSize === 'EXPANDED' ? 'Dense 12' : 'Dense 9'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyPreset('MAX_PACK');
                  setLayoutsMenuOpen(false);
                }}
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#251A2E] hover:bg-[#352642] text-[#FDBA74] font-display font-bold text-xs cursor-pointer whitespace-nowrap transition-colors"
              >
                {roomSize === 'EXPANDED' ? 'Max 16' : 'Max 10'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyRoomTemplate('DEFAULT');
                  setLayoutsMenuOpen(false);
                }}
                title="Reset room dimensions, stations, zones, and tables to default"
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#221728] hover:bg-[#32223A] text-[#D7C4AB] border border-[#473A4F] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset All</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM CONTEXTUAL INSPECTOR */}
      <DioramaEditorInspectorBar
        customRoomLayout={customRoomLayout}
        slots={slots}
        selection={selection}
        validation={validation}
        onFlipKitchenPassSide={onFlipKitchenPassSide}
        onSetWaitingSpacing={onSetWaitingSpacing}
        onResetTargetPosition={onResetTargetPosition}
        onUpdateCapacity={onUpdateCapacity}
        onToggleDecorated={onToggleDecorated}
        onSetSeatColor={onSetSeatColor}
        onDuplicateTable={onDuplicateTable}
        onDeleteTable={onDeleteTable}
      />

      {/* CUSTOM LEVEL JSON EXPORT / IMPORT MODAL */}
      <DioramaRoomJsonModal
        open={jsonModalOpen}
        customRoomLayout={customRoomLayout}
        slots={slots}
        onImportJson={onImportJson}
        onClose={() => setJsonModalOpen(false)}
      />
    </>
  );
};
