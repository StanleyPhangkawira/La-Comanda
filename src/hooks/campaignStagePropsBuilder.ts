import React, { useMemo, useRef } from 'react';
import type { PlayingShiftStageProps } from '../components/PlayingShiftStage';
import type { FloorRoomSize } from '../components/floor/floorCoords';
import type { RoomCustomizationExtra } from '../utils/roomCustomizationTypes';
import type {
  CustomPracticeSession,
  LevelConfig,
  PlayerProgressState,
  QuizComboBurst,
  ShiftMistakeRecord,
  ShiftObjectiveState,
  StarDifficulty,
  StudyHubTab,
  VocabItem,
} from '../types/game';
import { soundFX } from '../utils/sound';
import type { useOrderTicketController } from './useOrderTicketController';
import type { usePlaytestShiftSettings } from './usePlaytestShiftSettings';
import type { useShiftAudioLoops } from './useShiftAudioLoops';
import type { useShiftCurriculumMeta, useShiftLiveMeta } from './useShiftCurriculumMeta';
import type { useShiftFloorController } from './useShiftFloorController';
import type { useShiftLifecycle } from './useShiftLifecycle';
import type { FloorSimState } from '../engine/floorSimHelpers';
import type { TicketQuestion } from '../types/game';
import type { PartyFactoryContext } from '../engine/shiftInitialization';

/** Wires Playtest debug auto-fill callbacks against live refs without inflating `useCampaignShiftController`. */
export function wireCampaignAutoFillCallbacks(args: {
  floorStateRef: React.RefObject<FloorSimState>;
  commitFloorState: (next: FloorSimState, forceDiscrete?: boolean) => void;
  setCorrectAnswersCount: React.Dispatch<React.SetStateAction<number>>;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  setShiftTipsEarned: React.Dispatch<React.SetStateAction<number>>;
  setIsWiringModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  tipMultiplier: number;
  finalizePartyOrder: (q: TicketQuestion, slotIndex: number, party: NonNullable<FloorSimState['slots'][number]['party']>) => void;
  finalizePhoneOrder: (q: TicketQuestion, call: NonNullable<FloorSimState['activePhoneCall']>) => void;
}) {
  return {
    autoFillSlot: (slotIndex: number) => {
      const slot = args.floorStateRef.current.slots[slotIndex];
      if (
        slot?.state === 'OCCUPIED' &&
        slot.party?.phase === 'READY_TO_ORDER' &&
        slot.party.orderStatus === 'WAITING_ORDER' &&
        slot.party.question
      ) {
        args.setCorrectAnswersCount((c) => c + 1);
        args.finalizePartyOrder(slot.party.question, slotIndex, slot.party);
      }
    },
    autoFillPhone: () => {
      const call = args.floorStateRef.current.activePhoneCall;
      if (call && call.stage === 'ANSWERED' && call.question) {
        args.setCorrectAnswersCount((c) => c + 1);
        args.finalizePhoneOrder(call.question, call);
      }
    },
    autoResolveOutage: () => {
      const prev = args.floorStateRef.current;
      if (!prev.electricityOutage) return;
      soundFX.playPowerRestore();
      const bonus = Math.floor(75 / 6);
      args.commitFloorState({
        ...prev,
        electricityOutage: false,
        shiftCash: (prev.shiftCash ?? 0) + bonus,
      });
      args.setScore((s) => s + bonus);
      args.setShiftTipsEarned((t) => t + Math.floor((12 * args.tipMultiplier) / 6));
      args.setIsWiringModalOpen(false);
    },
  };
}

/** Creates `PartyFactoryContext` backed by campaign progress refs. */
export function buildCampaignPartyFactoryContext(args: {
  partyCounterRef: React.RefObject<number>;
  practiceFilter: 'MIXED';
  discoveredIdsRef: React.RefObject<string[]>;
  wrongQuestionsRef: React.RefObject<TicketQuestion[]>;
  inspectorPriorityWrongIdsRef: React.RefObject<string[]>;
  onConsumeInspectorPriorityWrongId: (questionId: string) => void;
  shiftTrackerRef: PartyFactoryContext['getShiftTracker'] extends () => infer R ? React.RefObject<R> : never;
}): PartyFactoryContext {
  return {
    nextPartyNumber: () => {
      const n = args.partyCounterRef.current;
      args.partyCounterRef.current += 1;
      return n;
    },
    practiceFilter: args.practiceFilter,
    getDiscoveredWordIds: () => args.discoveredIdsRef.current,
    getWrongQuestions: () => args.wrongQuestionsRef.current,
    getInspectorPriorityWrongIds: () => args.inspectorPriorityWrongIdsRef.current,
    onConsumeInspectorPriorityWrongId: args.onConsumeInspectorPriorityWrongId,
    getShiftTracker: () => args.shiftTrackerRef.current,
  };
}

