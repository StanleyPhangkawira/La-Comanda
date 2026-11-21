import React from 'react';
import {
  ArrowLeft,
  Box,
  Camera,
  Check,
  Compass,
  Download,
  Gamepad2,
  Grid2x2,
  Gauge,
  Layers,
  LayoutGrid,
  RotateCcw,
  Sliders,
  Tag,
  X,
} from 'lucide-react';
import { Diorama2DThemeSpec } from '../diorama2dThemes';
import { soundFX } from '../../../utils/sound';
import { StudioRenderer, ViewerMode } from './dioramaViewerFixtures';

interface PlaytestStudioTopBarsProps {
  renderer: StudioRenderer;
  onChangeRenderer: (next: StudioRenderer) => void;
  viewerMode: ViewerMode;
  onChangeViewerMode: (mode: ViewerMode) => void;
  onBack: () => void;
  currentTheme: Diorama2DThemeSpec;
  isExperimental: boolean;
  worldNumber: number;
  levelNumber: number;
  stageInWorld: number;
  ptServed: number;
  ptScore: number;
  ptTips: number;
  angryDepartures: number;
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
  onEnterAiScreenshot: () => void;
  onOpenTableEditor: () => void;
  hasInspectPanOrZoom: boolean;
  onRecenterInspectCamera: () => void;
  controlsCollapsed: boolean;
  onToggleControlsCollapsed: () => void;
  playtestHintText: string | null;
}

const RENDERER_OPTIONS: Array<{
  id: StudioRenderer;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'THREE_D', label: '3D Diorama', shortLabel: '3D', icon: Box },
  { id: 'DIORAMA_2D', label: '2D Diorama', shortLabel: '2D', icon: Layers },
  { id: 'CLASSIC_2D', label: 'Classic 2D', shortLabel: 'Classic', icon: Grid2x2 },
];

