import React from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Compass,
  Download,
  Gauge,
  LayoutGrid,
  Lock,
  RotateCcw,
  Sliders,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { Diorama2DThemeSpec } from '../diorama2dThemes';
import { soundFX } from '../../../utils/sound';
import { StudioRenderer } from './dioramaViewerFixtures';

interface PlaytestStudioTopBarsProps {
  renderer: StudioRenderer;
  onBack: () => void;
  currentTheme: Diorama2DThemeSpec;
  isExperimental: boolean;
  worldNumber: number;
  levelNumber: number;
  stageInWorld: number;
  onOpenWorldPicker: () => void;
  ptServed: number;
  ptScore: number;
  ptTips: number;
  angryDepartures: number;
  allowOrbitInspect: boolean;
  onToggleAllowOrbitInspect: () => void;
  onReset3DCamera: () => void;
  showShiftHud: boolean;
  onToggleShiftHud: () => void;
  isAiCaptureActive: boolean;
  isTableEditorActive: boolean;
  isMenuOpen: boolean;
  aiShowLabels: boolean;
  aiExportStatus: 'idle' | 'saving' | 'saved';
  onToggleAiShowLabels: () => void;
  onDownloadAiScreenshot: () => void;
  onExitAiScreenshot: () => void;
  onOpenTableEditor: () => void;
  onOpenRoomLookLab?: () => void;
  controlsCollapsed: boolean;
  onToggleControlsCollapsed: () => void;
  playtestHintText: string | null;
}

