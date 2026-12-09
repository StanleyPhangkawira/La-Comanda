import React, { useState } from 'react';
import { Check, Copy, Plus, Trash2, Upload } from 'lucide-react';
import {
  BUILTIN_ROOM_LOOK_PRESETS,
  mergeRoomLookConfig,
  NamedRoomLookPreset,
  RoomLookConfig,
  RoomSconceLightMode,
  RoomShadowQuality,
  RoomToneMappingMode,
} from '../../../utils/roomLookConfig';
import type { RoomLookLabVisibility } from '../../../state/roomLookStore';
import {
  LookColorRow,
  LookSection,
  LookSegmented,
  LookSlider,
  LookToggle,
} from './LookLabControlWidgets';

export type LookLabTabId = 'light' | 'floor' | 'walls' | 'glow' | 'view' | 'presets';
export type RefCompareMode = 'OFF' | 'SPLIT' | 'GHOST' | 'SIDE';

export interface LookLabPanelsProps {
  tab: LookLabTabId;
  config: RoomLookConfig;
  onPatch: (patch: Partial<RoomLookConfig>) => void;
  onReplace: (next: RoomLookConfig) => void;
  worldNumber: number;
  onChangeWorld: (w: number) => void;
  showTables: boolean;
  onToggleTables: (v: boolean) => void;
  showStations: boolean;
  onToggleStations: (v: boolean) => void;
  showActors: boolean;
  onToggleActors: (v: boolean) => void;
  castShowcase: boolean;
  onToggleCastShowcase: (v: boolean) => void;
  labVis: RoomLookLabVisibility;
  onPatchLabVis: (patch: Partial<RoomLookLabVisibility>) => void;
  refImageUrl: string | null;
  refMode: RefCompareMode;
  refSplitPct: number;
  refGhostAlpha: number;
  onChangeRefMode: (m: RefCompareMode) => void;
  onChangeRefSplitPct: (p: number) => void;
  onChangeRefGhostAlpha: (a: number) => void;
  onUploadRefImage: () => void;
  onClearRefImage: () => void;
  userPresets: NamedRoomLookPreset[];
  onSaveUserPreset: (name: string) => void;
  onDeleteUserPreset: (id: string) => void;
}

