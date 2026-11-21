import React from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  Compass,
  Download,
  Gamepad2,
  LayoutGrid,
  RotateCcw,
  Sliders,
  Tag,
  X,
} from 'lucide-react';
import { Diorama2DThemeSpec } from '../diorama2dThemes';
import { soundFX } from '../../../utils/sound';
import { ViewerMode } from './dioramaViewerFixtures';

interface DioramaViewerTopBarsProps {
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

export const DioramaViewerTopBars: React.FC<DioramaViewerTopBarsProps> = ({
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

  return (
    <>
      {/* AI-ASSIST SCREENSHOT FLOATING CAPTURE BAR (HTML overlay outside SVG — never exported in PNG) */}
      {isAiCaptureActive && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-40 max-w-[95vw]">
          <div className="px-3 py-1.5 rounded-xl bg-[#120D14]/92 backdrop-blur-md border border-[#473A4F] shadow-2xl flex items-center gap-2.5 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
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

      {/* FLOATING TRANSLUCENT TOP OVERLAY BAR */}
      {!isAiCaptureActive && !isTableEditorActive && (
        <header className="fixed top-2.5 left-2.5 right-2.5 z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiBack();
                onBack();
              }}
              className="min-h-[44px] px-3 rounded-xl bg-[#1E1118]/88 backdrop-blur-md text-[#FDE68A] border border-[#5E3E4D] font-display font-bold text-xs shadow-lg hover:bg-[#2F1B26] active:translate-y-[1px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Menu</span>
            </button>

            {/* Mode Toggle: Playtest vs Inspect */}
            <div className="min-h-[44px] p-1 rounded-xl bg-[#1E1118]/88 backdrop-blur-md border border-[#5E3E4D] shadow-lg flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onChangeViewerMode('PLAYTEST');
                }}
                className={`min-h-[34px] px-2.5 rounded-lg font-display font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  viewerMode === 'PLAYTEST'
                    ? 'bg-[#2E856E] text-white shadow-sm'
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
                className={`min-h-[34px] px-2.5 rounded-lg font-display font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  viewerMode === 'INSPECT'
                    ? 'bg-[#38BDF8] text-[#0F172A] shadow-sm'
                    : 'text-[#D7C4AB] hover:bg-[#311B29]'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Inspect</span>
              </button>
            </div>

            <div className="min-h-[44px] px-3 py-1 rounded-xl bg-[#1E1118]/88 backdrop-blur-md border border-[#5E3E4D] shadow-lg flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full border border-white/40 shrink-0"
                style={{ backgroundColor: worldTheme.floorBase }}
              />
              <div className="leading-tight">
                <div className="text-[10px] font-mono font-bold text-[#F7BA55] flex items-center gap-1.5">
                  <span>
                    {isExperimental
                      ? `BONUS · Stage ${stageInWorld}`
                      : `W${worldNumber} · Lv.${levelNumber}`}
                  </span>
                  <span className="hidden md:inline text-[#D7C4AB]">
                    · {currentTheme.layoutMode === 'OPEN_AIR' ? 'OPEN-AIR' : 'INDOOR'}
                  </span>
                </div>
                <div className="text-xs font-display font-bold text-[#FFFDF7] truncate max-w-[140px] sm:max-w-[240px]">
                  {currentTheme.name}
                </div>
              </div>
            </div>
          </div>

          {/* Live Playtest Metrics + Room Editor + AI Screenshot + Controls Toggle */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            {viewerMode === 'PLAYTEST' && (
              <div className="min-h-[44px] px-3 rounded-xl bg-[#1E1118]/88 backdrop-blur-md border border-[#5E3E4D] shadow-lg flex items-center gap-3 font-mono text-xs font-bold">
                <span className="text-[#34D399] whitespace-nowrap">
                  Served {ptServed}
                </span>
                <span className="text-[#FDE047] whitespace-nowrap">
                  ${ptScore}
                </span>
                <span className="hidden sm:inline text-[#38BDF8] whitespace-nowrap">
                  +${ptTips}
                </span>
                {angryDepartures > 0 && (
                  <span className="text-rose-400 whitespace-nowrap">
                    Angry {angryDepartures}
                  </span>
                )}
              </div>
            )}

            {viewerMode === 'PLAYTEST' && (
              <button
                type="button"
                onClick={onOpenTableEditor}
                title="Resize room and drag tables, stations, waiting line, or chef area anywhere"
                className="min-h-[44px] px-3 rounded-xl bg-[#1E1118]/88 backdrop-blur-md text-[#FDE68A] border border-[#F7BA55]/55 font-display font-bold text-xs shadow-lg hover:bg-[#312119] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <LayoutGrid className="w-4 h-4 text-[#F7BA55]" />
                <span className="hidden sm:inline">Room Editor</span>
              </button>
            )}

            {viewerMode === 'PLAYTEST' && (
              <button
                type="button"
                onClick={onEnterAiScreenshot}
                title="Max zoomout on black background with Floor, Customer Line & Chef Area guides"
                className="min-h-[44px] px-3 rounded-xl bg-[#1E1118]/88 backdrop-blur-md text-[#22D3EE] border border-[#22D3EE]/55 font-display font-bold text-xs shadow-lg hover:bg-[#162730] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Camera className="w-4 h-4" />
                <span className="hidden sm:inline">AI Screenshot</span>
              </button>
            )}

            {viewerMode === 'INSPECT' && hasInspectPanOrZoom && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onRecenterInspectCamera();
                }}
                className="min-h-[44px] px-3 rounded-xl bg-[#0284C7]/90 backdrop-blur-md text-white border border-[#7DD3FC]/50 font-display font-bold text-xs shadow-lg hover:bg-[#0369A1] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Recenter</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleControlsCollapsed();
              }}
              aria-label="Toggle controls"
              className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#1E1118]/88 backdrop-blur-md text-[#FFFDF7] border border-[#5E3E4D] font-display font-bold text-xs shadow-lg hover:bg-[#2F1B26] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sliders className="w-4 h-4 text-[#F7BA55]" />
              <span>{controlsCollapsed ? 'Controls' : 'Hide'}</span>
            </button>
          </div>
        </header>
      )}

      {/* Playtest Action Hint Ribbon */}
      {viewerMode === 'PLAYTEST' &&
        playtestHintText &&
        !isMenuOpen &&
        !isAiCaptureActive &&
        !isTableEditorActive && (
          <div className="pointer-events-none fixed top-[58px] left-1/2 -translate-x-1/2 z-20 hidden sm:flex">
            <div className="px-3.5 py-1 rounded-full bg-[#1E1118]/82 backdrop-blur-md border border-[#5E3E4D]/80 text-[#FDE68A] font-display font-bold text-[11px] shadow-md whitespace-nowrap">
              {playtestHintText}
            </div>
          </div>
        )}
    </>
  );
};
