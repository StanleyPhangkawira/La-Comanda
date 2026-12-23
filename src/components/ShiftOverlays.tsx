import React, { useEffect, useState } from 'react';
import { BookOpen, Box, Eye, Gem, HelpCircle, Keyboard, RotateCcw, Settings2, Sparkles, XCircle } from 'lucide-react';
import { getCourseCampaignLevels } from '../courses/courseRegistry';
import type { ShiftVisualStyle } from '../hooks/usePlaytestShiftSettings';
import {
  CustomPracticeSession,
  LevelConfig,
  PlayerProgressState,
  ShiftMistakeRecord,
  ShiftObjectiveState,
  StarDifficulty,
  StudyHubTab,
} from '../types/game';
import { getRequiredStarsForShift, isShiftUnlocked } from '../utils/progressStorage';
import { OstTrackInfo, soundFX } from '../utils/sound';
import { AudioVolumeControl } from './AudioVolumeControl';
import { VictoryBillModal } from './VictoryBillModal';
import { MistakeReviewModal } from './MistakeReviewModal';
import { QuestsModal } from './QuestsModal';

interface ShiftOverlaysProps {
  shiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  customSession: CustomPracticeSession | null;
  currentLevel: LevelConfig;
  selectedDifficulty: StarDifficulty;
  progress: PlayerProgressState;
  musicVolume: number;
  sfxVolume: number;
  isMusicMuted: boolean;
  isSfxMuted: boolean;
  currentOst: OstTrackInfo | null;
  score: number;
  shiftTipsEarned: number;
  maxCombo: number;
  sessionNewWordsCount: number;
  correctAnswersCount: number;
  wrongAnswersCount: number;
  shiftMistakes?: ShiftMistakeRecord[];
  goalScore: number;
  expertScore: number;
  isExpertAchieved: boolean;
  customReturnTab: StudyHubTab;
  customReturnLabel: string;
  onToggleMusicMute: () => void;
  onToggleSfxMute: () => void;
  onChangeMusicVolume: (volume: number) => void;
  onChangeSfxVolume: (volume: number) => void;
  onOpenShiftGuide: () => void;
  onReplayInteractiveTutorial?: () => void;
  onResumeService: () => void;
  onRestartShift: () => void;
  onStartNextLevel: (nextLevel: LevelConfig) => void;
  onNavigateToServiceMap: () => void;
  onNavigateToStudyHub: (tab: StudyHubTab, label: string) => void;
  onNavigateToMainMenu: () => void;
  onUpdateProgress?: React.Dispatch<React.SetStateAction<PlayerProgressState>>;
  shiftObjective?: ShiftObjectiveState | null;
  gameOverReason?: 'ANGRY_GUESTS' | 'OBJECTIVE_FAILED';
  visualStyle?: ShiftVisualStyle;
  worldNumber?: number;
  experimentalWorldMode?: boolean;
  onCycleVisualMode?: () => void;
  isPracticeMode?: boolean;
  onEnablePracticeMode?: () => void;
}