export const LookLabPanels: React.FC<LookLabPanelsProps> = ({
  tab,
  config,
  onPatch,
  onReplace,
  worldNumber,
  onChangeWorld,
  showTables,
  onToggleTables,
  showStations,
  onToggleStations,
  showActors,
  onToggleActors,
  castShowcase,
  onToggleCastShowcase,
  labVis,
  onPatchLabVis,
  refImageUrl,
  refMode,
  refSplitPct,
  refGhostAlpha,
  onChangeRefMode,
  onChangeRefSplitPct,
  onChangeRefGhostAlpha,
  onUploadRefImage,
  onClearRefImage,
  userPresets,
  onSaveUserPreset,
  onDeleteUserPreset,
}) => {
  const [presetName, setPresetName] = useState('');
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (tab === 'light') {
    return (
      <div className="space-y-2.5">
        <LookSection title="Tone & Exposure">
          <LookSegmented<RoomToneMappingMode>
            label="Tone Map"
            value={config.toneMapping}
            options={[
              { value: 'NEUTRAL', label: 'Neutral' },
              { value: 'ACES', label: 'ACES' },
              { value: 'REINHARD', label: 'Reinh' },
              { value: 'NONE', label: 'None' },
            ]}
            onChange={(toneMapping) => onPatch({ toneMapping })}
          />
          <LookSlider label="Exposure" value={config.exposure} min={0.4} max={1.8} step={0.02} onChange={(exposure) => onPatch({ exposure })} />
          <LookColorRow label="Backdrop" value={config.backgroundHex} onChange={(backgroundHex) => onPatch({ backgroundHex })} />
        </LookSection>

        <LookSection title="Key Sun">
          <LookColorRow label="Sun Color" value={config.keyColor} onChange={(keyColor) => onPatch({ keyColor })} />
          <LookSlider label="Intensity" value={config.keyIntensity} min={0} max={3} step={0.04} onChange={(keyIntensity) => onPatch({ keyIntensity })} />
          <LookSlider label="Angle (Azim)" value={config.keyAzimuthDeg} min={-180} max={180} step={2} suffix="°" decimals={0} onChange={(keyAzimuthDeg) => onPatch({ keyAzimuthDeg })} />
          <LookSlider label="Height (Elev)" value={config.keyElevationDeg} min={12} max={85} step={1} suffix="°" decimals={0} onChange={(keyElevationDeg) => onPatch({ keyElevationDeg })} />
        </LookSection>

        <LookSection title="Ambient, Rim & Reflections">
          <LookColorRow label="Sky Fill" value={config.hemiSkyColor} onChange={(hemiSkyColor) => onPatch({ hemiSkyColor })} />
          <LookColorRow label="Bounce Ground" value={config.hemiGroundColor} onChange={(hemiGroundColor) => onPatch({ hemiGroundColor })} />
          <LookSlider label="Hemi Strength" value={config.hemiIntensity} min={0} max={1.8} step={0.02} onChange={(hemiIntensity) => onPatch({ hemiIntensity })} />
          <LookColorRow label="Rim Color" value={config.rimColor} onChange={(rimColor) => onPatch({ rimColor })} />
          <LookSlider label="Rim Strength" value={config.rimIntensity} min={0} max={1.4} step={0.02} onChange={(rimIntensity) => onPatch({ rimIntensity })} />
          <LookSlider label="IBL Reflect" value={config.envIntensity} min={0} max={1.5} step={0.02} onChange={(envIntensity) => onPatch({ envIntensity })} />
        </LookSection>

        <LookSection title="Shadows">
          <LookSegmented<RoomShadowQuality>
            label="Shadow Map"
            value={config.shadowQuality}
            options={[
              { value: 'OFF', label: 'Off' },
              { value: '512', label: '512' },
              { value: '1024', label: '1024' },
              { value: '2048', label: '2048' },
            ]}
            onChange={(shadowQuality) => onPatch({ shadowQuality })}
          />
          <LookSlider label="Softness" value={config.shadowSoftness} min={0.5} max={6} step={0.1} decimals={1} onChange={(shadowSoftness) => onPatch({ shadowSoftness })} />
          <LookToggle label="Static Shadow Cache (Fast)" checked={config.staticShadowCache} onChange={(staticShadowCache) => onPatch({ staticShadowCache })} />
        </LookSection>
      </div>
    );
  }

  if (tab === 'floor') {
    return (
      <div className="space-y-2.5">
        <LookSection title="Dining Ceramic Tiles">
          <LookColorRow label="Light Tile" value={config.diningTileLight} onChange={(diningTileLight) => onPatch({ diningTileLight })} />
          <LookColorRow label="Dark Tile" value={config.diningTileDark} onChange={(diningTileDark) => onPatch({ diningTileDark })} />
          <LookColorRow label="Grout" value={config.diningGrout} onChange={(diningGrout) => onPatch({ diningGrout })} />
          <LookSlider label="Roughness" value={config.diningRoughness} min={0.15} max={1.6} step={0.02} onChange={(diningRoughness) => onPatch({ diningRoughness })} />
          <LookSlider label="Metalness" value={config.diningMetalness} min={0} max={0.5} step={0.01} onChange={(diningMetalness) => onPatch({ diningMetalness })} />
          <LookSlider label="Bevel Depth" value={config.diningNormalScale} min={0} max={2} step={0.04} onChange={(diningNormalScale) => onPatch({ diningNormalScale })} />
          <LookSlider label="Gloss Reflect" value={config.diningEnvIntensity} min={0} max={2} step={0.04} onChange={(diningEnvIntensity) => onPatch({ diningEnvIntensity })} />
        </LookSection>

        <LookSection title="Kitchen Tiles">
          <LookColorRow label="Light Tile" value={config.kitchenTileLight} onChange={(kitchenTileLight) => onPatch({ kitchenTileLight })} />
          <LookColorRow label="Dark Tile" value={config.kitchenTileDark} onChange={(kitchenTileDark) => onPatch({ kitchenTileDark })} />
          <LookColorRow label="Grout" value={config.kitchenGrout} onChange={(kitchenGrout) => onPatch({ kitchenGrout })} />
          <LookSlider label="Roughness" value={config.kitchenRoughness} min={0.15} max={1.6} step={0.02} onChange={(kitchenRoughness) => onPatch({ kitchenRoughness })} />
          <LookSlider label="Gloss Reflect" value={config.kitchenEnvIntensity} min={0} max={2} step={0.04} onChange={(kitchenEnvIntensity) => onPatch({ kitchenEnvIntensity })} />
        </LookSection>

        <LookSection title="Waiting Carpet">
          <LookColorRow label="Velvet" value={config.carpetColor} onChange={(carpetColor) => onPatch({ carpetColor })} />
          <LookColorRow label="Gold Stitch" value={config.carpetStitchColor} onChange={(carpetStitchColor) => onPatch({ carpetStitchColor })} />
          <LookSlider label="Roughness" value={config.carpetRoughness} min={0.3} max={1.4} step={0.02} onChange={(carpetRoughness) => onPatch({ carpetRoughness })} />
          <LookSlider label="Weave Depth" value={config.carpetNormalScale} min={0} max={1.6} step={0.04} onChange={(carpetNormalScale) => onPatch({ carpetNormalScale })} />
        </LookSection>
      </div>
    );
  }

  if (tab === 'walls') {
    return (
      <div className="space-y-2.5">
        <LookSection title="Wood Wainscoting">
          <LookColorRow label="Upper Planks" value={config.wallPlankColor} onChange={(wallPlankColor) => onPatch({ wallPlankColor })} />
          <LookColorRow label="Lower Panels" value={config.wallPanelColor} onChange={(wallPanelColor) => onPatch({ wallPanelColor })} />
          <LookColorRow label="3D Moldings" value={config.wallTrimColor} onChange={(wallTrimColor) => onPatch({ wallTrimColor })} />
          <LookColorRow label="Top Cutaway" value={config.wallCapColor} onChange={(wallCapColor) => onPatch({ wallCapColor })} />
          <LookSlider label="Roughness" value={config.wallRoughness} min={0.15} max={1.6} step={0.02} onChange={(wallRoughness) => onPatch({ wallRoughness })} />
          <LookSlider label="Metalness" value={config.wallMetalness} min={0} max={0.35} step={0.01} onChange={(wallMetalness) => onPatch({ wallMetalness })} />
          <LookSlider label="Grain Depth" value={config.wallNormalScale} min={0} max={2} step={0.04} onChange={(wallNormalScale) => onPatch({ wallNormalScale })} />
          <LookSlider label="Wood Sheen" value={config.wallEnvIntensity} min={0} max={1.6} step={0.04} onChange={(wallEnvIntensity) => onPatch({ wallEnvIntensity })} />
        </LookSection>

        <LookSection title="Kitchen Backsplash">
          <LookColorRow label="Subway Tint" value={config.backsplashTint} onChange={(backsplashTint) => onPatch({ backsplashTint })} />
          <LookSlider label="Roughness" value={config.backsplashRoughness} min={0.15} max={1.6} step={0.02} onChange={(backsplashRoughness) => onPatch({ backsplashRoughness })} />
          <LookSlider label="Tile Bevel" value={config.backsplashNormalScale} min={0} max={1.8} step={0.04} onChange={(backsplashNormalScale) => onPatch({ backsplashNormalScale })} />
        </LookSection>

        <LookSection title="COCINA Range Hood">
          <LookColorRow label="Canopy" value={config.hoodColor} onChange={(hoodColor) => onPatch({ hoodColor })} />
          <LookColorRow label="Brass Trim" value={config.hoodBrassColor} onChange={(hoodBrassColor) => onPatch({ hoodBrassColor })} />
          <LookSlider label="Roughness" value={config.hoodRoughness} min={0.08} max={0.95} step={0.02} onChange={(hoodRoughness) => onPatch({ hoodRoughness })} />
          <LookSlider label="Metalness" value={config.hoodMetalness} min={0} max={1} step={0.02} onChange={(hoodMetalness) => onPatch({ hoodMetalness })} />
        </LookSection>
      </div>
    );
  }

  if (tab === 'glow') {
    return (
      <div className="space-y-2.5">
        <LookSection title="Wall Sconces">
          <LookColorRow label="Glow Tint" value={config.sconceGlowColor} onChange={(sconceGlowColor) => onPatch({ sconceGlowColor })} />
          <LookSlider label="Halo Glow" value={config.sconceHaloOpacity} min={0} max={1.2} step={0.02} onChange={(sconceHaloOpacity) => onPatch({ sconceHaloOpacity })} />
          <LookSlider label="Wall Wash" value={config.sconceConeOpacity} min={0} max={1.2} step={0.02} onChange={(sconceConeOpacity) => onPatch({ sconceConeOpacity })} />
          <LookSlider label="Bulb Bright" value={config.sconceBulbBoost} min={0.7} max={3} step={0.05} onChange={(sconceBulbBoost) => onPatch({ sconceBulbBoost })} />
          <LookSegmented<RoomSconceLightMode>
            label="Extra Point Lights"
            value={config.sconceLightMode}
            options={[
              { value: 'OFF', label: '0 (Fast)' },
              { value: 'TWO', label: '2 Fill' },
              { value: 'FOUR', label: '4 Fill' },
            ]}
            onChange={(sconceLightMode) => onPatch({ sconceLightMode })}
          />
        </LookSection>

        <LookSection title="Windows, Sunbeams & AO">
          <LookSlider label="Window Glow" value={config.windowGlassGlow} min={0} max={2} step={0.04} onChange={(windowGlassGlow) => onPatch({ windowGlassGlow })} />
          <LookSlider label="Window Halo" value={config.windowHaloOpacity} min={0} max={0.8} step={0.02} onChange={(windowHaloOpacity) => onPatch({ windowHaloOpacity })} />
          <LookSlider label="Sunbeams" value={config.sunbeamOpacity} min={0} max={0.55} step={0.01} onChange={(sunbeamOpacity) => onPatch({ sunbeamOpacity })} />
          <LookSlider label="Floor Sun Pools" value={config.floorPoolsOpacity} min={0} max={1.8} step={0.04} onChange={(floorPoolsOpacity) => onPatch({ floorPoolsOpacity })} />
          <LookSlider label="Corner/Wall AO" value={config.floorAoOpacity} min={0} max={1.8} step={0.04} onChange={(floorAoOpacity) => onPatch({ floorAoOpacity })} />
        </LookSection>

        <LookSection title="Selective Bloom (Post-FX)">
          <LookToggle label="Enable HDR Bloom" checked={config.bloomEnabled} onChange={(bloomEnabled) => onPatch({ bloomEnabled })} />
          {config.bloomEnabled && (
            <>
              <LookSlider label="Strength" value={config.bloomStrength} min={0} max={0.9} step={0.02} onChange={(bloomStrength) => onPatch({ bloomStrength })} />
              <LookSlider label="Radius" value={config.bloomRadius} min={0} max={1.2} step={0.02} onChange={(bloomRadius) => onPatch({ bloomRadius })} />
              <LookSlider label="Threshold" value={config.bloomThreshold} min={0.6} max={2} step={0.02} onChange={(bloomThreshold) => onPatch({ bloomThreshold })} />
            </>
          )}
        </LookSection>
      </div>
    );
  }

  if (tab === 'view') {
    return (
      <div className="space-y-2.5">
        <LookSection title="World & Perf Scale">
          <div className="grid grid-cols-6 gap-1">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => onChangeWorld(w)}
                className={`py-1 rounded-lg font-mono font-bold text-[10px] cursor-pointer transition-colors ${
                  worldNumber === w
                    ? 'bg-[#F7BA55] text-[#22121B]'
                    : 'bg-[#2E1C2B] text-[#CDB7A6] hover:bg-[#3C2538]'
                }`}
              >
                W{w}
              </button>
            ))}
          </div>
          <LookSlider label="Render Scale (DPR)" value={config.renderScale} min={0.5} max={2} step={0.1} suffix="x" decimals={1} onChange={(renderScale) => onPatch({ renderScale })} />
        </LookSection>

        <LookSection title="Room Layer Visibility">
          <LookToggle label="Tables & Chairs" checked={showTables} onChange={onToggleTables} />
          <LookToggle label="Kitchen Counters" checked={showStations} onChange={onToggleStations} />
          <LookToggle label="Staff & Guests" checked={showActors} onChange={onToggleActors} />
          {showActors && (
            <LookToggle label="Full Cast Showcase (All 3D)" checked={castShowcase} onChange={onToggleCastShowcase} />
          )}
          <LookToggle label="Windows" checked={labVis.showWindows} onChange={(showWindows) => onPatchLabVis({ showWindows })} />
          <LookToggle label="Wall Sconces" checked={labVis.showSconces} onChange={(showSconces) => onPatchLabVis({ showSconces })} />
          <LookToggle label="Framed Wall Art" checked={labVis.showWallArt} onChange={(showWallArt) => onPatchLabVis({ showWallArt })} />
          <LookToggle label="3D Wood Trim" checked={labVis.showWallTrim} onChange={(showWallTrim) => onPatchLabVis({ showWallTrim })} />
          <LookToggle label="Corner Planters" checked={labVis.showPlanters} onChange={(showPlanters) => onPatchLabVis({ showPlanters })} />
          <LookToggle label="COCINA Hood" checked={labVis.showHood} onChange={(showHood) => onPatchLabVis({ showHood })} />
        </LookSection>

        <LookSection title="Reference Compare">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={onUploadRefImage}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#39A086] hover:brightness-110 text-white font-display font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{refImageUrl ? 'Swap Ref' : 'Load Ref Image'}</span>
            </button>
            {refImageUrl && (
              <button
                type="button"
                onClick={onClearRefImage}
                className="px-2 rounded-lg bg-[#3B212D] hover:bg-[#522B3D] text-rose-300 cursor-pointer"
                title="Clear reference"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {refImageUrl && (
            <>
              <LookSegmented<RefCompareMode>
                label="Compare Mode"
                value={refMode}
                options={[
                  { value: 'OFF', label: 'Off' },
                  { value: 'SPLIT', label: 'Split' },
                  { value: 'GHOST', label: 'Ghost' },
                  { value: 'SIDE', label: 'Top/Bot' },
                ]}
                onChange={onChangeRefMode}
              />
              {refMode === 'SPLIT' && (
                <LookSlider label="Split Position" value={refSplitPct} min={5} max={95} step={1} suffix="%" decimals={0} onChange={onChangeRefSplitPct} />
              )}
              {refMode === 'GHOST' && (
                <LookSlider label="Ghost Opacity" value={refGhostAlpha} min={0.05} max={0.95} step={0.02} onChange={onChangeRefGhostAlpha} />
              )}
            </>
          )}
        </LookSection>
      </div>
    );
  }

  // Presets & JSON Export/Import Tab
  const allPresets = [...BUILTIN_ROOM_LOOK_PRESETS, ...userPresets];

  return (
    <div className="space-y-2.5">
      <LookSection title="Look Presets">
        <div className="space-y-1.5">
          {allPresets.map((preset) => (
            <div
              key={preset.id}
              className="flex items-center gap-1.5 rounded-lg bg-[#2B1A28] hover:bg-[#382334] border border-[#4D3247]/70 p-1.5 transition-colors"
            >
              <button
                type="button"
                onClick={() => onReplace(preset.config)}
                className="flex-1 flex items-center justify-between gap-2 text-left cursor-pointer min-w-0"
              >
                <span className="font-display font-bold text-[11px] text-[#FFFDF7] truncate">
                  {preset.name}
                </span>
                <span className="flex items-center gap-0.5 shrink-0">
                  {[
                    preset.config.diningTileLight,
                    preset.config.diningTileDark,
                    preset.config.wallPlankColor,
                    preset.config.keyColor,
                  ].map((hex, i) => (
                    <span
                      key={i}
                      className="w-3.5 h-3.5 rounded-[4px] border border-white/25"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </span>
              </button>
              {!preset.isBuiltIn && (
                <button
                  type="button"
                  onClick={() => onDeleteUserPreset(preset.id)}
                  className="p-1 rounded text-rose-300 hover:bg-[#4F2536] cursor-pointer"
                  title="Delete preset"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="flex gap-1.5 pt-1">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="New preset name..."
            className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[#160E15] border border-[#4B3242] text-[11px] text-[#FFFDF7] placeholder:text-[#8E7484] focus:outline-none focus:border-[#F7BA55]"
          />
          <button
            type="button"
            onClick={() => {
              const trimmed = presetName.trim();
              if (!trimmed) return;
              onSaveUserPreset(trimmed);
              setPresetName('');
            }}
            className="px-2.5 py-1 rounded-lg bg-[#F7BA55] hover:brightness-110 text-[#22121B] font-display font-bold text-[11px] flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
        </div>
      </LookSection>

      <LookSection title="Export / Import JSON">
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(JSON.stringify(config, null, 2));
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
          }}
          className="w-full py-1.5 px-3 rounded-lg bg-[#39A086] hover:brightness-110 text-white font-display font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied JSON!' : 'Copy Look JSON'}</span>
        </button>

        <textarea
          value={importText}
          onChange={(e) => {
            setImportText(e.target.value);
            setImportError(null);
          }}
          rows={4}
          placeholder="Paste Look JSON here..."
          className="w-full p-2 rounded-lg bg-[#160E15] border border-[#4B3242] font-mono text-[10px] text-[#EAD9C7] placeholder:text-[#7E6676] focus:outline-none focus:border-[#F7BA55]"
        />
        {importError && <div className="text-[10px] text-rose-400 font-semibold">{importError}</div>}
        <button
          type="button"
          onClick={() => {
            try {
              const parsed = JSON.parse(importText) as Partial<RoomLookConfig>;
              onReplace(mergeRoomLookConfig(parsed));
              setImportText('');
              setImportError(null);
            } catch {
              setImportError('Invalid JSON');
            }
          }}
          className="w-full py-1.5 rounded-lg bg-[#3B2536] hover:bg-[#4F3249] text-[#FDE68A] font-display font-bold text-[11px] cursor-pointer"
        >
          Apply Pasted JSON
        </button>
      </LookSection>
    </div>
  );
};
