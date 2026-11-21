import React from 'react';
import { Box, Expand, Grid2x2, Layers, Sparkles, X } from 'lucide-react';
import { soundFX } from '../../../utils/sound';
import { DioramaRoomSize } from '../dioramaPerspective';
import {
  ALL_DIORAMA_THEMES,
  StudioRenderer,
  UPGRADE_STAGES,
} from './dioramaViewerFixtures';

interface StudioWorldStageModalProps {
  open: boolean;
  onClose: () => void;
  renderer: StudioRenderer;
  onChangeRenderer: (next: StudioRenderer) => void;
  themeIdx: number;
  onSelectThemeIdx: (idx: number) => void;
  stageInWorld: number;
  onSelectStageInWorld: (stage: number) => void;
  roomSize: DioramaRoomSize;
  onToggleRoomSize: () => void;
}

const RENDERER_OPTIONS: Array<{
  id: StudioRenderer;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'THREE_D', label: '3D Diorama', icon: Box },
  { id: 'DIORAMA_2D', label: '2D Diorama', icon: Layers },
  { id: 'CLASSIC_2D', label: 'Classic 2D', icon: Grid2x2 },
];

export const StudioWorldStageModal: React.FC<StudioWorldStageModalProps> = ({
  open,
  onClose,
  renderer,
  onChangeRenderer,
  themeIdx,
  onSelectThemeIdx,
  stageInWorld,
  onSelectStageInWorld,
  roomSize,
  onToggleRoomSize,
}) => {
  if (!open) return null;

  const campaignWorlds = ALL_DIORAMA_THEMES.map((t, idx) => ({ t, idx })).filter(
    ({ t }) => t.kind === 'WORLD'
  );
  const experimentalWorlds = ALL_DIORAMA_THEMES.map((t, idx) => ({ t, idx })).filter(
    ({ t }) => t.kind === 'EXPERIMENTAL'
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3"
      onClick={onClose}
    >
      <div
        className="max-w-[740px] w-full max-h-[88dvh] overflow-y-auto rounded-2xl bg-[#1A1016] border border-[#5E3E4D] shadow-2xl p-4 space-y-4 text-[#FFFDF7]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#3D2835]">
          <div>
            <h2 className="font-display font-extrabold text-base leading-tight">
              World, Tier &amp; Stage Setup
            </h2>
            <p className="text-[11px] text-[#B8A4B4]">
              Choose any campaign world, multi-tier 3D experimental restaurant, or upgrade stage
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onClose();
            }}
            className="w-8 h-8 rounded-lg bg-[#2C1B26] hover:bg-[#3F2736] text-[#FDE68A] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Renderer & Room Size */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#120A0F] border border-[#3D2835]">
            {RENDERER_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = renderer === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onChangeRenderer(opt.id);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#F7BA55] text-[#2A1824]'
                      : 'text-[#D7C4AB] hover:bg-[#2A1923]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {renderer !== 'CLASSIC_2D' && (
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleRoomSize();
              }}
              className="px-3 py-2 rounded-xl bg-[#2A1923] hover:bg-[#3A2331] border border-[#5E3E4D] font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Expand className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>
                Layout: {roomSize === 'EXPANDED' ? 'Expanded (9 Tables)' : 'Standard (6 Tables)'}
              </span>
            </button>
          )}
        </div>

        {/* 5 Multi-Tier 3D Experimental Worlds */}
        {renderer === 'THREE_D' && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[#22D3EE]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Experimental Multi-Tier 3D Worlds (PBR + Stairs)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {experimentalWorlds.map(({ t, idx }) => {
                const active = themeIdx === idx;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onSelectThemeIdx(idx);
                      onClose();
                    }}
                    className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer flex items-start gap-2.5 ${
                      active
                        ? 'bg-[#113140] border-[#22D3EE] ring-1 ring-[#22D3EE]'
                        : 'bg-[#251620] border-[#3F2937] hover:bg-[#311D2B]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-md border border-white/30 shrink-0 mt-0.5"
                      style={{ backgroundColor: t.worldTheme.floorBase }}
                    />
                    <div className="min-w-0">
                      <div className="font-display font-bold text-xs text-[#FFFDF7] truncate">
                        {t.name}
                      </div>
                      <div className="text-[10px] text-[#A89BB0] line-clamp-1">{t.tag}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 12 Campaign Worlds */}
        <div className="space-y-2">
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#F7BA55]">
            Campaign Worlds (W1–W12)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
            {campaignWorlds.map(({ t, idx }) => {
              const active = themeIdx === idx;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onSelectThemeIdx(idx);
                    onClose();
                  }}
                  className={`px-2.5 py-2 rounded-xl text-left border transition-colors cursor-pointer flex items-center gap-2 ${
                    active
                      ? 'bg-[#3C2A1A] border-[#F7BA55] text-[#FFFDF7]'
                      : 'bg-[#251620] border-[#3D2835] text-[#D7C4AB] hover:bg-[#331F2C]'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-[3px] border border-white/30 shrink-0"
                    style={{ backgroundColor: t.worldTheme.floorBase }}
                  />
                  <div className="min-w-0">
                    <div className="font-mono font-bold text-[10px] text-[#F7BA55] leading-none">
                      W{t.worldNumber} · {t.roomShape}
                    </div>
                    <div className="font-display font-bold text-xs truncate mt-0.5">{t.name}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Upgrade Stage Tier */}
        <div className="space-y-2">
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#34D399]">
            Upgrade Tier (x1–x10)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {UPGRADE_STAGES.map((st) => (
              <button
                key={st.id}
                type="button"
                title={st.desc}
                onClick={() => {
                  soundFX.playUiClick();
                  onSelectStageInWorld(st.id);
                }}
                className={`px-2.5 py-1.5 rounded-lg font-display font-bold text-xs cursor-pointer transition-colors ${
                  stageInWorld === st.id
                    ? 'bg-[#2E856E] text-white'
                    : 'bg-[#251620] text-[#D7C4AB] hover:bg-[#35202E]'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