export interface BuildCampaignStagePropsArgs {
  shiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  setShiftStatus: React.Dispatch<
    React.SetStateAction<'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER'>
  >;
  showServerIntro: boolean;
  setShowServerIntro: React.Dispatch<React.SetStateAction<boolean>>;
  isTutorialOpen: boolean;
  setIsTutorialOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isPreShiftTutorial: boolean;
  setIsPreShiftTutorial: React.Dispatch<React.SetStateAction<boolean>>;
  quizComboBurst: QuizComboBurst | null;
  shiftMistakes: ShiftMistakeRecord[];
  customSession: CustomPracticeSession | null;
  setCustomSession: React.Dispatch<React.SetStateAction<CustomPracticeSession | null>>;
  currentLevel: LevelConfig;
  setCurrentLevel: React.Dispatch<React.SetStateAction<LevelConfig>>;
  selectedDifficulty: StarDifficulty;
  progress: PlayerProgressState;
  campaignRoomSize: FloorRoomSize;
  campaignCustomizationExtra?: RoomCustomizationExtra | null;
  isMobileViewport: boolean;
  playtest: ReturnType<typeof usePlaytestShiftSettings>;
  shiftMeta: ReturnType<typeof useShiftCurriculumMeta>;
  liveMeta: ReturnType<typeof useShiftLiveMeta>;
  floorCtrl: ReturnType<typeof useShiftFloorController>;
  ticketCtrl: ReturnType<typeof useOrderTicketController>;
  audio: ReturnType<typeof useShiftAudioLoops>;
  lifecycle: ReturnType<typeof useShiftLifecycle>;
  capturedAlmanacItems: VocabItem[];
  customersServed: number;
  dailyTotalParties: number;
  score: number;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  shiftTipsEarned: number;
  setShiftTipsEarned: React.Dispatch<React.SetStateAction<number>>;
  combo: number;
  maxCombo: number;
  sessionNewWordsCount: number;
  correctAnswersCount: number;
  wrongAnswersCount: number;
  setProgress?: React.Dispatch<React.SetStateAction<PlayerProgressState>>;
  shiftObjective?: ShiftObjectiveState | null;
  gameOverReason?: 'ANGRY_GUESTS' | 'OBJECTIVE_FAILED';
  calmBellCount?: number;
  calmBellUsedThisShift?: boolean;
  onUseCalmBell?: () => void;
  isPracticeMode?: boolean;
  onEnablePracticeMode?: () => void;
  navigateWithTransition: (
    targetScreen: 'SERVICE_MAP' | 'STUDY_HUB' | 'MAIN_MENU',
    options?: { studyTab?: StudyHubTab; label?: string; showLoader?: boolean }
  ) => void;
}

export interface StableCampaignStageCallbacks {
  onCycleVisualMode: () => void;
  onAdvanceServerIntro: () => void;
  onCloseTutorial: () => void;
  onSolvedWiring: () => void;
  onCloseWiring: () => void;
  onCloseMenu: () => void;
  onOpenShiftGuide: () => void;
  onTogglePause: () => void;
  onResumeService: () => void;
  onRestartShift: () => void;
  onStartNextLevel: (nextLvl: LevelConfig) => void;
  onNavigateToServiceMap: () => void;
  onNavigateToStudyHub: (tab: StudyHubTab, label: string) => void;
  onNavigateToMainMenu: () => void;
  onTogglePlaytestBarOpen: () => void;
  onTogglePlaytestInfPatience: () => void;
  onTogglePlaytestAutoFill: () => void;
  onTogglePlaytestSpeed: () => void;
  onTogglePlaytestAllUpgrades: () => void;
}