export const ShiftOverlays: React.FC<ShiftOverlaysProps> = ({
  shiftStatus,
  customSession,
  currentLevel,
  selectedDifficulty,
  progress,
  musicVolume,
  sfxVolume,
  isMusicMuted,
  isSfxMuted,
  currentOst,
  score,
  shiftTipsEarned,
  maxCombo,
  sessionNewWordsCount,
  correctAnswersCount,
  wrongAnswersCount,
  shiftMistakes = [],
  goalScore,
  expertScore,
  isExpertAchieved,
  customReturnTab,
  customReturnLabel,
  onToggleMusicMute,
  onToggleSfxMute,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onOpenShiftGuide,
  onReplayInteractiveTutorial,
  onResumeService,
  onRestartShift,
  onStartNextLevel,
  onNavigateToServiceMap,
  onNavigateToStudyHub,
  onNavigateToMainMenu,
  onUpdateProgress,
  shiftObjective = null,
  gameOverReason = 'ANGRY_GUESTS',
  visualStyle = 'THREE_D_PBR',
  worldNumber = 1,
  experimentalWorldMode = true,
  onCycleVisualMode,
  isPracticeMode = false,
  onEnablePracticeMode,
}) => {
  const isExpVisual =
    worldNumber >= 2 && visualStyle === 'THREE_D_PBR' && experimentalWorldMode;
  const visualModeLabel = isExpVisual ? 'EXP' : visualStyle === 'THREE_D_PBR' ? '3D PBR' : '3D';
  const [showMistakesModal, setShowMistakesModal] = useState(false);
  const [showQuestsModal, setShowQuestsModal] = useState(false);
  const [pauseTab, setPauseTab] = useState<'SETTINGS' | 'CONTROLS'>('SETTINGS');

  const readyQuestCount =
    progress.quests.cycling.filter((q) => !q.claimed && q.progress >= q.target).length +
    progress.quests.daily.filter((q) => !q.claimed && q.progress >= q.target).length +
    (progress.quests.weekly && !progress.quests.weekly.claimed && progress.quests.weekly.progress >= progress.quests.weekly.target ? 1 : 0);

  useEffect(() => {
    if (shiftStatus === 'PLAYING') {
      setShowMistakesModal(false);
      setShowQuestsModal(false);
      setPauseTab('SETTINGS');
    }
  }, [shiftStatus]);

  return (
    <>
      {shiftStatus === 'PAUSED' && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-2 desktop:p-4 z-40">
          <div className="max-w-[320px] mobile-landscape:max-w-[540px] desktop:max-w-md w-full cozy-slab-plum rounded-[20px] desktop:rounded-[32px] p-1.5 desktop:p-3">
            <div className="cozy-slab-cream rounded-[15px] desktop:rounded-[24px] p-2.5 mobile-landscape:p-3 desktop:p-6 text-center space-y-2 mobile-landscape:space-y-0 mobile-landscape:grid mobile-landscape:grid-cols-12 mobile-landscape:gap-2.5 mobile-landscape:items-stretch desktop:block desktop:space-y-4 overflow-hidden desktop:overflow-y-auto">
              <div className="mobile-landscape:col-span-7 desktop:block space-y-2 desktop:space-y-4 flex flex-col justify-between">
                <div>
                  <h3 className="text-base mobile-landscape:text-lg desktop:text-3xl font-display font-bold text-[#2A1824] leading-tight">
                    Café Paused
                  </h3>
                  <p className="text-[10px] desktop:text-xs font-display font-bold text-[#694656] mt-0.5 desktop:mt-1 truncate">
                    {customSession
                      ? customSession.kind === 'TOPIC'
                        ? `Topic ${customSession.topic.topicNumber}: ${customSession.topic.title}`
                        : customSession.kind === 'RECIPE'
                        ? `Recipe #${customSession.step.stepNumber}: ${customSession.step.title}`
                        : customSession.title
                      : `Shift ${currentLevel.levelNumber}: ${currentLevel.title}`}
                  </p>
                </div>

                <div className="bg-[#F4EBD9] shadow-[inset_0_2px_4px_rgba(42,24,36,0.08)] rounded-xl desktop:rounded-2xl p-2 desktop:p-3.5 space-y-1.5 desktop:space-y-2.5 text-left">
                  {/* Settings / How to Play Tab Switcher */}
                  <div className="grid grid-cols-2 gap-1 bg-[#E7D8BE]/80 p-0.5 rounded-lg desktop:rounded-xl">
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setPauseTab('SETTINGS');
                      }}
                      className={`py-1 desktop:py-1.5 rounded-md desktop:rounded-lg font-display font-bold text-[10px] desktop:text-xs flex items-center justify-center gap-1 transition-all cursor-pointer ${
                        pauseTab === 'SETTINGS'
                          ? 'bg-[#FFFDF7] text-[#2A1824] shadow-[0_1.5px_0_#C9B696]'
                          : 'text-[#694656] hover:text-[#2A1824]'
                      }`}
                    >
                      <Settings2 className="w-3 h-3 shrink-0" />
                      <span>Settings</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setPauseTab('CONTROLS');
                      }}
                      className={`py-1 desktop:py-1.5 rounded-md desktop:rounded-lg font-display font-bold text-[10px] desktop:text-xs flex items-center justify-center gap-1 transition-all cursor-pointer ${
                        pauseTab === 'CONTROLS'
                          ? 'bg-[#FFFDF7] text-[#2A1824] shadow-[0_1.5px_0_#C9B696]'
                          : 'text-[#694656] hover:text-[#2A1824]'
                      }`}
                    >
                      <HelpCircle className="w-3 h-3 shrink-0" />
                      <span>How to Play</span>
                    </button>
                  </div>

                  {pauseTab === 'SETTINGS' ? (
                    <>
                      <div className="space-y-1 desktop:space-y-2">
                        <AudioVolumeControl
                          kind="music"
                          variant="panel"
                          volume={musicVolume}
                          isMuted={isMusicMuted}
                          onToggleMute={onToggleMusicMute}
                          onChangeVolume={onChangeMusicVolume}
                        />
                        <AudioVolumeControl
                          kind="sfx"
                          variant="panel"
                          volume={sfxVolume}
                          isMuted={isSfxMuted}
                          onToggleMute={onToggleSfxMute}
                          onChangeVolume={onChangeSfxVolume}
                        />
                      </div>
                      {onCycleVisualMode && (
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="text-[10px] desktop:text-xs font-display font-bold text-[#5E3E4D]">
                            Render Style
                          </span>
                          <button
                            type="button"
                            onClick={onCycleVisualMode}
                            className={`px-2.5 py-1 rounded-lg font-display font-extrabold text-[10px] desktop:text-xs inline-flex items-center gap-1 cursor-pointer transition-all active:translate-y-[1.5px] ${
                              isExpVisual
                                ? 'bg-gradient-to-b from-[#6EE7B7] to-[#059669] text-[#042F2E] shadow-[0_2px_0_#065F46]'
                                : visualStyle === 'THREE_D_PBR'
                                ? 'bg-gradient-to-b from-[#FDE68A] to-[#D97706] text-[#2A1824] shadow-[0_2px_0_#92400E]'
                                : 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white shadow-[0_2px_0_#075985]'
                            }`}
                          >
                            {isExpVisual || visualStyle === 'THREE_D_PBR' ? (
                              <Sparkles className="w-3 h-3 shrink-0" />
                            ) : (
                              <Box className="w-3 h-3 shrink-0" />
                            )}
                            <span>{visualModeLabel}</span>
                          </button>
                        </div>
                      )}
                      {onEnablePracticeMode && (
                        <div className="flex items-center justify-between gap-2 pt-0.5 border-t border-[#E4D5BC]">
                          <div className="min-w-0">
                            <div className="text-[10px] desktop:text-xs font-display font-bold text-[#2A1824] flex items-center gap-1 leading-tight">
                              <Eye className="w-3 h-3 text-[#0284C7] shrink-0" />
                              <span>Practice Mode</span>
                            </div>
                            <div className="text-[9px] desktop:text-[10px] font-semibold text-[#694656] leading-tight">
                              {isPracticeMode
                                ? 'Free reveals · No stars or coins'
                                : 'Free reveals · 0 rewards on clear'}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={isPracticeMode}
                            onClick={onEnablePracticeMode}
                            className={`px-2.5 py-1 rounded-lg font-display font-extrabold text-[10px] desktop:text-xs inline-flex items-center gap-1 shrink-0 transition-all ${
                              isPracticeMode
                                ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white shadow-[0_2px_0_#075985] cursor-default'
                                : 'bg-gradient-to-b from-[#FFFDF7] to-[#E5D4B7] hover:brightness-105 text-[#3D2432] shadow-[0_2px_0_#BEA986] active:translate-y-[1.5px] cursor-pointer'
                            }`}
                          >
                            <span>{isPracticeMode ? 'ON' : 'OFF'}</span>
                          </button>
                        </div>
                      )}
                      {currentOst && (
                        <div className="text-[9px] desktop:text-[11px] font-semibold text-[#694656] text-center truncate">
                          Track: {currentOst.title}
                        </div>
                      )}
                      <button
                        onClick={onOpenShiftGuide}
                        className="w-full mobile-landscape:hidden py-1.5 desktop:py-2.5 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] hover:brightness-105 text-[#4A2B0A] shadow-[0_2px_0_#C9832B] desktop:shadow-[0_4px_0_#C9832B,inset_0_1.5px_0_rgba(255,255,255,0.8)] active:translate-y-[2px] active:shadow-[0_1px_0_#C9832B] font-display font-bold text-[11px] desktop:text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Open Shift Guide &amp; Vocab</span>
                      </button>
                    </>
                  ) : (
                    <div className="space-y-1.5 desktop:space-y-2 text-[10px] desktop:text-xs text-[#3D2432]">
                      <ol className="space-y-1 leading-snug font-medium">
                        <li><strong className="text-[#2A1824]">1. Seat Guests:</strong> Drag or tap guests to tables (match chair colors for bonus tips).</li>
                        <li><strong className="text-[#2A1824]">2. Take Orders:</strong> Tap waving tables and solve the prompt to cook.</li>
                        <li><strong className="text-[#2A1824]">3. Serve Food:</strong> Grab glowing trays from the pass counter &amp; deliver.</li>
                        <li><strong className="text-[#2A1824]">4. Clean Tables:</strong> Tap dirty tables — clean all tables to finish the shift!</li>
                      </ol>

                      <div className="pt-1 border-t border-[#DFCEB2] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[9px] desktop:text-[11px] font-mono text-[#5E3E4D]">
                        <span className="inline-flex items-center gap-1 font-display font-bold text-[#2A1824]">
                          <Keyboard className="w-3 h-3 text-[#2E856E]" />
                          Keys:
                        </span>
                        <span><kbd className="px-1 py-0.5 rounded bg-[#FFFDF7] border border-[#D5C3A6] font-bold">Esc</kbd>/<kbd className="px-1 py-0.5 rounded bg-[#FFFDF7] border border-[#D5C3A6] font-bold">P</kbd> Pause</span>
                        <span><kbd className="px-1 py-0.5 rounded bg-[#FFFDF7] border border-[#D5C3A6] font-bold">1–4</kbd> Answer</span>
                        <span><kbd className="px-1 py-0.5 rounded bg-[#FFFDF7] border border-[#D5C3A6] font-bold">Enter</kbd> Submit</span>
                      </div>

                      {onReplayInteractiveTutorial && (
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            onReplayInteractiveTutorial();
                            onResumeService();
                          }}
                          className="w-full py-1.5 desktop:py-2 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#E0F2FE] to-[#BAE6FD] hover:brightness-105 text-[#0C4A6E] shadow-[0_2px_0_#0284C7] active:translate-y-[1.5px] font-display font-bold text-[10px] desktop:text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                        >
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>Replay Interactive Floor Guide</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="mobile-landscape:col-span-5 desktop:flex flex flex-col justify-between gap-2.5 desktop:gap-3.5">
                <div className="flex flex-col gap-2.5 desktop:gap-3.5 my-auto desktop:my-0">
                  <button
                    onClick={onResumeService}
                    className="w-full py-2 desktop:py-3.5 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 text-white font-display font-bold text-sm desktop:text-lg shadow-[0_3px_0_#17473B] desktop:shadow-[0_6px_0_#17473B,inset_0_2px_0_rgba(255,255,255,0.35)] active:shadow-[0_1px_0_#17473B] active:translate-y-[2px] desktop:active:translate-y-[4px] transition-all cursor-pointer"
                  >
                    <span>Resume Service</span>
                    <span className="hidden desktop:inline-block ml-2 px-1.5 py-0.5 rounded-md bg-white/18 font-mono text-[11px] align-middle">
                      Esc
                    </span>
                  </button>
                  <button
                    onClick={onOpenShiftGuide}
                    className="hidden mobile-landscape:flex desktop:hidden w-full py-1.5 rounded-xl bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] hover:brightness-105 text-[#4A2B0A] shadow-[0_2px_0_#C9832B] active:translate-y-[2px] font-display font-bold text-[11px] items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Shift Guide &amp; Vocab</span>
                  </button>
                  {onUpdateProgress && (
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setShowQuestsModal(true);
                      }}
                      className="w-full py-1.5 desktop:py-2 rounded-xl bg-gradient-to-b from-[#38BDF8] to-[#0284C7] hover:brightness-105 text-white font-display font-bold text-[11px] desktop:text-xs shadow-[0_3px_0_#075985,inset_0_1.5px_0_rgba(255,255,255,0.4)] active:translate-y-[1px] flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                    >
                      <Gem className="w-3.5 h-3.5 text-[#E0F2FE]" />
                      <span>Quests</span>
                      {readyQuestCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#10B981] text-white text-[10px] font-mono">
                          {readyQuestCount}
                        </span>
                      )}
                    </button>
                  )}
                  <div className="grid grid-cols-2 gap-1.5 desktop:gap-3">
                    <button
                      onClick={onRestartShift}
                      className="py-1.5 desktop:py-2.5 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] hover:brightness-105 text-[#2A1824] font-display font-bold text-[11px] desktop:text-sm shadow-[0_2px_0_#9A571A] desktop:shadow-[0_4px_0_#9A571A,inset_0_1.5px_0_rgba(255,255,255,0.65)] active:shadow-[0_1px_0_#9A571A] active:translate-y-[2px] desktop:active:translate-y-[3px] transition-all cursor-pointer"
                    >
                      Restart Shift
                    </button>
                    <button
                      onClick={() =>
                        customSession
                          ? onNavigateToStudyHub(customReturnTab, `Opening ${customReturnLabel}...`)
                          : onNavigateToMainMenu()
                      }
                      className="py-1.5 desktop:py-2.5 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] hover:brightness-105 text-[#3D2432] font-display font-bold text-[11px] desktop:text-sm shadow-[0_2px_0_#BEA986] desktop:shadow-[0_4px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.8)] active:shadow-[0_1px_0_#BEA986] active:translate-y-[2px] desktop:active:translate-y-[3px] transition-all cursor-pointer truncate px-1"
                    >
                      {customSession ? customReturnLabel : 'Main Menu'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {shiftStatus === 'VICTORY' &&
        (() => {
          const nextLvl =
            !customSession && currentLevel.levelNumber < getCourseCampaignLevels().length
              ? getCourseCampaignLevels()[currentLevel.levelNumber]
              : null;
          const nextLevelInfo = nextLvl
            ? {
                levelNumber: nextLvl.levelNumber,
                unlocked: isShiftUnlocked(nextLvl.levelNumber, progress.starsByShift),
                requiredStars: getRequiredStarsForShift(nextLvl.levelNumber),
                worldNumber: nextLvl.sector,
              }
            : null;

          return (
            <VictoryBillModal
              selectedDifficulty={selectedDifficulty}
              isExpertAchieved={isExpertAchieved}
              headerTitle={
                customSession
                  ? customSession.kind === 'TOPIC'
                    ? `${customSession.topic.title} Cleared!`
                    : customSession.kind === 'RECIPE'
                    ? `${customSession.step.title} Cleared!`
                    : `${customSession.title} Cleared!`
                  : `Shift ${currentLevel.levelNumber} Complete!`
              }
              score={score}
              tipsEarned={shiftTipsEarned}
              maxCombo={maxCombo}
              newWordsCount={sessionNewWordsCount}
              correctCount={correctAnswersCount}
              wrongCount={wrongAnswersCount}
              goalScore={goalScore}
              expertScore={expertScore}
              isCustomSession={Boolean(customSession)}
              isPracticeMode={isPracticeMode}
              customReturnLabel={customReturnLabel}
              nextLevelInfo={nextLevelInfo}
              onNextShift={() => {
                if (nextLvl) onStartNextLevel(nextLvl);
              }}
              onOpenMap={onNavigateToServiceMap}
              onReplay={onRestartShift}
              onOpenSecondary={() =>
                onNavigateToStudyHub(
                  customSession ? customReturnTab : 'ALMANAC',
                  customSession ? `Opening ${customReturnLabel}...` : 'Opening Almanac...'
                )
              }
              onMainMenu={onNavigateToMainMenu}
              mistakesCount={shiftMistakes.length}
              onReviewMistakes={() => setShowMistakesModal(true)}
            />
          );
        })()}

      {shiftStatus === 'GAME_OVER' && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 desktop:p-4 z-40">
          <div className="max-w-[320px] mobile-landscape:max-w-[500px] desktop:max-w-md w-full cozy-slab-plum rounded-[20px] desktop:rounded-[32px] p-1.5 desktop:p-3 animate-customer-pop">
            <div className="cozy-slab-cream rounded-[15px] desktop:rounded-[24px] p-3 desktop:p-7 text-center space-y-2.5 mobile-landscape:space-y-0 mobile-landscape:grid mobile-landscape:grid-cols-12 mobile-landscape:gap-3 mobile-landscape:items-center desktop:block desktop:space-y-5 overflow-hidden desktop:overflow-y-auto">
              <div className="mobile-landscape:col-span-6 desktop:block space-y-2 desktop:space-y-4">
                <div className="w-10 h-10 desktop:w-16 desktop:h-16 rounded-xl desktop:rounded-3xl bg-gradient-to-b from-[#FCE8EC] to-[#F7CCD5] text-rose-700 shadow-[0_3px_0_#CF8A97] desktop:shadow-[0_4px_0_#CF8A97,inset_0_2px_0_rgba(255,255,255,0.8)] flex items-center justify-center mx-auto">
                  <XCircle className="w-6 h-6 desktop:w-9 desktop:h-9" />
                </div>
                <div>
                  <span className="text-[10px] desktop:text-xs font-display font-bold uppercase tracking-wider text-rose-700">
                    {gameOverReason === 'OBJECTIVE_FAILED'
                      ? 'Objective Incomplete'
                      : '3 Angry Departures'}
                  </span>
                  <h3 className="text-lg desktop:text-3xl font-display font-bold text-[#2A1824] mt-0.5 desktop:mt-1 leading-tight">
                    {gameOverReason === 'OBJECTIVE_FAILED'
                      ? 'Shift Goal Missed!'
                      : '3 Customer Sets Left!'}
                  </h3>
                  <p className="text-[11px] desktop:text-sm font-semibold text-[#5E3E4D] mt-0.5 desktop:mt-1 leading-snug">
                    {gameOverReason === 'OBJECTIVE_FAILED' && shiftObjective
                      ? `Objective ended at ${shiftObjective.progress}/${shiftObjective.def.target}. Complete it before closing!`
                      : 'Seat waiting groups at color-matched tables, or upgrade your bistro with earned Tips!'}
                  </p>
                </div>
              </div>

              <div className="mobile-landscape:col-span-6 desktop:flex flex flex-col gap-3 desktop:gap-4">
                <button
                  onClick={onRestartShift}
                  className="w-full py-2.5 desktop:py-4 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-rose-500 to-rose-700 hover:brightness-105 text-white font-display font-bold text-sm desktop:text-lg shadow-[0_4px_0_#881337] desktop:shadow-[0_6px_0_#881337,inset_0_2px_0_rgba(255,255,255,0.3)] active:shadow-[0_2px_0_#881337] active:translate-y-[3px] desktop:active:translate-y-[4px] transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 desktop:w-5 desktop:h-5" />
                  <span>Try Shift Again</span>
                </button>
                {shiftMistakes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setShowMistakesModal(true);
                    }}
                    className="w-full py-2 desktop:py-3 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#FFE4E6] to-[#FECDD3] hover:brightness-105 text-[#881337] font-display font-bold text-xs desktop:text-base shadow-[0_2px_0_#BE123C] desktop:shadow-[0_4px_0_#BE123C] active:shadow-[0_1px_0_#BE123C] active:translate-y-[2px] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4 shrink-0" />
                    <span>Review Mistakes ({shiftMistakes.length})</span>
                  </button>
                )}
                {customSession && (
                  <button
                    onClick={() =>
                      onNavigateToStudyHub(customReturnTab, `Opening ${customReturnLabel}...`)
                    }
                    className="w-full py-2 desktop:py-3 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] hover:brightness-105 text-[#143D33] font-display font-bold text-xs desktop:text-base shadow-[0_2px_0_#469A90] desktop:shadow-[0_4px_0_#469A90,inset_0_1.5px_0_rgba(255,255,255,0.8)] active:shadow-[0_1px_0_#469A90] active:translate-y-[2px] desktop:active:translate-y-[3px] transition-all cursor-pointer"
                  >
                    {customReturnLabel}
                  </button>
                )}
                <button
                  onClick={onNavigateToMainMenu}
                  className="w-full py-2 desktop:py-3 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] hover:brightness-105 text-[#3D2432] font-display font-bold text-xs desktop:text-base shadow-[0_2px_0_#BEA986] desktop:shadow-[0_4px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.8)] active:shadow-[0_1px_0_#BEA986] active:translate-y-[2px] desktop:active:translate-y-[3px] transition-all cursor-pointer"
                >
                  Back to Main Menu
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showMistakesModal && shiftMistakes.length > 0 && (
        <MistakeReviewModal
          mistakes={shiftMistakes}
          onClose={() => setShowMistakesModal(false)}
        />
      )}

      {onUpdateProgress && (
        <QuestsModal
          isOpen={showQuestsModal}
          progress={progress}
          onUpdateProgress={onUpdateProgress}
          onClose={() => setShowQuestsModal(false)}
        />
      )}
    </>
  );
};