export const PlaytestStudioTopBars: React.FC<PlaytestStudioTopBarsProps> = ({
  renderer,
  onBack,
  currentTheme,
  isExperimental,
  worldNumber,
  levelNumber,
  stageInWorld,
  onOpenWorldPicker,
  ptServed,
  ptScore,
  ptTips,
  angryDepartures,
  allowOrbitInspect,
  onToggleAllowOrbitInspect,
  onReset3DCamera,
  showShiftHud,
  onToggleShiftHud,
  isAiCaptureActive,
  isTableEditorActive,
  isMenuOpen,
  aiShowLabels,
  aiExportStatus,
  onToggleAiShowLabels,
  onDownloadAiScreenshot,
  onExitAiScreenshot,
  onOpenTableEditor,
  onOpenRoomLookLab,
  controlsCollapsed,
  onToggleControlsCollapsed,
  playtestHintText,
}) => {
  const worldTheme = currentTheme.worldTheme;
  const is3D = renderer === 'THREE_D';
  const canEditRoom = renderer === 'THREE_D' || renderer === 'DIORAMA_2D';

  return (
    <>
      {/* AI-ASSIST SCREENSHOT FLOATING CAPTURE BAR */}
      {isAiCaptureActive && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-40 max-w-[95vw]">
          <div className="px-3 py-1.5 rounded-xl bg-[#120D14]/95 border border-[#473A4F] shadow-2xl flex items-center gap-2.5 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleAiShowLabels();
              }}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                aiShowLabels
                  ? 'bg-[#2E2236] text-[#FDE68A] border border-[#6E567A]'
                  : 'bg-[#1D1522] text-[#A89BB0] border border-[#3B2E44] hover:bg-[#2A1F33]'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>{aiShowLabels ? 'Labels: On' : 'Labels: Off'}</span>
            </button>

            <button
              type="button"
              onClick={onDownloadAiScreenshot}
              disabled={aiExportStatus === 'saving'}
              className={`min-h-[34px] px-3 py-1 rounded-lg font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                aiExportStatus === 'saved'
                  ? 'bg-[#2E856E] text-white'
                  : 'bg-[#22D3EE] hover:bg-[#38BDF8] text-[#09090B]'
              }`}
            >
              {aiExportStatus === 'saved' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>
                {aiExportStatus === 'saving'
                  ? 'Exporting...'
                  : aiExportStatus === 'saved'
                  ? 'Saved PNG'
                  : 'Download PNG'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onExitAiScreenshot();
              }}
              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#2B1B27] hover:bg-[#3D2537] text-[#FDE68A] border border-[#5E3E4D] font-display font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span>Exit</span>
            </button>
          </div>
        </div>
      )}

      {/* UNIFIED MINIMAL STUDIO TOP BAR */}
      {!isAiCaptureActive && !isTableEditorActive && (
        <header
          className={`fixed left-2.5 right-2.5 z-30 flex items-center justify-between gap-2 pointer-events-none ${
            showShiftHud ? 'bottom-2.5 desktop:top-2.5 desktop:bottom-auto' : 'top-2.5'
          }`}
        >
          {/* Left Zone: Menu + World/Stage Selector Pill + Live Metrics */}
          <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto bistro-scroll-none max-w-full">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiBack();
                onBack();
              }}
              className="min-h-[40px] px-3 rounded-xl bg-[#1E1118]/94 text-[#FDE68A] border border-[#5E3E4D] font-display font-bold text-xs shadow-lg hover:bg-[#2F1B26] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Menu</span>
            </button>

            {/* Unified World / Tier / Renderer Picker Button */}
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onOpenWorldPicker();
              }}
              className="min-h-[40px] px-3 rounded-xl bg-[#1E1118]/94 hover:bg-[#2E1A25] border border-[#5E3E4D] shadow-lg flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <span
                className="w-2.5 h-2.5 rounded-[3px] border border-white/40 shrink-0"
                style={{ backgroundColor: worldTheme.floorBase }}
              />
              <span className="font-mono font-bold text-xs text-[#F7BA55]">
                {isExperimental
                  ? `Exp · x${stageInWorld}`
                  : `W${worldNumber} · Lv.${levelNumber}`}
              </span>
              <span className="font-display font-bold text-xs text-[#FFFDF7] truncate max-w-[160px] hidden sm:inline">
                {currentTheme.name}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#D7C4AB]" />
            </button>

            {/* Quiet Metrics Pill */}
            {!showShiftHud && (
              <div className="hidden xl:flex items-center gap-2 px-3 min-h-[40px] rounded-xl bg-[#1E1118]/90 border border-[#5E3E4D]/80 shadow-lg text-xs whitespace-nowrap shrink-0">
                <span className="font-mono font-bold text-[#34D399] tabular-nums">
                  Served {ptServed}
                </span>
                <span className="text-[#785768]">·</span>
                <span className="font-mono font-bold text-[#FDE047] tabular-nums">
                  ${ptScore}
                </span>
                <span className="text-[#785768]">·</span>
                <span className="font-mono font-bold text-[#38BDF8] tabular-nums">
                  +${ptTips}
                </span>
                {angryDepartures > 0 && (
                  <>
                    <span className="text-[#785768]">·</span>
                    <span className="font-mono font-bold text-rose-400 tabular-nums">
                      Angry {angryDepartures}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Right Zone: Camera Orbit + Room Editor + Shift HUD + Sandbox Dock Toggle */}
          <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
            {is3D && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onToggleAllowOrbitInspect();
                  }}
                  title="Toggle Free 3D Orbit Camera vs Gameplay Locked Camera"
                  className={`min-h-[40px] px-3 rounded-xl border font-display font-bold text-xs shadow-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    allowOrbitInspect
                      ? 'bg-[#38BDF8] text-[#0F172A] border-[#7DD3FC]'
                      : 'bg-[#1E1118]/94 text-[#E8D8C0] border-[#5E3E4D] hover:bg-[#2F1B26]'
                  }`}
                >
                  {allowOrbitInspect ? (
                    <Compass className="w-3.5 h-3.5" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#F7BA55]" />
                  )}
                  <span className="hidden sm:inline">
                    {allowOrbitInspect ? 'Free Orbit' : 'Cam: Locked'}
                  </span>
                </button>
                {allowOrbitInspect && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onReset3DCamera();
                    }}
                    title="Reset 3D orbit angle"
                    className="min-h-[40px] px-2.5 rounded-xl bg-[#1E1118]/94 hover:bg-[#2F1B26] text-[#FDE68A] border border-[#5E3E4D] font-display font-bold text-xs shadow-lg flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </>
            )}

            {canEditRoom && (
              <button
                type="button"
                onClick={onOpenTableEditor}
                title="Customize room shape, elevations, props, tables & presets"
                className="min-h-[40px] px-3 rounded-xl bg-[#382616]/95 hover:bg-[#4A321D] text-[#FDE68A] border border-[#F7BA55]/60 font-display font-bold text-xs shadow-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-[#F7BA55]" />
                <span className="hidden md:inline">Room Editor</span>
              </button>
            )}

            {is3D && onOpenRoomLookLab && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiNode();
                  onOpenRoomLookLab();
                }}
                title="Open dedicated 3D Look Lab (live lighting, color, material, FPS & reference editor)"
                className="min-h-[40px] px-3 rounded-xl bg-[#522D14]/95 hover:bg-[#6B3B1A] text-[#FEF08A] border border-[#F7BA55]/70 font-display font-bold text-xs shadow-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#F7BA55]" />
                <span className="hidden md:inline">3D Look Lab</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleShiftHud();
              }}
              title="Toggle authentic Shift HUD"
              className={`min-h-[40px] px-2.5 rounded-xl border font-display font-bold text-xs shadow-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                showShiftHud
                  ? 'bg-[#6b2d4a] text-[#FDE68A] border-[#c07a9c]'
                  : 'bg-[#1E1118]/94 text-[#E8D8C0] border-[#5E3E4D] hover:bg-[#2F1B26]'
              }`}
            >
              <Gauge className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">HUD</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleControlsCollapsed();
              }}
              aria-label="Toggle sandbox dock"
              className="min-h-[40px] px-3 rounded-xl bg-[#1E1118]/94 text-[#FFFDF7] border border-[#5E3E4D] font-display font-bold text-xs shadow-lg hover:bg-[#2F1B26] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <Sliders className="w-3.5 h-3.5 text-[#F7BA55]" />
              <span className="hidden sm:inline">
                {controlsCollapsed ? 'Tools' : 'Hide Tools'}
              </span>
            </button>
          </div>
        </header>
      )}

      {/* Subtle Contextual Action Hint (Only when relevant) */}
      {playtestHintText && !isMenuOpen && !isAiCaptureActive && !isTableEditorActive && !showShiftHud && (
        <div className="pointer-events-none fixed top-[54px] left-1/2 -translate-x-1/2 z-20 hidden lg:flex">
          <div className="px-3.5 py-1 rounded-lg bg-[#1E1118]/90 border border-[#5E3E4D]/80 text-[#FDE68A] font-display font-bold text-[11px] shadow-md whitespace-nowrap">
            {playtestHintText}
          </div>
        </div>
      )}
    </>
  );
};