/**
 * Returns ref-backed stable callback identities for `PlayingShiftStage` so `React.memo`
 * on `ShiftHudConsole`, `OrderTicketDrawer`, `ShiftOverlays`, and `World1HybridSvgOverlay`
 * is never broken by freshly allocated inline arrow functions on every controller render.
 */
export function useStableCampaignStageCallbacks(
  args: BuildCampaignStagePropsArgs
): StableCampaignStageCallbacks {
  const argsRef = useRef(args);
  argsRef.current = args;

  return useMemo<StableCampaignStageCallbacks>(
    () => ({
      onCycleVisualMode: () => {
        const a = argsRef.current;
        a.playtest.handleCycleVisualMode(a.shiftMeta.effectiveLevelConfig.sector >= 2);
      },
      onAdvanceServerIntro: () => {
        const a = argsRef.current;
        a.setShowServerIntro(false);
        if (a.shiftMeta.shiftHasNewMaterial) {
          a.setIsPreShiftTutorial(true);
          a.setIsTutorialOpen(true);
        }
      },
      onCloseTutorial: () => argsRef.current.setIsTutorialOpen(false),
      onSolvedWiring: () => {
        const a = argsRef.current;
        soundFX.playPowerRestore();
        const prev = a.floorCtrl.floorStateRef.current;
        const bonus = Math.floor(75 / 6);
        a.floorCtrl.commitFloorState({
          ...prev,
          electricityOutage: false,
          shiftCash: (prev.shiftCash ?? 0) + bonus,
        });
        a.setScore((s) => s + bonus);
        a.setShiftTipsEarned(
          (t) => t + Math.floor((12 * a.shiftMeta.upgradeEffects.tipMultiplier) / 6)
        );
        a.floorCtrl.setIsWiringModalOpen(false);
      },
      onCloseWiring: () => argsRef.current.floorCtrl.setIsWiringModalOpen(false),
      onCloseMenu: () => {
        const a = argsRef.current;
        soundFX.playMenuClose();
        a.floorCtrl.setSelectedSlotIndex(null);
        a.floorCtrl.setIsPhoneMenuOpen(false);
      },
      onOpenShiftGuide: () => {
        const a = argsRef.current;
        soundFX.playMenuOpen();
        a.setIsPreShiftTutorial(false);
        a.setIsTutorialOpen(true);
      },
      onTogglePause: () =>
        argsRef.current.setShiftStatus((prev) => (prev === 'PLAYING' ? 'PAUSED' : 'PLAYING')),
      onResumeService: () => {
        soundFX.playUiClick();
        argsRef.current.setShiftStatus('PLAYING');
      },
      onRestartShift: () => {
        const a = argsRef.current;
        a.lifecycle.startNewShift(a.currentLevel, a.customSession, a.selectedDifficulty, {
          showEntryIntro: false,
          withTransition: false,
        });
      },
      onStartNextLevel: (nextLvl) => {
        const a = argsRef.current;
        a.setCustomSession(null);
        a.setCurrentLevel(nextLvl);
        a.lifecycle.startNewShift(nextLvl, null, a.selectedDifficulty, {
          showEntryIntro: true,
          withTransition: true,
          transitionLabel: `Opening Shift ${nextLvl.levelNumber}...`,
        });
      },
      onNavigateToServiceMap: () =>
        argsRef.current.navigateWithTransition('SERVICE_MAP', { label: 'Opening Service Map...' }),
      onNavigateToStudyHub: (tab, label) =>
        argsRef.current.navigateWithTransition('STUDY_HUB', { studyTab: tab, label }),
      onNavigateToMainMenu: () =>
        argsRef.current.navigateWithTransition('MAIN_MENU', { label: 'Returning to Main Menu...' }),
      onTogglePlaytestBarOpen: () =>
        argsRef.current.playtest.setPlaytestBarOpen((v) => !v),
      onTogglePlaytestInfPatience: () =>
        argsRef.current.playtest.setPlaytestInfPatience((v) => !v),
      onTogglePlaytestAutoFill: () =>
        argsRef.current.playtest.setPlaytestAutoFill((v) => !v),
      onTogglePlaytestSpeed: () =>
        argsRef.current.playtest.setPlaytestSpeed((s) => (s === 1 ? 2 : 1)),
      onTogglePlaytestAllUpgrades: () =>
        argsRef.current.playtest.setPlaytestAllUpgrades((v) => !v),
    }),
    []
  );
}

