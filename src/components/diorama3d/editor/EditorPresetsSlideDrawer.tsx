import React, { useEffect, useRef, useState } from 'react';
import {
  Code2,
  Copy,
  LayoutGrid,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { TableSlot } from '../../../types/game';
import { CustomRoomLayout, RoomTemplateId } from '../../../utils/customRoomLayout';
import {
  NamedRoomPreset,
  RoomCustomizationExtra,
} from '../../../utils/roomCustomizationTypes';
import { TableEditorPresetId } from '../../../utils/tableEditorLayout';
import { DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import { DioramaRoomJsonModal } from '../../diorama2d/viewer/DioramaRoomJsonModal';
import { soundFX } from '../../../utils/sound';

interface EditorPresetsSlideDrawerProps {
  open: boolean;
  onClose: () => void;
  roomSize?: DioramaRoomSize;
  customRoomLayout: CustomRoomLayout;
  customizationExtra?: RoomCustomizationExtra;
  slots: TableSlot[];
  savedPresets: NamedRoomPreset[];
  activePresetId: string | null;
  onSaveNamedPreset: (name: string) => void;
  onLoadNamedPreset: (presetId: string) => void;
  onDuplicateNamedPreset: (presetId: string) => void;
  onDeleteNamedPreset: (presetId: string) => void;
  onApplyRoomTemplate: (tpl: RoomTemplateId) => void;
  onAutoArrange: () => void;
  onApplyTablePreset: (presetId: TableEditorPresetId) => void;
  onClearPropsAndZones: () => void;
  onResetRoom: () => void;
  onImportJson: (rawJson: string) => { ok: boolean; error?: string };
}

/**
 * Compact slide-over drawer tucked behind the top-right Presets icon.
 * Houses Named Presets, Quick Layout Templates, Auto-Arrange, and JSON Import/Export
 * without cluttering the main canvas.
 */
export const EditorPresetsSlideDrawer: React.FC<EditorPresetsSlideDrawerProps> = ({
  open,
  onClose,
  roomSize = 'STANDARD',
  customRoomLayout,
  customizationExtra,
  slots,
  savedPresets,
  activePresetId,
  onSaveNamedPreset,
  onLoadNamedPreset,
  onDuplicateNamedPreset,
  onDeleteNamedPreset,
  onApplyRoomTemplate,
  onAutoArrange,
  onApplyTablePreset,
  onClearPropsAndZones,
  onResetRoom,
  onImportJson,
}) => {
  const [presetName, setPresetName] = useState('');
  const [jsonOpen, setJsonOpen] = useState(false);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const confirmTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) setConfirmKey(null);
    return () => {
      if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
    };
  }, [open]);

  const armOrConfirm = (key: string, action: () => void) => {
    if (confirmKey === key) {
      if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
      setConfirmKey(null);
      soundFX.playEditorToss();
      action();
      return;
    }
    soundFX.playUiClick();
    setConfirmKey(key);
    if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
    confirmTimerRef.current = window.setTimeout(() => setConfirmKey(null), 2500);
  };

  if (!open && !jsonOpen) return null;

  const handleSave = () => {
    const trimmed = presetName.trim() || `Bistro ${savedPresets.length + 1}`;
    soundFX.playEditorPop(1.05);
    onSaveNamedPreset(trimmed);
    setPresetName('');
  };

  return (
    <>
      {open && (
        <div className="pointer-events-auto fixed right-3 top-14 z-40 flex max-h-[calc(100vh-140px)] w-[290px] flex-col gap-3 overflow-y-auto rounded-2xl border border-[#F5E8D0]/20 bg-[#18111C]/96 p-3.5 text-[#FFF8E7] shadow-[0_18px_44px_rgba(8,4,12,0.68)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black tracking-wide text-amber-200">
              Presets & Blueprints
            </span>
            <button
              type="button"
              onClick={onClose}
              className="flex h-6 w-6 items-center justify-center rounded-full text-[#FFF8E7]/65 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Save Current Room */}
          <div className="flex gap-1.5">
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSave();
              }}
              placeholder="Name this layout..."
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/35 px-2.5 py-1.5 text-[11px] text-[#FFF8E7] placeholder:text-[#FFF8E7]/40 focus:border-amber-300/60 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSave}
              className="flex shrink-0 items-center gap-1 rounded-xl bg-amber-400 px-2.5 py-1.5 text-[11px] font-black text-[#1E130A] hover:bg-amber-300"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save</span>
            </button>
          </div>

          {/* Saved Presets List */}
          {savedPresets.length > 0 && (
            <div className="flex flex-col gap-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#FFF8E7]/45">
                Saved Rooms
              </div>
              <div className="flex max-h-36 flex-col gap-1 overflow-y-auto pr-0.5">
                {savedPresets.map((p) => {
                  const active = p.id === activePresetId;
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] ${
                        active
                          ? 'bg-amber-400/20 ring-1 ring-amber-300/50'
                          : 'bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playEditorPop(1);
                          onLoadNamedPreset(p.id);
                        }}
                        className="min-w-0 flex-1 truncate text-left font-bold"
                      >
                        {p.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          onDuplicateNamedPreset(p.id);
                        }}
                        title="Duplicate"
                        className="rounded p-1 text-[#FFF8E7]/60 hover:bg-white/10 hover:text-white"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => armOrConfirm(`del:${p.id}`, () => onDeleteNamedPreset(p.id))}
                        title={confirmKey === `del:${p.id}` ? 'Click again to delete' : 'Delete'}
                        className={`rounded px-1.5 py-1 text-[10px] font-bold transition-colors ${
                          confirmKey === `del:${p.id}`
                            ? 'bg-rose-600 text-white'
                            : 'text-rose-300/75 hover:bg-rose-500/20 hover:text-rose-200'
                        }`}
                      >
                        {confirmKey === `del:${p.id}` ? 'Sure?' : <Trash2 className="h-3 w-3" />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Room Floorplan Templates */}
          <div className="flex flex-col gap-1.5 border-t border-white/10 pt-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#FFF8E7]/45">
              Room Templates
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'DEFAULT', label: 'Classic' },
                  { id: 'ISLAND_CHEF', label: 'Island Chef' },
                  { id: 'SPLIT_WING', label: 'Split Wing' },
                ] as Array<{ id: RoomTemplateId; label: string }>
              ).map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    soundFX.playEditorPop(0.95);
                    onApplyRoomTemplate(tpl.id);
                  }}
                  className="rounded-xl bg-white/6 px-2 py-1.5 text-[10.5px] font-bold text-[#FFF8E7]/85 hover:bg-white/12"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Table Seating Arrangements */}
          <div className="flex flex-col gap-1.5 border-t border-white/10 pt-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#FFF8E7]/45">
              Seating Layouts
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundFX.playEditorPop(1.04);
                  onAutoArrange();
                }}
                className="flex items-center gap-1 rounded-xl bg-amber-400/18 px-2.5 py-1 text-[10.5px] font-bold text-amber-200 hover:bg-amber-400/28"
              >
                <Sparkles className="h-3 w-3" />
                <span>Auto-Tidy</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playEditorPop(1);
                  onApplyTablePreset('DENSE');
                }}
                className="flex items-center gap-1 rounded-xl bg-white/6 px-2.5 py-1 text-[10.5px] font-bold text-[#FFF8E7]/80 hover:bg-white/12"
              >
                <LayoutGrid className="h-3 w-3" />
                <span>Cozy Dense</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playEditorPop(1);
                  onApplyTablePreset('MAX_PACK');
                }}
                className="rounded-xl bg-white/6 px-2.5 py-1 text-[10.5px] font-bold text-[#FFF8E7]/80 hover:bg-white/12"
              >
                Max Pack
              </button>
            </div>
          </div>

          {/* JSON + Cleanup Actions */}
          <div className="flex flex-col gap-1.5 border-t border-white/10 pt-2.5">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setJsonOpen(true);
              }}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-sky-300/30 bg-sky-400/12 py-1.5 text-[11px] font-bold text-sky-200 hover:bg-sky-400/22"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Import / Export JSON</span>
            </button>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => armOrConfirm('clear_props', onClearPropsAndZones)}
                className={`rounded-xl py-1.5 text-[10.5px] font-bold transition-colors ${
                  confirmKey === 'clear_props'
                    ? 'bg-rose-600 text-white'
                    : 'bg-white/6 text-[#FFF8E7]/75 hover:bg-rose-500/20 hover:text-rose-200'
                }`}
              >
                {confirmKey === 'clear_props' ? 'Sure? Clear' : 'Clear Props'}
              </button>
              <button
                type="button"
                onClick={() => armOrConfirm('reset_room', onResetRoom)}
                className={`flex items-center justify-center gap-1 rounded-xl py-1.5 text-[10.5px] font-bold transition-colors ${
                  confirmKey === 'reset_room'
                    ? 'bg-rose-600 text-white'
                    : 'bg-white/6 text-rose-200/85 hover:bg-rose-500/25'
                }`}
              >
                <RotateCcw className="h-3 w-3" />
                <span>{confirmKey === 'reset_room' ? 'Sure? Reset' : 'Reset Room'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <DioramaRoomJsonModal
        open={jsonOpen}
        roomSize={roomSize}
        customRoomLayout={customRoomLayout}
        customizationExtra={customizationExtra}
        slots={slots}
        onImportJson={onImportJson}
        onClose={() => setJsonOpen(false)}
      />
    </>
  );
};
