import React, { useState } from 'react';
import {
  Copy,
  FolderOpen,
  Layers,
  Plus,
  Save,
  Sun,
  Trash2,
} from 'lucide-react';
import {
  CustomRoomShape,
  LIGHTING_MOOD_SPECS,
  LightingMoodPreset,
  NamedRoomPreset,
  PLACEABLE_PROP_CATALOG,
  PlaceablePropKind,
  ROOM_SHAPE_OPTIONS,
  RoomCustomizationExtra,
  RoomLightingConfig,
} from '../../../utils/roomCustomizationTypes';

export type RoomEditorDrawerTab = 'NONE' | 'LAYOUTS' | 'SHAPE' | 'PROPS' | 'LIGHTING' | 'PRESETS';

interface RoomEditorCustomizationDrawersProps {
  activeTab: RoomEditorDrawerTab;
  extra: RoomCustomizationExtra;
  presets: NamedRoomPreset[];
  activePresetId: string | null;
  onSetRoomShape: (shape: CustomRoomShape | null) => void;
  onAddElevationZone: (kind: 'RAISED' | 'SUNKEN') => void;
  onAddCustomProp: (kind: PlaceablePropKind) => void;
  onClearPropsAndZones: () => void;
  onSetLightingPreset: (preset: LightingMoodPreset) => void;
  onUpdateLighting: (patch: Partial<RoomLightingConfig>) => void;
  onSavePreset: (name: string, overwriteId?: string | null) => void;
  onLoadPreset: (preset: NamedRoomPreset) => void;
  onDuplicatePreset: (id: string) => void;
  onDeletePreset: (id: string) => void;
}

const MOOD_LIST: LightingMoodPreset[] = [
  'DEFAULT',
  'DAYLIGHT',
  'GOLDEN_HOUR',
  'BISTRO_EVENING',
  'MIDNIGHT_NEON',
  'DEEP_SEA',
];