/** Assembles `<PlayingShiftStage>` props from the campaign shift controllers. */
export function buildCampaignStageProps(
  args: BuildCampaignStagePropsArgs,
  stableCallbacks: StableCampaignStageCallbacks
): PlayingShiftStageProps {
  const {
    shiftStatus,
    showServerIntro,
    isTutorialOpen,
    isPreShiftTutorial,
    quizComboBurst,
    shiftMistakes,
    customSession,
    currentLevel,
    selectedDifficulty,
    progress,
    campaignRoomSize,
    campaignCustomizationExtra = null,
    isMobileViewport,
    playtest,
    shiftMeta,
    liveMeta,
    floorCtrl,
    ticketCtrl,
    audio,
    lifecycle,
    capturedAlmanacItems,
    customersServed,
    dailyTotalParties,
    score,
    shiftTipsEarned,
    combo,
    maxCombo,
    sessionNewWordsCount,
    correctAnswersCount,
    wrongAnswersCount,
    setProgress,
    shiftObjective = null,
    gameOverReason = 'ANGRY_GUESTS',
    calmBellCount = 0,
    calmBellUsedThisShift = false,
    onUseCalmBell,
    isPracticeMode = false,
    onEnablePracticeMode,
  } = args;

  return {
    shiftStatus,
    showServerIntro,
    isTutorialOpen,
    isPreShiftTutorial,
    isWiringModalOpen: floorCtrl.isWiringModalOpen,
    panelAnchor: floorCtrl.panelAnchor,
    levelIntroBrief: shiftMeta.levelIntroBrief,
    tutorialStep: shiftMeta.tutorialStep,
    tutorialTopic: shiftMeta.tutorialTopic,
    tutorialVocabItems: shiftMeta.tutorialVocabItems,
    shiftHasNewMaterial: shiftMeta.shiftHasNewMaterial,
    showShiftGuideNewBadge: shiftMeta.showShiftGuideNewBadge,
    quizComboBurst,
    shiftMistakes,
    customSession,
    currentLevel,
    effectiveLevelConfig: shiftMeta.effectiveLevelConfig,
    selectedDifficulty,
    progress,
    floorState: floorCtrl.floorState,
    floorSimStore: floorCtrl.floorSimStore,
    drinkCooldownSec: shiftMeta.upgradeEffects.drinkCooldownSec,
    currentFloorDiff: shiftMeta.currentFloorDiff,
    isMobileViewport,
    roomSize: campaignRoomSize,
    customizationExtra: campaignCustomizationExtra,
    customizationRev: campaignCustomizationExtra ? currentLevel.levelNumber : 0,
    visualStyle: playtest.visualStyle,
    onToggleVisualStyle: playtest.handleToggleVisualStyle,
    onCycleVisualMode: stableCallbacks.onCycleVisualMode,
    experimentalWorldMode: playtest.experimentalWorldMode,
    onToggleExperimentalWorldMode: playtest.handleToggleExperimentalWorldMode,
    hasDrinkCooler: shiftMeta.hasDrinkCooler,
    coolerCooldownProgress: liveMeta.coolerCooldownProgress,
    hasPodium: shiftMeta.hasPodium,
    podiumCooldownProgress: liveMeta.podiumCooldownProgress,
    hasDessertStand: shiftMeta.hasDessertStand,
    hasTapasStand: shiftMeta.hasTapasStand,
    hasVinylPlayer: shiftMeta.hasVinylPlayer,
    hasElectricityPanel: shiftMeta.hasElectricityPanel,
    hasPhoneOrders: shiftMeta.hasPhoneOrders,
    onAdvanceServerIntro: stableCallbacks.onAdvanceServerIntro,
    onCloseTutorial: stableCallbacks.onCloseTutorial,
    onSolvedWiring: stableCallbacks.onSolvedWiring,
    onCloseWiring: stableCallbacks.onCloseWiring,
    capturedAlmanacItems,
    customersServed,
    dailyTotalParties,
    score,
    shiftTipsEarned,
    combo,
    maxCombo,
    sessionNewWordsCount,
    correctAnswersCount,
    wrongAnswersCount,
    goalScore: shiftMeta.shiftProfile.goalScore,
    expertScore: shiftMeta.shiftProfile.expertScore,
    isExpertAchieved: shiftMeta.isExpertAchieved,
    expertProgressPct: shiftMeta.expertProgressPct,
    customReturnTab: shiftMeta.customReturnTab,
    customReturnLabel: shiftMeta.customReturnLabel,
    musicVolume: audio.musicVolume,
    sfxVolume: audio.sfxVolume,
    isMusicMuted: audio.isMusicMuted,
    isSfxMuted: audio.isSfxMuted,
    currentOst: audio.currentOst,
    onToggleMusicMute: audio.toggleMusicMute,
    onToggleSfxMute: audio.toggleSfxMute,
    onChangeMusicVolume: audio.handleChangeMusicVolume,
    onChangeSfxVolume: audio.handleChangeSfxVolume,
    isMenuOpen: floorCtrl.isMenuOpen,
    isPenaltyLocked: ticketCtrl.isPenaltyLocked,
    activeTicketQuestion: floorCtrl.activeTicketQuestion,
    activeMenuSource: floorCtrl.activeMenuSource,
    activeParty: floorCtrl.activeParty,
    feedbackBanner: ticketCtrl.feedbackBanner,
    currentShiftNewWordIds: shiftMeta.currentShiftNewWordIds,
    suppressedHintWordIds: liveMeta.suppressedHintWordIds,
    disableInlineHints: liveMeta.disableInlineHints,
    disableEnglishPromptHints: liveMeta.disableEnglishPromptHints,
    isAlmanacDrill: liveMeta.isAlmanacDrill,
    hideNounGenderHints: liveMeta.hideNounGenderHints,
    activeBlankIdx: ticketCtrl.activeBlankIdx,
    filledBlanks: ticketCtrl.filledBlanks,
    draftResetNonce: ticketCtrl.draftResetNonce,
    clozeRefocusNonce: ticketCtrl.clozeRefocusNonce,
    onCloseMenu: stableCallbacks.onCloseMenu,
    onRevealWrongAnswer: ticketCtrl.handleRevealWrongAnswer,
    onConfirmCluelessReveal: ticketCtrl.handleCluelessReveal,
    onAnswerSubmit: ticketCtrl.handleAnswerSubmit,
    onOpenShiftGuide: stableCallbacks.onOpenShiftGuide,
    onTogglePause: stableCallbacks.onTogglePause,
    onResumeService: stableCallbacks.onResumeService,
    onRestartShift: stableCallbacks.onRestartShift,
    onStartNextLevel: stableCallbacks.onStartNextLevel,
    onNavigateToServiceMap: stableCallbacks.onNavigateToServiceMap,
    onNavigateToStudyHub: stableCallbacks.onNavigateToStudyHub,
    onNavigateToMainMenu: stableCallbacks.onNavigateToMainMenu,
    onUpdateProgress: setProgress,
    shiftObjective,
    gameOverReason,
    calmBellCount,
    calmBellUsedThisShift,
    onUseCalmBell,
    isPracticeMode,
    onEnablePracticeMode,
    playtestMode: playtest.playtestMode,
    playtestBarOpen: playtest.playtestBarOpen,
    onTogglePlaytestBarOpen: stableCallbacks.onTogglePlaytestBarOpen,
    playtestInfPatience: playtest.playtestInfPatience,
    onTogglePlaytestInfPatience: stableCallbacks.onTogglePlaytestInfPatience,
    playtestAutoFill: playtest.playtestAutoFill,
    onTogglePlaytestAutoFill: stableCallbacks.onTogglePlaytestAutoFill,
    playtestSpeed: playtest.playtestSpeed,
    onTogglePlaytestSpeed: stableCallbacks.onTogglePlaytestSpeed,
    playtestAllUpgrades: playtest.playtestAllUpgrades,
    onTogglePlaytestAllUpgrades: stableCallbacks.onTogglePlaytestAllUpgrades,
    forceAllInLevelUpgrades: playtest.playtestMode && playtest.playtestAllUpgrades,
    onPlaytestSpawnGuest: lifecycle.handlePlaytestSpawnGuest,
    onPlaytestFastCook: lifecycle.handlePlaytestFastCook,
    onPlaytestBusAll: lifecycle.handlePlaytestBusAll,
    onPlaytestToggleOutage: lifecycle.handlePlaytestToggleOutage,
    onPlaytestWinShift: lifecycle.handlePlaytestWinShift,
  };
}
