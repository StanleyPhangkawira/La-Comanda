import React, { useState } from 'react';
import {
  Box,
  Check,
  Code2,
  Compass,
  FolderOpen,
  Layers,
  LayoutGrid,
  Lock,
  Magnet,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  Sun,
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
import {
  CustomRoomShape,
  LightingMoodPreset,
  NamedRoomPreset,
  PlaceablePropKind,
  RoomCustomizationExtra,
  RoomCustomProp,
  RoomElevationZone,
  RoomLightingConfig,
  TableSeatingStyle,
} from '../../utils/roomCustomizationTypes';
import { DioramaEditorInspectorBar } from './viewer/DioramaEditorInspectorBar';
import { DioramaRoomJsonModal } from './viewer/DioramaRoomJsonModal';
import {
  RoomEditorCustomizationDrawers,
  RoomEditorDrawerTab,
} from './viewer/RoomEditorCustomizationDrawers';

interface DioramaTableEditorBarProps {
  roomSize: FloorRoomSize;
  customRoomLayout: CustomRoomLayout;
  customizationExtra?: RoomCustomizationExtra | null;
  savedPresets?: NamedRoomPreset[];
  activePresetId?: string | null;
  slots: TableSlot[];
  selection: RoomEditorTarget | null;
  validation: TableLayoutValidationSummary;
  snapGrid: boolean;
  onToggleSnapGrid: () => void;
  allowOrbitInspect?: boolean;
  onToggleAllowOrbitInspect?: () => void;
  onReset3DCamera?: () => void;
  onResizeRoom: (nextWidth: number, nextHeight: number) => void;
  onApplyRoomTemplate: (templateId: RoomTemplateId) => void;
  onFlipKitchenPassSide: (passSide: KitchenPassSide) => void;
  onSetWaitingSpacing: (spacingY: number) => void;
  onResetTargetPosition: (target: RoomEditorTarget) => void;
  onHideWallItem?: (itemId: string, wall: 'back' | 'left' | 'right') => void;
  onExpandCounterBar?: (delta: 1 | -1) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onResetRoom?: () => void;
  onAddTable: (capacity: TableCapacity) => void;
  onAutoArrange: () => void;
  onApplyPreset: (preset: TableEditorPresetId) => void;
  onUpdateCapacity: (slotIndex: number, capacity: TableCapacity) => void;
  onSetTableSeatingStyle?: (slotIndex: number, style: TableSeatingStyle) => void;
  onToggleDecorated: (slotIndex: number) => void;
  onSetSeatColor: (slotIndex: number, color: BistroColor | null) => void;
  onDuplicateTable: (slotIndex: number) => void;
  onDeleteTable: (slotIndex: number) => void;
  onSetRoomShape?: (shape: CustomRoomShape | null) => void;
  onAddElevationZone?: (kind: 'RAISED' | 'SUNKEN') => void;
  onUpdateElevationZone?: (zoneId: string, patch: Partial<RoomElevationZone>) => void;
  onCycleElevationMaterial?: (zoneId: string) => void;
  onDeleteElevationZone?: (zoneId: string) => void;
  onAddCustomProp?: (kind: PlaceablePropKind) => void;
  onUpdateCustomProp?: (propId: string, patch: Partial<RoomCustomProp>) => void;
  onDeleteCustomProp?: (propId: string) => void;
  onClearPropsAndZones?: () => void;
  onSetLightingPreset?: (preset: LightingMoodPreset) => void;
  onUpdateLighting?: (patch: Partial<RoomLightingConfig>) => void;
  onSaveNamedPreset?: (name: string, overwriteId?: string | null) => void;
  onLoadNamedPreset?: (preset: NamedRoomPreset) => void;
  onDuplicateNamedPreset?: (id: string) => void;
  onDeleteNamedPreset?: (id: string) => void;
  onImportJson: (rawJson: string) => { ok: boolean; error?: string };
  onDone: () => void;
}

export const DioramaTableEditorBar: React.FC<DioramaTableEditorBarProps> = ({
  roomSize,
  customRoomLayout,
  customizationExtra,
  savedPresets = [],
  activePresetId = null,
  slots,
  selection,
  validation,
  snapGrid,
  onToggleSnapGrid,
  allowOrbitInspect = false,
  onToggleAllowOrbitInspect,
  onReset3DCamera,
  onResizeRoom,
  onApplyRoomTemplate,
  onFlipKitchenPassSide,
  onSetWaitingSpacing,
  onResetTargetPosition,
  onHideWallItem,
  onExpandCounterBar,
  onUndo,
  onRedo,
  onResetRoom,
  onAddTable,
  onAutoArrange,
  onApplyPreset,
  onUpdateCapacity,
  onSetTableSeatingStyle,
  onToggleDecorated,
  onSetSeatColor,
  onDuplicateTable,
  onDeleteTable,
  onSetRoomShape,
  onAddElevationZone,
  onUpdateElevationZone,
  onCycleElevationMaterial,
  onDeleteElevationZone,
  onAddCustomProp,
  onUpdateCustomProp,
  onDeleteCustomProp,
  onClearPropsAndZones,
  onSetLightingPreset,
  onUpdateLighting,
  onSaveNamedPreset,
  onLoadNamedPreset,
  onDuplicateNamedPreset,
  onDeleteNamedPreset,
  onImportJson,
  onDone,
}) => {
  const [activeTab, setActiveTab] = useState<RoomEditorDrawerTab>('NONE');
  const [jsonModalOpen, setJsonModalOpen] = useState(false);

  const toggleTab = (tab: RoomEditorDrawerTab) =>
    setActiveTab((prev) => (prev === tab ? 'NONE' : tab));

  const canShrinkW = customRoomLayout.roomWidth > ROOM_WIDTH_MIN;
  const canGrowW = customRoomLayout.roomWidth < ROOM_WIDTH_MAX;
  const canShrinkH = customRoomLayout.roomHeight > ROOM_HEIGHT_MIN;
  const canGrowH = customRoomLayout.roomHeight < ROOM_HEIGHT_MAX;

  return (
    <>
      {/* TOP FLOATING WHOLE-ROOM EDITOR BAR (solid dark glass, zero backdrop-blur over WebGL) */}
      <div className="fixed top-2.5 left-2.5 right-2.5 z-40 flex flex-col items-center gap-1.5 pointer-events-none">
        <div className="pointer-events-auto max-w-[1380px] w-full px-3 py-1.5 rounded-xl bg-[#120D14]/96 border border-[#473A4F] shadow-2xl flex items-center justify-between gap-2 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
          {/* Live compact readout */}
          <div className="flex items-center gap-1.5 font-mono text-xs font-bold whitespace-nowrap shrink-0">
            <span className="text-[#F7BA55]">Room Editor</span>
            <span className="text-[#6E567A]">·</span>
            <span className="text-[#38BDF8]">
              {customRoomLayout.roomWidth}×{customRoomLayout.roomHeight}
            </span>
            <span className="text-[#6E567A]">·</span>
            <span>{validation.totalTables}T</span>
            <span className={validation.allWalkable ? 'text-[#34D399]' : 'text-[#FB7185]'}>
              · {validation.allWalkable ? 'OK' : `${validation.invalidCount} Blocked`}
            </span>
          </div>

          <div className="w-px h-5 bg-[#473A4F] shrink-0" />

          {/* Camera Reset, Undo/Redo, Reset Room & W/H Steppers */}
          <div className="flex items-center gap-1 shrink-0">
            {onReset3DCamera && (
              <button
                type="button"
                onClick={onReset3DCamera}
                title="Reset 3D Camera View"
                className="min-h-[32px] px-2 rounded-lg bg-[#201628] border border-[#473A4F] hover:bg-[#2E2038] text-[#7DD3FC] font-display font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Compass className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Reset View</span>
              </button>
            )}
            {onUndo && (
              <button
                type="button"
                onClick={onUndo}
                title="Undo (Ctrl+Z)"
                className="min-h-[32px] px-2 rounded-lg bg-[#201628] border border-[#473A4F] hover:bg-[#2E2038] text-[#E8D8C0] font-display font-bold text-xs flex items-center justify-center cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            {onRedo && (
              <button
                type="button"
                onClick={onRedo}
                title="Redo (Ctrl+Y)"
                className="min-h-[32px] px-2 rounded-lg bg-[#201628] border border-[#473A4F] hover:bg-[#2E2038] text-[#E8D8C0] font-display font-bold text-xs flex items-center justify-center cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 scale-x-[-1]" />
              </button>
            )}
            {onResetRoom && (
              <button
                type="button"
                onClick={onResetRoom}
                title="Reset entire room to original shift layout"
                className="min-h-[32px] px-2 rounded-lg bg-[#4C1D24] border border-[#9F1239]/60 hover:bg-[#6B212E] text-[#FECDD3] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
            <div className="flex items-center gap-0.5 rounded-lg bg-[#201628] border border-[#473A4F] px-1 py-0.5">
              <span className="text-[10px] font-mono font-bold text-[#A89BB0] px-1">W</span>
              <button
                type="button"
                disabled={!canShrinkW}
                onClick={() => onResizeRoom(customRoomLayout.roomWidth - 80, customRoomLayout.roomHeight)}
                className="w-6 h-6 rounded bg-[#2E2038] hover:bg-[#412E4F] disabled:opacity-35 text-[#FDE68A] flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={!canGrowW}
                onClick={() => onResizeRoom(customRoomLayout.roomWidth + 80, customRoomLayout.roomHeight)}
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
                onClick={() => onResizeRoom(customRoomLayout.roomWidth, customRoomLayout.roomHeight - 40)}
                className="w-6 h-6 rounded bg-[#2E2038] hover:bg-[#412E4F] disabled:opacity-35 text-[#FDE68A] flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={!canGrowH}
                onClick={() => onResizeRoom(customRoomLayout.roomWidth, customRoomLayout.roomHeight + 40)}
                className="w-6 h-6 rounded bg-[#2E2038] hover:bg-[#412E4F] disabled:opacity-35 text-[#FDE68A] flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Upgrade Drawer Tabs */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => toggleTab('LAYOUTS')}
              className={`min-h-[32px] px-2 rounded-lg font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'LAYOUTS' ? 'bg-[#38BDF8] text-[#0F172A]' : 'bg-[#2A1F33] text-[#BAE6FD]'
              }`}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Layouts</span>
            </button>
            {customizationExtra && (
              <>
                <button
                  type="button"
                  onClick={() => toggleTab('SHAPE')}
                  className={`min-h-[32px] px-2 rounded-lg font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'SHAPE' ? 'bg-[#C084FC] text-[#1A0E24]' : 'bg-[#2A1F33] text-[#E9D5FF]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Shape</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleTab('PROPS')}
                  className={`min-h-[32px] px-2 rounded-lg font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'PROPS' ? 'bg-[#22D3EE] text-[#082F49]' : 'bg-[#2A1F33] text-[#A5F3FC]'
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>Props</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleTab('LIGHTING')}
                  className={`min-h-[32px] px-2 rounded-lg font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'LIGHTING' ? 'bg-[#F7BA55] text-[#1E1118]' : 'bg-[#2A1F33] text-[#FDE68A]'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleTab('PRESETS')}
                  className={`min-h-[32px] px-2 rounded-lg font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'PRESETS' ? 'bg-[#34D399] text-[#052E16]' : 'bg-[#2A1F33] text-[#A7F3D0]'
                  }`}
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>Presets</span>
                </button>
              </>
            )}
          </div>

          <div className="w-px h-5 bg-[#473A4F] shrink-0" />

          {/* Tables + Arrange + Snap + JSON */}
          <div className="flex items-center gap-1 shrink-0">
            {([2, 4, 6] as TableCapacity[]).map((cap) => (
              <button
                key={`add-${cap}`}
                type="button"
                onClick={() => onAddTable(cap)}
                className="min-h-[32px] px-2 rounded-lg bg-[#2E856E] hover:bg-[#369B80] text-white font-display font-bold text-xs flex items-center gap-0.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3 h-3" />
                <span>{cap}p</span>
              </button>
            ))}
            <button
              type="button"
              onClick={onAutoArrange}
              className="min-h-[32px] px-2 rounded-lg bg-[#2A1F33] hover:bg-[#3B2C47] text-[#FDE68A] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Auto</span>
            </button>
            <button
              type="button"
              onClick={onToggleSnapGrid}
              className={`min-h-[32px] px-2 rounded-lg font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                snapGrid ? 'bg-[#38BDF8] text-[#0F172A]' : 'bg-[#221728] text-[#A89BB0]'
              }`}
            >
              <Magnet className="w-3.5 h-3.5" />
              <span>{snapGrid ? 'Snap' : 'Free'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('NONE');
                setJsonModalOpen(true);
              }}
              className="min-h-[32px] px-2 rounded-lg bg-[#221728] hover:bg-[#32223A] text-[#E8D8C0] font-mono font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Code2 className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>JSON</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onDone}
            className="min-h-[32px] px-3 rounded-lg bg-[#F7BA55] hover:bg-[#FACC6B] text-[#1E1118] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Done</span>
          </button>
        </div>

        {/* LAYOUTS & SIZE PRESETS DRAWER */}
        {activeTab === 'LAYOUTS' && (
          <div className="pointer-events-auto max-w-[1160px] w-full px-3 py-2 rounded-xl bg-[#120D14]/96 border border-[#523F61] shadow-2xl flex flex-wrap items-center justify-between gap-2 text-[#FFFDF7]">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-mono font-bold text-[#A89BB0] mr-1">Size</span>
              {ROOM_SIZE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onResizeRoom(preset.width, preset.height)}
                  className={`min-h-[30px] px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] cursor-pointer whitespace-nowrap ${
                    customRoomLayout.roomWidth === preset.width &&
                    customRoomLayout.roomHeight === preset.height
                      ? 'bg-[#38BDF8] text-[#0F172A]'
                      : 'bg-[#251A2E] text-[#D7C4AB] hover:bg-[#352642]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  onApplyRoomTemplate('ISLAND_CHEF');
                  setActiveTab('NONE');
                }}
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#3B1F36] text-[#F9A8D4] font-display font-bold text-xs cursor-pointer whitespace-nowrap"
              >
                Island Chef
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyRoomTemplate('SPLIT_WING');
                  setActiveTab('NONE');
                }}
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#362815] text-[#FDE68A] font-display font-bold text-xs cursor-pointer whitespace-nowrap"
              >
                Split Wing
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyPreset('DENSE');
                  setActiveTab('NONE');
                }}
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#251A2E] text-[#BAE6FD] font-display font-bold text-xs cursor-pointer whitespace-nowrap"
              >
                {roomSize === 'EXPANDED' ? 'Dense 12' : 'Dense 9'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyPreset('MAX_PACK');
                  setActiveTab('NONE');
                }}
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#251A2E] text-[#FDBA74] font-display font-bold text-xs cursor-pointer whitespace-nowrap"
              >
                {roomSize === 'EXPANDED' ? 'Max 16' : 'Max 10'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyRoomTemplate('DEFAULT');
                  setActiveTab('NONE');
                }}
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#221728] text-[#D7C4AB] border border-[#473A4F] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        )}

        {/* SHAPE / PROPS / LIGHTING / PRESETS DRAWERS */}
        {customizationExtra &&
          onSetRoomShape &&
          onAddElevationZone &&
          onAddCustomProp &&
          onClearPropsAndZones &&
          onSetLightingPreset &&
          onUpdateLighting &&
          onSaveNamedPreset &&
          onLoadNamedPreset &&
          onDuplicateNamedPreset &&
          onDeleteNamedPreset && (
            <RoomEditorCustomizationDrawers
              activeTab={activeTab}
              extra={customizationExtra}
              presets={savedPresets}
              activePresetId={activePresetId}
              onSetRoomShape={onSetRoomShape}
              onAddElevationZone={onAddElevationZone}
              onAddCustomProp={onAddCustomProp}
              onClearPropsAndZones={onClearPropsAndZones}
              onSetLightingPreset={onSetLightingPreset}
              onUpdateLighting={onUpdateLighting}
              onSavePreset={onSaveNamedPreset}
              onLoadPreset={onLoadNamedPreset}
              onDuplicatePreset={onDuplicateNamedPreset}
              onDeletePreset={onDeleteNamedPreset}
            />
          )}
      </div>

      {/* BOTTOM CONTEXTUAL INSPECTOR */}
      <DioramaEditorInspectorBar
        customRoomLayout={customRoomLayout}
        customizationExtra={customizationExtra}
        slots={slots}
        selection={selection}
        validation={validation}
        onFlipKitchenPassSide={onFlipKitchenPassSide}
        onSetWaitingSpacing={onSetWaitingSpacing}
        onResetTargetPosition={onResetTargetPosition}
        onHideWallItem={onHideWallItem}
        onExpandCounterBar={onExpandCounterBar}
        onUpdateCapacity={onUpdateCapacity}
        onSetTableSeatingStyle={onSetTableSeatingStyle}
        onToggleDecorated={onToggleDecorated}
        onSetSeatColor={onSetSeatColor}
        onDuplicateTable={onDuplicateTable}
        onDeleteTable={onDeleteTable}
        onUpdateCustomProp={onUpdateCustomProp}
        onDeleteCustomProp={onDeleteCustomProp}
        onUpdateElevationZone={onUpdateElevationZone}
        onCycleElevationMaterial={onCycleElevationMaterial}
        onDeleteElevationZone={onDeleteElevationZone}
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