export const PlaytestStudioTopBars: React.FC<PlaytestStudioTopBarsProps> = ({
  renderer,
  onChangeRenderer,
  viewerMode,
  onChangeViewerMode,
  onBack,
  currentTheme,
  isExperimental,
  worldNumber,
  levelNumber,
  stageInWorld,
  ptServed,
  ptScore,
  ptTips,
  angryDepartures,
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
  onEnterAiScreenshot,
  onOpenTableEditor,
  hasInspectPanOrZoom,
  onRecenterInspectCamera,
  controlsCollapsed,
  onToggleControlsCollapsed,
  playtestHintText,
}) => {
  const worldTheme = currentTheme.worldTheme;
  const is2DDiorama = renderer === 'DIORAMA_2D';
  const canEditRoom = renderer === 'THREE_D' || renderer === 'DIORAMA_2D';
  const showShiftHudActive = viewerMode === 'PLAYTEST' && showShiftHud;

  return (
    <>
      {/* AI-ASSIST SCREENSHOT FLOATING CAPTURE BAR (HTML overlay outside SVG — never exported in PNG) */}
      {isAiCaptureActive && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-40 max-w-[95vw]">
          <div className="px-3 py-1.5 rounded-xl bg-[#120D14]/95 border border-[#473A4F] shadow-2xl flex items-center gap-2.5 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
            <div className="hidden md:flex items-center gap-3 pr-1 text-[11px] font-mono font-bold tracking-tight whitespace-nowrap shrink-0">
              <span className="flex items-center gap-1.5 text-[#22D3EE]">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#22D3EE] inline-block shrink-0" />
                Floor
              </span>
              <span className="flex items-center gap-1.5 text-[#FACC15]">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#FACC15] inline-block shrink-0" />
                Customer Line
              </span>
              <span className="flex items-center gap-1.5 text-[#F472B6]">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#F472B6] inline-block shrink-0" />
                Chef Area
              </span>
            </div>

            <div className="hidden md:block w-px h-5 bg-[#473A4F] shrink-0" />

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

      {/* FLOATING TOP STUDIO BAR (Shifts to bottom on mobile only when live Shift HUD occupies top corners) */}
      {!isAiCaptureActive && !isTableEditorActive && (
        <header
          className={`fixed left-2.5 right-2.5 z-30 flex items-center justify-between gap-2 pointer-events-none ${
            showShiftHudActive
              ? 'bottom-2.5 desktop:top-2.5 desktop:bottom-auto'
              : 'top-2.5'
          }`}
        >
          {/* Left Zone: Menu + Mode Switch + Renderer Switch + Quiet Context */}
          <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto bistro-scroll-none max-w-full">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiBack();
                onBack();
              }}
              className="min-h-[42px] px-3 rounded-xl bg-[#1E1118]/94 text-[#FDE68A] border border-[#5E3E4D] font-display font-bold text-xs shadow-lg hover:bg-[#2F1B26] active:translate-y-[1px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Menu</span>
            </button>

            {/* Mode Segmented Control: Playtest vs Inspect */}
            <div className="min-h-[42px] p-1 rounded-xl bg-[#1E1118]/94 border border-[#5E3E4D] shadow-lg flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onChangeViewerMode('PLAYTEST');
                }}
                className={`min-h-[32px] px-2.5 rounded-lg font-display font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  viewerMode === 'PLAYTEST'
                    ? 'bg-[#2E856E] text-white'
                    : 'text-[#D7C4AB] hover:bg-[#311B29]'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>Playtest</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onChangeViewerMode('INSPECT');
                }}
                className={`min-h-[32px] px-2.5 rounded-lg font-display font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  viewerMode === 'INSPECT'
                    ? 'bg-[#38BDF8] text-[#0F172A]'
                    : 'text-[#D7C4AB] hover:bg-[#311B29]'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Inspect</span>
              </button>
            </div>

            {/* Renderer Segmented Control: 3D Diorama / 2D Diorama / Classic 2D */}
            <div className="min-h-[42px] p-1 rounded-xl bg-[#1E1118]/94 border border-[#5E3E4D] shadow-lg flex items-center gap-1 shrink-0">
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
                    className={`min-h-[32px] px-2.5 rounded-lg font-display font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#F7BA55] text-[#2A1824]'
                        : 'text-[#E8D8C0] hover:bg-[#311B29]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">{opt.label}</span>
                    <span className="lg:hidden">{opt.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Quiet Unboxed World & Metrics Context */}
            <div className="hidden md:flex items-center gap-2.5 px-3 min-h-[42px] rounded-xl bg-[#1E1118]/92 border border-[#5E3E4D] shadow-lg shrink-0">
              <span
                className="w-2.5 h-2.5 rounded-[3px] border border-white/35 shrink-0"
                style={{ backgroundColor: worldTheme.floorBase }}
              />
              <div className="flex items-center gap-2 text-xs whitespace-nowrap">
                <span className="font-mono font-bold text-[#F7BA55] tabular-nums">
                  {isExperimental
                    ? `3D Exp · x${stageInWorld}`
                    : `W${worldNumber} · Lv.${levelNumber}`}
                </span>
                <span aria-hidden="true" className="text-[#785768]">·</span>
                <span className="font-display font-bold text-[#FFFDF7] truncate max-w-[170px]">
                  {currentTheme.name}
                </span>
                {viewerMode === 'PLAYTEST' && !showShiftHud && (
                  <>
                    <span aria-hidden="true" className="text-[#785768]">·</span>
                    <span className="font-mono font-bold text-[#34D399] tabular-nums">
                      Served {ptServed}
                    </span>
                    <span aria-hidden="true" className="text-[#785768]">·</span>
                    <span className="font-mono font-bold text-[#FDE047] tabular-nums">
                      ${ptScore}
                    </span>
                    <span aria-hidden="true" className="text-[#785768]">·</span>
                    <span className="font-mono font-bold text-[#38BDF8] tabular-nums">
                      +${ptTips}
                    </span>
                    {angryDepartures > 0 && (
                      <>
                        <span aria-hidden="true" className="text-[#785768]">·</span>
                        <span className="font-mono font-bold text-rose-400 tabular-nums">
                          Angry {angryDepartures}
                        </span>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right Zone: Contextual Quick Tools + Shift HUD Toggle + Dock Collapse */}
          <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
            {viewerMode === 'PLAYTEST' && canEditRoom && (
              <>
                <button
                  type="button"
                  onClick={onOpenTableEditor}
                  title="Customize room shape, lighting, elevations, props, tables & presets"
                  className="hidden xl:flex min-h-[42px] px-3 rounded-xl bg-[#1E1118]/94 text-[#FDE68A] border border-[#F7BA55]/55 font-display font-bold text-xs shadow-lg hover:bg-[#312119] items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  <LayoutGrid className="w-3.5 h-3.5 text-[#F7BA55]" />
                  <span>Room Editor</span>
                </button>
                {is2DDiorama && (
                  <button
                    type="button"
                    onClick={onEnterAiScreenshot}
                    title="Max zoomout on black background with Floor, Customer Line & Chef Area guides"
                    className="hidden xl:flex min-h-[42px] px-3 rounded-xl bg-[#1E1118]/94 text-[#22D3EE] border border-[#22D3EE]/55 font-display font-bold text-xs shadow-lg hover:bg-[#162730] items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>AI Capture</span>
                  </button>
                )}
              </>
            )}

            {viewerMode === 'INSPECT' && is2DDiorama && hasInspectPanOrZoom && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onRecenterInspectCamera();
                }}
                className="min-h-[42px] px-3 rounded-xl bg-[#0284C7] text-white border border-[#7DD3FC]/50 font-display font-bold text-xs shadow-lg hover:bg-[#0369A1] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Recenter</span>
              </button>
            )}

            {viewerMode === 'PLAYTEST' && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleShiftHud();
                }}
                title="Toggle live in-game Shift HUD & pause console"
                className={`min-h-[42px] px-3 rounded-xl border font-display font-bold text-xs shadow-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  showShiftHud
                    ? 'bg-[#6b2d4a] text-[#FDE68A] border-[#c07a9c] hover:bg-[#7d3657]'
                    : 'bg-[#1E1118]/94 text-[#E8D8C0] border-[#5E3E4D] hover:bg-[#2F1B26]'
                }`}
              >
                <Gauge className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {showShiftHud ? 'Shift HUD: On' : 'Shift HUD'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleControlsCollapsed();
              }}
              aria-label="Toggle studio dock"
              className="min-h-[42px] min-w-[42px] px-3 rounded-xl bg-[#1E1118]/94 text-[#FFFDF7] border border-[#5E3E4D] font-display font-bold text-xs shadow-lg hover:bg-[#2F1B26] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <Sliders className="w-3.5 h-3.5 text-[#F7BA55]" />
              <span className="hidden sm:inline">
                {controlsCollapsed ? 'Controls' : 'Hide Dock'}
              </span>
            </button>
          </div>
        </header>
      )}

      {/* Subtle Single-Line Action Hint Ribbon */}
      {viewerMode === 'PLAYTEST' &&
        playtestHintText &&
        !isMenuOpen &&
        !isAiCaptureActive &&
        !isTableEditorActive &&
        !showShiftHud && (
          <div className="pointer-events-none fixed top-[56px] left-1/2 -translate-x-1/2 z-20 hidden lg:flex">
            <div className="px-3.5 py-1 rounded-lg bg-[#1E1118]/90 border border-[#5E3E4D]/80 text-[#FDE68A] font-display font-bold text-[11px] shadow-md whitespace-nowrap">
              {playtestHintText}
            </div>
          </div>
        )}
    </>
  );
};
