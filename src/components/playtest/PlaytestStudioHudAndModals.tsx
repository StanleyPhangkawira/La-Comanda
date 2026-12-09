import React from 'react';
import { Gauge, Play, RotateCcw } from 'lucide-react';
import { ShiftHudConsole } from '../ShiftHudConsole';
import { PlaytestStudioTopBars } from '../diorama2d/viewer/PlaytestStudioTopBars';
import { StudioWorldStageModal } from '../diorama2d/viewer/StudioWorldStageModal';
import { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import { StudioRenderer } from '../diorama2d/viewer/dioramaViewerFixtures';
import { StarDifficulty } from '../../types/game';
import { soundFX } from '../../utils/sound';

export interface PlaytestStudioHudAndModalsProps {
  renderer: StudioRenderer;
  onChangeRenderer: (next: StudioRenderer) => void;
  onCycleRenderer: () => void;
  onBack: () => void;
  currentTheme: Diorama2DThemeSpec;
  isExperimental: boolean;
  worldNumber: number;
  levelNumber: number;
  stageInWorld: number;
  themeIdx: number;
  setThemeIdx: React.Dispatch<React.SetStateAction<number>>;
  setStageInWorld: React.Dispatch<React.SetStateAction<number>>;
  effectiveRoomSize: DioramaRoomSize;
  onToggleRoomSize: () => void;
  worldPickerOpen: boolean;
  setWorldPickerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isShiftHudVisible: boolean;
  showShiftHud: boolean;
  setShowShiftHud: React.Dispatch<React.SetStateAction<boolean>>;
  controlsCollapsed: boolean;
  setControlsCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  onToggleShiftHud: () => void;
  onToggleControlsCollapsed: () => void;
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
  allowOrbitInspect: boolean;
  onToggleAllowOrbitInspect: () => void;
  onReset3DCamera: () => void;
  playtestHintText: string | null;
  ptShiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  setPtShiftStatus: React.Dispatch<
    React.SetStateAction<'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER'>
  >;
  resetPlaytestFloor: () => void;
  hasIncomingCustomers: boolean;
  ptServed: number;
  dailyTotalParties: number;
  angryDepartures: number;
  ptScore: number;
  ptTips: number;
  ptCombo: number;
  expertScore: number;
  isExpertAchieved: boolean;
  expertProgressPct: number;
  selectedDifficulty: StarDifficulty;
}

export const PlaytestStudioHudAndModals: React.FC<PlaytestStudioHudAndModalsProps> = ({
  renderer,
  onChangeRenderer,
  onCycleRenderer,
  onBack,
  currentTheme,
  isExperimental,
  worldNumber,
  levelNumber,
  stageInWorld,
  themeIdx,
  setThemeIdx,
  setStageInWorld,
  effectiveRoomSize,
  onToggleRoomSize,
  worldPickerOpen,
  setWorldPickerOpen,
  isShiftHudVisible,
  showShiftHud,
  setShowShiftHud,
  controlsCollapsed,
  setControlsCollapsed,
  onToggleShiftHud,
  onToggleControlsCollapsed,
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
  allowOrbitInspect,
  onToggleAllowOrbitInspect,
  onReset3DCamera,
  playtestHintText,
  ptShiftStatus,
  setPtShiftStatus,
  resetPlaytestFloor,
  hasIncomingCustomers,
  ptServed,
  dailyTotalParties,
  angryDepartures,
  ptScore,
  ptTips,
  ptCombo,
  expertScore,
  isExpertAchieved,
  expertProgressPct,
  selectedDifficulty,
}) => (
  <>
    {isShiftHudVisible && (
      <ShiftHudConsole
        hasIncomingCustomers={hasIncomingCustomers}
        customersServed={ptServed}
        dailyTotalParties={dailyTotalParties}
        angryDepartures={angryDepartures}
        score={ptScore}
        shiftTipsEarned={ptTips}
        combo={ptCombo}
        expertScore={expertScore}
        isExpertAchieved={isExpertAchieved}
        expertProgressPct={expertProgressPct}
        shiftStatus={ptShiftStatus}
        customSession={null}
        currentLevelNumber={levelNumber}
        selectedDifficulty={selectedDifficulty}
        visualStyle={
          renderer === 'THREE_D' ? 'THREE_D' : renderer === 'DIORAMA_2D' ? 'DIORAMA' : 'CLASSIC'
        }
        onToggleVisualStyle={() => {
          soundFX.playUiClick();
          onCycleRenderer();
        }}
        onTogglePause={() => {
          soundFX.playUiClick();
          setPtShiftStatus((s) => (s === 'PLAYING' ? 'PAUSED' : 'PLAYING'));
        }}
      />
    )}

    {ptShiftStatus === 'PAUSED' && !isTableEditorActive && !isAiCaptureActive && (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55">
        <div className="cozy-slab-plum rounded-3xl p-6 w-[300px] flex flex-col gap-3 items-center text-center">
          <h2 className="font-display font-extrabold text-xl text-[#FFFDF7]">
            Shift {levelNumber} Paused
          </h2>
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setPtShiftStatus('PLAYING');
            }}
            className="w-full py-2.5 rounded-xl bg-gradient-to-b from-[#39A086] to-[#246E5A] text-white font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              resetPlaytestFloor();
            }}
            className="w-full py-2.5 rounded-xl bg-[#4e2642] hover:bg-[#5e2f50] text-[#FFFDF7] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart Floor</span>
          </button>
          {showShiftHud && (
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setShowShiftHud(false);
                setControlsCollapsed(false);
                setPtShiftStatus('PLAYING');
              }}
              className="w-full py-2 rounded-xl bg-[#3b1c32] hover:bg-[#4e2642] text-[#FDE68A] font-display font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Gauge className="w-3.5 h-3.5" />
              <span>Hide Shift HUD &amp; Show Dock</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundFX.playUiBack();
              onBack();
            }}
            className="w-full py-2 rounded-xl bg-[#2a1223] hover:bg-[#3b1c32] text-[#e8d8c0] font-display font-bold text-xs cursor-pointer"
          >
            Back to Main Menu
          </button>
        </div>
      </div>
    )}

    <PlaytestStudioTopBars
      renderer={renderer}
      onBack={onBack}
      currentTheme={currentTheme}
      isExperimental={isExperimental}
      worldNumber={worldNumber}
      levelNumber={levelNumber}
      stageInWorld={stageInWorld}
      onOpenWorldPicker={() => setWorldPickerOpen(true)}
      ptServed={ptServed}
      ptScore={ptScore}
      ptTips={ptTips}
      angryDepartures={angryDepartures}
      allowOrbitInspect={allowOrbitInspect}
      onToggleAllowOrbitInspect={onToggleAllowOrbitInspect}
      onReset3DCamera={onReset3DCamera}
      showShiftHud={showShiftHud}
      onToggleShiftHud={onToggleShiftHud}
      isAiCaptureActive={isAiCaptureActive}
      isTableEditorActive={isTableEditorActive}
      isMenuOpen={isMenuOpen}
      aiShowLabels={aiShowLabels}
      aiExportStatus={aiExportStatus}
      onToggleAiShowLabels={onToggleAiShowLabels}
      onDownloadAiScreenshot={onDownloadAiScreenshot}
      onExitAiScreenshot={onExitAiScreenshot}
      onOpenTableEditor={onOpenTableEditor}
      onOpenRoomLookLab={onOpenRoomLookLab}
      controlsCollapsed={controlsCollapsed}
      onToggleControlsCollapsed={onToggleControlsCollapsed}
      playtestHintText={playtestHintText}
    />

    <StudioWorldStageModal
      open={worldPickerOpen}
      onClose={() => setWorldPickerOpen(false)}
      renderer={renderer}
      onChangeRenderer={onChangeRenderer}
      themeIdx={themeIdx}
      onSelectThemeIdx={setThemeIdx}
      stageInWorld={stageInWorld}
      onSelectStageInWorld={setStageInWorld}
      roomSize={effectiveRoomSize}
      onToggleRoomSize={onToggleRoomSize}
    />
  </>
);