export const RoomEditorCustomizationDrawers: React.FC<RoomEditorCustomizationDrawersProps> = ({
  activeTab,
  extra,
  presets,
  activePresetId,
  onSetRoomShape,
  onAddElevationZone,
  onAddCustomProp,
  onClearPropsAndZones,
  onSetLightingPreset,
  onUpdateLighting,
  onSavePreset,
  onLoadPreset,
  onDuplicatePreset,
  onDeletePreset,
}) => {
  const [presetNameInput, setPresetNameInput] = useState('');

  if (
    activeTab !== 'SHAPE' &&
    activeTab !== 'PROPS' &&
    activeTab !== 'LIGHTING' &&
    activeTab !== 'PRESETS'
  ) {
    return null;
  }

  return (
    <div className="pointer-events-auto max-w-[1160px] w-full px-3 py-2 rounded-xl bg-[#120D14]/96 border border-[#523F61] shadow-2xl text-[#FFFDF7]">
      {/* SHAPE & ELEVATION TIERS */}
      {activeTab === 'SHAPE' && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-mono font-bold text-[#A89BB0] mr-1">Shape</span>
            <button
              type="button"
              onClick={() => onSetRoomShape(null)}
              className={`min-h-[30px] px-2.5 py-1 rounded-lg font-display font-bold text-xs cursor-pointer whitespace-nowrap ${
                extra.roomShape === null
                  ? 'bg-[#38BDF8] text-[#0F172A]'
                  : 'bg-[#251A2E] text-[#D7C4AB] hover:bg-[#352642]'
              }`}
            >
              Auto
            </button>
            {ROOM_SHAPE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSetRoomShape(opt.id)}
                className={`min-h-[30px] px-2.5 py-1 rounded-lg font-display font-bold text-xs cursor-pointer whitespace-nowrap ${
                  extra.roomShape === opt.id
                    ? 'bg-[#F7BA55] text-[#1E1118]'
                    : 'bg-[#251A2E] text-[#D7C4AB] hover:bg-[#352642]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-mono font-bold text-[#A89BB0] mr-1">Platforms</span>
            <button
              type="button"
              onClick={() => onAddElevationZone('RAISED')}
              className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#2E856E] hover:bg-[#369B80] text-white font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Raised Deck</span>
            </button>
            <button
              type="button"
              onClick={() => onAddElevationZone('SUNKEN')}
              className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#2A3254] hover:bg-[#384370] text-[#BAE6FD] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Sunken Bay</span>
            </button>
          </div>
        </div>
      )}

      {/* PLACEABLE DECORATIVE PROPS */}
      {activeTab === 'PROPS' && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-mono font-bold text-[#A89BB0] mr-1">+ Place Prop</span>
            {PLACEABLE_PROP_CATALOG.map((item) => (
              <button
                key={item.kind}
                type="button"
                onClick={() => onAddCustomProp(item.kind)}
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#251A2E] hover:bg-[#3B294A] border border-[#523F61] text-[#E0F2FE] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3 h-3 text-[#38BDF8]" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
          {(extra.customProps.length > 0 || extra.elevationZones.length > 0) && (
            <button
              type="button"
              onClick={onClearPropsAndZones}
              className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#4C1D2A] hover:bg-[#6B2539] text-[#FDA4AF] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Extras</span>
            </button>
          )}
        </div>
      )}

      {/* LIGHTING MOOD, SHADOWS & TIME OF DAY */}
      {activeTab === 'LIGHTING' && (
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Sun className="w-3.5 h-3.5 text-[#F7BA55] shrink-0" />
            {MOOD_LIST.map((moodId) => {
              const spec = LIGHTING_MOOD_SPECS[moodId];
              const active = extra.lighting.preset === moodId;
              return (
                <button
                  key={moodId}
                  type="button"
                  onClick={() => onSetLightingPreset(moodId)}
                  className={`min-h-[30px] px-2.5 py-1 rounded-lg font-display font-bold text-xs cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#F7BA55] text-[#1E1118]'
                      : 'bg-[#251A2E] text-[#D7C4AB] hover:bg-[#352642]'
                  }`}
                >
                  {spec.shortLabel}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() =>
                onUpdateLighting({ enableShadows: !extra.lighting.enableShadows })
              }
              className={`min-h-[30px] px-2.5 py-1 rounded-lg font-display font-bold text-xs cursor-pointer whitespace-nowrap ${
                extra.lighting.enableShadows
                  ? 'bg-[#38BDF8] text-[#0F172A]'
                  : 'bg-[#251A2E] text-[#A89BB0]'
              }`}
            >
              Shadows: {extra.lighting.enableShadows ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex items-center gap-3 flex-wrap font-mono text-[11px] text-[#D7C4AB]">
            <label className="flex items-center gap-1.5 whitespace-nowrap">
              <span>Sun</span>
              <input
                type="range"
                min={0.4}
                max={1.9}
                step={0.05}
                value={extra.lighting.keyIntensity}
                onChange={(e) =>
                  onUpdateLighting({ keyIntensity: parseFloat(e.target.value) })
                }
                className="w-20 accent-[#F7BA55] cursor-pointer"
              />
            </label>
            <label className="flex items-center gap-1.5 whitespace-nowrap">
              <span>Fill</span>
              <input
                type="range"
                min={0.3}
                max={1.5}
                step={0.05}
                value={extra.lighting.ambientIntensity}
                onChange={(e) =>
                  onUpdateLighting({ ambientIntensity: parseFloat(e.target.value) })
                }
                className="w-20 accent-[#38BDF8] cursor-pointer"
              />
            </label>
            <label className="flex items-center gap-1.5 whitespace-nowrap">
              <span>Glow</span>
              <input
                type="range"
                min={0.2}
                max={2.0}
                step={0.05}
                value={extra.lighting.fixtureGlow}
                onChange={(e) =>
                  onUpdateLighting({ fixtureGlow: parseFloat(e.target.value) })
                }
                className="w-20 accent-[#F472B6] cursor-pointer"
              />
            </label>
          </div>
        </div>
      )}

      {/* NAMED LOCAL ROOM PRESETS */}
      {activeTab === 'PRESETS' && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="text"
              value={presetNameInput}
              onChange={(e) => setPresetNameInput(e.target.value)}
              placeholder="Preset name..."
              className="min-h-[32px] px-2.5 rounded-lg bg-[#201628] border border-[#523F61] text-xs font-display font-bold text-[#FFFDF7] placeholder:text-[#8E7C99] focus:outline-none focus:border-[#38BDF8] w-44"
            />
            <button
              type="button"
              onClick={() => {
                onSavePreset(presetNameInput || `Bistro ${presets.length + 1}`, null);
                setPresetNameInput('');
              }}
              className="min-h-[32px] px-2.5 rounded-lg bg-[#2E856E] hover:bg-[#369B80] text-white font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save New</span>
            </button>
            {activePresetId && (
              <button
                type="button"
                onClick={() => {
                  const cur = presets.find((p) => p.id === activePresetId);
                  if (cur) onSavePreset(presetNameInput || cur.name, cur.id);
                }}
                className="min-h-[32px] px-2.5 rounded-lg bg-[#F7BA55] hover:bg-[#FACC6B] text-[#1E1118] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Overwrite Active</span>
              </button>
            )}
          </div>

          {presets.length > 0 ? (
            <div className="flex items-center gap-1.5 overflow-x-auto bistro-scroll-none pb-0.5">
              {presets.map((preset) => {
                const isActive = preset.id === activePresetId;
                return (
                  <div
                    key={preset.id}
                    className={`flex items-center gap-1 px-2 py-1 rounded-lg border shrink-0 ${
                      isActive
                        ? 'bg-[#2B1F3A] border-[#F7BA55]'
                        : 'bg-[#1D1426] border-[#473A4F]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onLoadPreset(preset)}
                      className="flex items-center gap-1 font-display font-bold text-xs text-[#FFFDF7] hover:text-[#FDE68A] cursor-pointer whitespace-nowrap"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>{preset.name}</span>
                      <span className="font-mono text-[10px] text-[#A89BB0]">
                        ({preset.tables.length}T)
                      </span>
                    </button>
                    <button
                      type="button"
                      title="Duplicate preset"
                      onClick={() => onDuplicatePreset(preset.id)}
                      className="p-1 text-[#BAE6FD] hover:text-white cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      title="Delete preset"
                      onClick={() => onDeletePreset(preset.id)}
                      className="p-1 text-[#FDA4AF] hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <span className="text-[11px] font-mono text-[#A89BB0]">
              No saved local presets yet
            </span>
          )}
        </div>
      )}
    </div>
  );
};
