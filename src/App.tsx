/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { CAMPAIGN_LEVELS } from './data/curriculum';
import { ShiftSessionTracker } from './engine/shiftSession';
import { createSeededRng } from './engine/tableProgression';
import { getCampaignRoomSizeForLevel } from './engine/worldMechanics';
import { PendingPartySpec } from './engine/floorSimHelpers';
import {
  PartyFactoryContext,
  buildIncomingPhoneCallEntity,
  buildWaitingPartyEntity,
} from './engine/shiftInitialization';
import { useShiftFloorController } from './hooks/useShiftFloorController';
import { useOrderTicketController } from './hooks/useOrderTicketController';
import { useShiftAudioLoops } from './hooks/useShiftAudioLoops';
import { usePlaytestShiftSettings } from './hooks/usePlaytestShiftSettings';
import { useScreenTransition } from './hooks/useScreenTransition';
import { useShiftLifecycle } from './hooks/useShiftLifecycle';
import { useShiftCurriculumMeta, useShiftLiveMeta } from './hooks/useShiftCurriculumMeta';
import {
  loadProgressState,
  addDiscoveredWords,
  purchaseUpgrade,
  setUpgradeActiveLevel,
  spendTips,
  recordWrongQuestion,
  recordInspectorPriorityWrongQuestion,
  consumeInspectorPriorityWrongId,
  removeWrongQuestion,
} from './utils/progressStorage';
import {
  ActivePhoneCall,
  BistroUpgradeId,
  CustomPracticeSession,
  CustomerParty,
  GameScreen,
  LevelConfig,
  PlayerProgressState,
  PracticeFilterMode,
  QuizComboBurst,
  ShiftMistakeRecord,
  StarDifficulty,
  StudyHubTab,
  TicketQuestion,
  VocabItem,
} from './types/game';
import { AppNonShiftScreens } from './components/AppNonShiftScreens';
import { ScreenTransitionOverlay } from './components/ScreenTransitionOverlay';
import { PlayingShiftStage } from './components/PlayingShiftStage';
import { useIsMobileViewport, useTransientScrollListener } from './utils/mobileViewport';
import { soundFX } from './utils/sound';

export default function App() {
  useTransientScrollListener();
  const isMobileViewport = useIsMobileViewport();
  const isMobileViewportRef = useRef<boolean>(isMobileViewport);
  useEffect(() => {
    isMobileViewportRef.current = isMobileViewport;
  }, [isMobileViewport]);

  const [progress, setProgress] = useState<PlayerProgressState>(() => loadProgressState());
  const [screen, setScreen] = useState<GameScreen>('MAIN_MENU');
  const [studyHubTab, setStudyHubTab] = useState<StudyHubTab>('SHOP');
  const playtest = usePlaytestShiftSettings();

  const [currentLevel, setCurrentLevel] = useState<LevelConfig>(() => {
    const idx = Math.min(CAMPAIGN_LEVELS.length - 1, Math.max(0, progress.lastShiftNumber - 1));
    return CAMPAIGN_LEVELS[idx];
  });
  const [selectedDifficulty, setSelectedDifficulty] = useState<StarDifficulty>(
    progress.preferredDifficulty
  );
  const [activeHeartIntervalSec, setActiveHeartIntervalSec] = useState<number>(18);
  const [customSession, setCustomSession] = useState<CustomPracticeSession | null>(null);

  const [shiftStatus, setShiftStatus] = useState<'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER'>(
    'PLAYING'
  );
  const [showServerIntro, setShowServerIntro] = useState<boolean>(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState<boolean>(false);
  const [isPreShiftTutorial, setIsPreShiftTutorial] = useState<boolean>(true);
  const [hasViewedShiftGuide, setHasViewedShiftGuide] = useState<boolean>(false);

  const [capturedAlmanacItems, setCapturedAlmanacItems] = useState<VocabItem[]>([]);
  const [sessionNewWordsCount, setSessionNewWordsCount] = useState<number>(0);
  const [customersServed, setCustomersServed] = useState<number>(0);
  const [dailyTotalParties, setDailyTotalParties] = useState<number>(8);
  const [score, setScore] = useState<number>(0);
  const [shiftTipsEarned, setShiftTipsEarned] = useState<number>(0);
  const [combo, setCombo] = useState<number>(1);
  const [maxCombo, setMaxCombo] = useState<number>(1);
  const [correctAnswersCount, setCorrectAnswersCount] = useState<number>(0);
  const [wrongAnswersCount, setWrongAnswersCount] = useState<number>(0);
  const [shiftMistakes, setShiftMistakes] = useState<ShiftMistakeRecord[]>([]);
  const [quizComboBurst, setQuizComboBurst] = useState<QuizComboBurst | null>(null);
  const [practiceFilter] = useState<PracticeFilterMode>('MIXED');

  const partyCounterRef = useRef<number>(1);
  const rngRef = useRef<() => number>(createSeededRng(101));
  const prevAngryCountRef = useRef<number>(0);
  const discoveredIdsRef = useRef<string[]>(progress.discoveredWordIds);
  const wrongQuestionsRef = useRef<TicketQuestion[]>(progress.wrongQuestions);
  const inspectorPriorityWrongIdsRef = useRef<string[]>(progress.inspectorPriorityWrongIds || []);
  const captureTimeoutRef = useRef<number | null>(null);
  const comboBurstTimerRef = useRef<number | null>(null);
  const comboBurstSeqRef = useRef<number>(1);
  const shiftTrackerRef = useRef<ShiftSessionTracker | null>(null);
  const victoryRecordedRef = useRef<boolean>(false);
  const scoreRef = useRef<number>(0);
  const tipsEarnedRef = useRef<number>(0);

  useEffect(() => { scoreRef.current = score; }, [score]);
  useEffect(() => { tipsEarnedRef.current = shiftTipsEarned; }, [shiftTipsEarned]);
  useEffect(() => { discoveredIdsRef.current = progress.discoveredWordIds; }, [progress.discoveredWordIds]);
  useEffect(() => { wrongQuestionsRef.current = progress.wrongQuestions; }, [progress.wrongQuestions]);
  useEffect(() => { inspectorPriorityWrongIdsRef.current = progress.inspectorPriorityWrongIds || []; }, [progress.inspectorPriorityWrongIds]);
  useEffect(() => { if (isTutorialOpen) setHasViewedShiftGuide(true); }, [isTutorialOpen]);
  useEffect(() => () => { if (comboBurstTimerRef.current) window.clearTimeout(comboBurstTimerRef.current); }, []);

  const handleBeforeNavigate = useCallback(() => {
    setShowServerIntro(false);
    setIsTutorialOpen(false);
  }, []);

  const {
    transitionPhase,
    transitionLabel,
    transitionShowLoader,
    runBlackTransition,
    navigateWithTransition,
  } = useScreenTransition({
    screen,
    setScreen,
    setStudyHubTab,
    onBeforeNavigate: handleBeforeNavigate,
  });

  const handleConsumeInspectorPriorityWrongId = useCallback((questionId: string) => {
    inspectorPriorityWrongIdsRef.current = inspectorPriorityWrongIdsRef.current.filter(
      (id) => id !== questionId
    );
    setProgress((prevProg) => consumeInspectorPriorityWrongId(prevProg, questionId));
  }, []);

  const partyFactoryCtx = useMemo<PartyFactoryContext>(
    () => ({
      nextPartyNumber: () => {
        const n = partyCounterRef.current;
        partyCounterRef.current += 1;
        return n;
      },
      practiceFilter,
      getDiscoveredWordIds: () => discoveredIdsRef.current,
      getWrongQuestions: () => wrongQuestionsRef.current,
      getInspectorPriorityWrongIds: () => inspectorPriorityWrongIdsRef.current,
      onConsumeInspectorPriorityWrongId: handleConsumeInspectorPriorityWrongId,
      getShiftTracker: () => shiftTrackerRef.current,
    }),
    [practiceFilter, handleConsumeInspectorPriorityWrongId]
  );

  const createWaitingParty = useCallback(
    (
      spec: PendingPartySpec,
      levelToUse: LevelConfig,
      sessionToUse: CustomPracticeSession | null,
      heartIntervalSec: number,
      rng: () => number
    ): CustomerParty =>
      buildWaitingPartyEntity(partyFactoryCtx, spec, levelToUse, sessionToUse, heartIntervalSec, rng),
    [partyFactoryCtx]
  );

  const createIncomingPhoneCall = useCallback(
    (levelToUse: LevelConfig, heartIntervalSec: number, rng: () => number): ActivePhoneCall =>
      buildIncomingPhoneCallEntity(partyFactoryCtx, levelToUse, heartIntervalSec, rng),
    [partyFactoryCtx]
  );

  const handleAddScore = useCallback((delta: number) => setScore((s) => s + delta), []);
  const handleAddTips = useCallback((delta: number) => setShiftTipsEarned((t) => t + delta), []);
  const handleAddServed = useCallback((delta: number) => setCustomersServed((c) => c + delta), []);
  const handleSubtractDailyParties = useCallback(
    (delta: number) => setDailyTotalParties((d) => Math.max(0, d - delta)),
    []
  );

  const autoFillSlotHandlerRef = useRef<(slotIndex: number) => void>(() => {});
  const autoFillPhoneHandlerRef = useRef<() => void>(() => {});
  const autoResolveOutageHandlerRef = useRef<() => void>(() => {});
  const handleAutoFillOrderSlot = useCallback((slotIndex: number) => autoFillSlotHandlerRef.current(slotIndex), []);
  const handleAutoFillPhoneOrder = useCallback(() => autoFillPhoneHandlerRef.current(), []);
  const handleAutoResolveOutage = useCallback(() => autoResolveOutageHandlerRef.current(), []);

  const shiftMeta = useShiftCurriculumMeta({
    progress,
    currentLevel,
    customSession,
    selectedDifficulty,
    hasViewedShiftGuide,
    score,
  });

  const campaignRoomSize = getCampaignRoomSizeForLevel(
    shiftMeta.effectiveLevelConfig.levelNumber,
    Boolean(customSession)
  );

  const floorCtrl = useShiftFloorController({
    roomSize: campaignRoomSize,
    screen,
    shiftStatus,
    isTutorialOpen,
    showServerIntro,
    isMobileViewportRef,
    activeHeartIntervalSec,
    hasDrinkCooler: shiftMeta.hasDrinkCooler,
    hasPodium: shiftMeta.hasPodium,
    hasDessertStand: shiftMeta.hasDessertStand,
    hasTapasStand: shiftMeta.hasTapasStand,
    hasVinylPlayer: shiftMeta.hasVinylPlayer,
    hasElectricityPanel: shiftMeta.hasElectricityPanel,
    hasPhoneOrders: shiftMeta.hasPhoneOrders,
    upgradeEffects: shiftMeta.upgradeEffects,
    effectiveLevelConfig: shiftMeta.effectiveLevelConfig,
    customSession,
    selectedDifficulty,
    spawnIntervalMs: shiftMeta.shiftProfile.spawnIntervalMs,
    rngRef,
    createWaitingParty,
    createIncomingPhoneCall,
    onAddScore: handleAddScore,
    onAddTips: handleAddTips,
    onAddServed: handleAddServed,
    onSubtractDailyParties: handleSubtractDailyParties,
    infinitePatience: playtest.playtestMode && playtest.playtestInfPatience,
    simSpeedMultiplier: playtest.playtestMode ? playtest.playtestSpeed : 1,
    autoFillOrders: playtest.playtestMode && playtest.playtestAutoFill,
    onAutoFillOrderSlot: handleAutoFillOrderSlot,
    onAutoFillPhoneOrder: handleAutoFillPhoneOrder,
    onAutoResolveOutage: handleAutoResolveOutage,
    compactTableFront: playtest.visualStyle === 'THREE_D',
  });

  const { floorState, floorStateRef, commitFloorState } = floorCtrl;

  const liveMeta = useShiftLiveMeta({
    customSession,
    hasDrinkCooler: shiftMeta.hasDrinkCooler,
    drinkCooldownSec: shiftMeta.upgradeEffects.drinkCooldownSec,
    coolerReady: floorState.coolerReady,
    coolerCooldownSec: floorState.coolerCooldownSec,
    hasPodium: shiftMeta.hasPodium,
    podiumReady: floorState.podiumReady,
    podiumCooldownSec: floorState.podiumCooldownSec,
    activeTicketQuestion: floorCtrl.activeTicketQuestion,
  });

  const audio = useShiftAudioLoops({
    screen,
    shiftStatus,
    showServerIntro,
    isTutorialOpen,
    isChefCooking: floorState.chef.state === 'COOKING',
    electricityOutage: floorState.electricityOutage,
    hasActiveStylistDecorating: floorState.slots.some((slot) => (slot.decorSetupTimerSec ?? 0) > 0),
  });

  const handleWordsCaptured = useCallback((newIds: string[], newlyFound: VocabItem[]) => {
    setProgress((prev) => addDiscoveredWords(prev, newIds));
    setSessionNewWordsCount((prev) => prev + newlyFound.length);
    setCapturedAlmanacItems(newlyFound);
    if (captureTimeoutRef.current) window.clearTimeout(captureTimeoutRef.current);
    captureTimeoutRef.current = window.setTimeout(() => setCapturedAlmanacItems([]), 2200);
  }, []);

  const handleRecordWrong = useCallback((q: TicketQuestion) => setProgress((p) => recordWrongQuestion(p, q)), []);
  const handleRecordInspectorPriorityWrong = useCallback(
    (q: TicketQuestion) => setProgress((p) => recordInspectorPriorityWrongQuestion(p, q)),
    []
  );
  const handleSpendTips = useCallback((amt: number) => setProgress((p) => spendTips(p, amt)), []);
  const handleRemoveWrong = useCallback((id: string) => setProgress((p) => removeWrongQuestion(p, id)), []);
  const handleRecordShiftMistake = useCallback(
    (mistake: ShiftMistakeRecord) => setShiftMistakes((prev) => [...prev, mistake]),
    []
  );
  const handleTriggerComboBurst = useCallback((comboCount: number) => {
    comboBurstSeqRef.current += 1;
    const burstId = comboBurstSeqRef.current;
    setQuizComboBurst({ id: burstId, count: comboCount, active: true });
    if (comboBurstTimerRef.current) window.clearTimeout(comboBurstTimerRef.current);
    comboBurstTimerRef.current = window.setTimeout(() => {
      setQuizComboBurst((prev) => (prev && prev.id === burstId ? null : prev));
    }, 1850);
  }, []);

  const ticketCtrl = useOrderTicketController({
    roomSize: campaignRoomSize,
    screen,
    shiftStatus,
    setShiftStatus,
    showServerIntro,
    setShowServerIntro,
    isTutorialOpen,
    setIsTutorialOpen,
    isPreShiftTutorial,
    setIsPreShiftTutorial,
    shiftHasNewMaterial: shiftMeta.shiftHasNewMaterial,
    combo,
    setCombo,
    setMaxCombo,
    setScore,
    scoreRef,
    setCorrectAnswersCount,
    setWrongAnswersCount,
    cookDurationSec: shiftMeta.upgradeEffects.cookDurationSec,
    floorStateRef,
    commitFloorState,
    activeMenuSource: floorCtrl.activeMenuSource,
    selectedSlotIndex: floorCtrl.selectedSlotIndex,
    setSelectedSlotIndex: floorCtrl.setSelectedSlotIndex,
    isPhoneMenuOpen: floorCtrl.isPhoneMenuOpen,
    setIsPhoneMenuOpen: floorCtrl.setIsPhoneMenuOpen,
    activeSlot: floorCtrl.activeSlot,
    activeParty: floorCtrl.activeParty,
    activePhoneCall: floorState.activePhoneCall,
    activeTicketQuestion: floorCtrl.activeTicketQuestion,
    isMenuOpen: floorCtrl.isMenuOpen,
    discoveredIdsRef,
    tipsBalance: progress.tips,
    onSpendTips: handleSpendTips,
    onAddDiscoveredWords: handleWordsCaptured,
    onRecordWrongQuestion: handleRecordWrong,
    onRecordInspectorPriorityQuestion: handleRecordInspectorPriorityWrong,
    onRemoveWrongQuestion: handleRemoveWrong,
    onRecordShiftMistake: handleRecordShiftMistake,
    onTriggerComboBurst: handleTriggerComboBurst,
  });

  // Wire Playtest auto-fill handlers
  autoFillSlotHandlerRef.current = (slotIndex: number) => {
    const slot = floorStateRef.current.slots[slotIndex];
    if (
      slot?.state === 'OCCUPIED' &&
      slot.party?.phase === 'READY_TO_ORDER' &&
      slot.party.orderStatus === 'WAITING_ORDER' &&
      slot.party.question
    ) {
      setCorrectAnswersCount((c) => c + 1);
      ticketCtrl.finalizePartyOrder(slot.party.question, slotIndex, slot.party);
    }
  };
  autoFillPhoneHandlerRef.current = () => {
    const call = floorStateRef.current.activePhoneCall;
    if (call && call.stage === 'ANSWERED' && call.question) {
      setCorrectAnswersCount((c) => c + 1);
      ticketCtrl.finalizePhoneOrder(call.question, call);
    }
  };
  autoResolveOutageHandlerRef.current = () => {
    const prev = floorStateRef.current;
    if (!prev.electricityOutage) return;
    soundFX.playPowerRestore();
    commitFloorState({ ...prev, electricityOutage: false });
    setScore((s) => s + Math.floor(75 / 6));
    setShiftTipsEarned((t) => t + Math.floor((12 * shiftMeta.upgradeEffects.tipMultiplier) / 6));
    floorCtrl.setIsWiringModalOpen(false);
  };

  const lifecycle = useShiftLifecycle({
    screen,
    setScreen,
    shiftStatus,
    setShiftStatus,
    currentLevel,
    effectiveLevelConfig: shiftMeta.effectiveLevelConfig,
    customSession,
    selectedDifficulty,
    setSelectedDifficulty,
    activeHeartIntervalSec,
    setActiveHeartIntervalSec,
    progress,
    setProgress,
    playtestMode: playtest.playtestMode,
    expertScore: shiftMeta.shiftProfile.expertScore,
    floorState,
    floorStateRef,
    commitFloorState,
    selectedSlotIndex: floorCtrl.selectedSlotIndex,
    setSelectedSlotIndex: floorCtrl.setSelectedSlotIndex,
    isPhoneMenuOpen: floorCtrl.isPhoneMenuOpen,
    setIsPhoneMenuOpen: floorCtrl.setIsPhoneMenuOpen,
    resetFloorSelectionForNewShift: floorCtrl.resetFloorSelectionForNewShift,
    resetTicketInputState: ticketCtrl.resetTicketInputState,
    partyFactoryCtx,
    createWaitingParty,
    partyCounterRef,
    prevAngryCountRef,
    victoryRecordedRef,
    rngRef,
    shiftTrackerRef,
    scoreRef,
    tipsEarnedRef,
    setCapturedAlmanacItems,
    setSessionNewWordsCount,
    setCustomersServed,
    setDailyTotalParties,
    setScore,
    setShiftTipsEarned,
    setCombo,
    setMaxCombo,
    setCorrectAnswersCount,
    setWrongAnswersCount,
    setShowServerIntro,
    setIsPreShiftTutorial,
    setIsTutorialOpen,
    setHasViewedShiftGuide,
    setShiftMistakes,
    setQuizComboBurst,
    setCurrentOst: audio.setCurrentOst,
    runBlackTransition,
  });

  const handlePurchaseUpgrade = (upgradeId: BistroUpgradeId) =>
    setProgress((prev) => purchaseUpgrade(prev, upgradeId));
  const handleSetActiveUpgradeLevel = (upgradeId: BistroUpgradeId, level: number) =>
    setProgress((prev) => setUpgradeActiveLevel(prev, upgradeId, level));

  return (
    <>
      {screen !== 'PLAYING' ? (
        <AppNonShiftScreens
          screen={screen}
          progress={progress}
          setProgress={setProgress}
          currentLevel={currentLevel}
          setCurrentLevel={setCurrentLevel}
          selectedDifficulty={selectedDifficulty}
          setSelectedDifficulty={setSelectedDifficulty}
          setCustomSession={setCustomSession}
          studyHubTab={studyHubTab}
          setStudyHubTab={setStudyHubTab}
          onPurchaseUpgrade={handlePurchaseUpgrade}
          onSetActiveUpgradeLevel={handleSetActiveUpgradeLevel}
          startNewShift={lifecycle.startNewShift}
          navigateWithTransition={navigateWithTransition}
          audio={audio}
          playtest={playtest}
        />
      ) : (
        <PlayingShiftStage
          shiftStatus={shiftStatus}
          showServerIntro={showServerIntro}
          isTutorialOpen={isTutorialOpen}
          isPreShiftTutorial={isPreShiftTutorial}
          isWiringModalOpen={floorCtrl.isWiringModalOpen}
          panelAnchor={floorCtrl.panelAnchor}
          setPanelAnchor={floorCtrl.setPanelAnchor}
          levelIntroBrief={shiftMeta.levelIntroBrief}
          tutorialStep={shiftMeta.tutorialStep}
          tutorialTopic={shiftMeta.tutorialTopic}
          tutorialVocabItems={shiftMeta.tutorialVocabItems}
          shiftHasNewMaterial={shiftMeta.shiftHasNewMaterial}
          showShiftGuideNewBadge={shiftMeta.showShiftGuideNewBadge}
          quizComboBurst={quizComboBurst}
          shiftMistakes={shiftMistakes}
          customSession={customSession}
          currentLevel={currentLevel}
          effectiveLevelConfig={shiftMeta.effectiveLevelConfig}
          selectedDifficulty={selectedDifficulty}
          progress={progress}
          floorState={floorState}
          currentFloorDiff={shiftMeta.currentFloorDiff}
          isMobileViewport={isMobileViewport}
          roomSize={campaignRoomSize}
          visualStyle={playtest.visualStyle}
          onToggleVisualStyle={playtest.handleToggleVisualStyle}
          selectedSlotIndex={floorCtrl.selectedSlotIndex}
          selectedTrayId={floorCtrl.selectedTrayId}
          isDrinkArmed={floorCtrl.isDrinkArmed}
          isDessertArmed={floorCtrl.isDessertArmed}
          isTapasArmed={floorCtrl.isTapasArmed}
          isStylistArmed={floorCtrl.isStylistArmed}
          hasDrinkCooler={shiftMeta.hasDrinkCooler}
          coolerCooldownProgress={liveMeta.coolerCooldownProgress}
          hasPodium={shiftMeta.hasPodium}
          podiumCooldownProgress={liveMeta.podiumCooldownProgress}
          hasDessertStand={shiftMeta.hasDessertStand}
          hasTapasStand={shiftMeta.hasTapasStand}
          hasVinylPlayer={shiftMeta.hasVinylPlayer}
          hasElectricityPanel={shiftMeta.hasElectricityPanel}
          hasPhoneOrders={shiftMeta.hasPhoneOrders}
          onSelectReadyTray={floorCtrl.handleSelectReadyTray}
          onClickPassSlot={floorCtrl.handleClickPassSlot}
          onToggleDrinkArmed={() => { soundFX.playUiClick(); floorCtrl.setIsDrinkArmed((prev) => !prev); }}
          onClickCoolerStation={floorCtrl.handleClickCoolerStation}
          onSeatPartyImmediate={floorCtrl.handleSeatPartyImmediate}
          onClickTable={floorCtrl.handleClickTable}
          onClickFloor={floorCtrl.handleClickFloor}
          onDragServeTray={floorCtrl.handleDragServeTray}
          onGiveDrink={floorCtrl.handleGiveDrink}
          onUsePodium={floorCtrl.handleUsePodium}
          onToggleDessertArmed={() => { soundFX.playUiClick(); floorCtrl.setIsDessertArmed((prev) => !prev); }}
          onClickDessertStation={floorCtrl.handleClickDessertStation}
          onGiveDessert={floorCtrl.handleGiveDessert}
          onToggleTapasArmed={() => { soundFX.playUiClick(); floorCtrl.setIsTapasArmed((prev) => !prev); }}
          onClickTapasStation={floorCtrl.handleClickTapasStation}
          onGiveTapas={floorCtrl.handleGiveTapas}
          onUseVinyl={floorCtrl.handleUseVinyl}
          onToggleStylistArmed={() => { soundFX.playUiClick(); floorCtrl.setIsStylistArmed((prev) => !prev); }}
          onAssignStylist={floorCtrl.handleAssignStylist}
          onClickElectricityPanel={floorCtrl.handleClickElectricityPanel}
          onClickPhone={floorCtrl.handleClickPhone}
          onClickPackagingTable={floorCtrl.handleClickPackagingTable}
          onDragServePackaging={floorCtrl.handleDragServePackaging}
          onUseAwning={floorCtrl.handleUseAwning}
          onSkipStartingPeriod={() => {
            const prev = floorStateRef.current;
            if (prev.startingPeriodSec <= 0) return;
            soundFX.playUiClick();
            commitFloorState({ ...prev, startingPeriodSec: 0.001 });
          }}
          onAdvanceServerIntro={() => {
            setShowServerIntro(false);
            if (shiftMeta.shiftHasNewMaterial) {
              setIsPreShiftTutorial(true);
              setIsTutorialOpen(true);
            }
          }}
          onCloseTutorial={() => setIsTutorialOpen(false)}
          onSolvedWiring={() => {
            soundFX.playPowerRestore();
            const prev = floorStateRef.current;
            commitFloorState({ ...prev, electricityOutage: false });
            setScore((s) => s + Math.floor(75 / 6));
            setShiftTipsEarned((t) => t + Math.floor((12 * shiftMeta.upgradeEffects.tipMultiplier) / 6));
            floorCtrl.setIsWiringModalOpen(false);
          }}
          onCloseWiring={() => floorCtrl.setIsWiringModalOpen(false)}
          capturedAlmanacItems={capturedAlmanacItems}
          customersServed={customersServed}
          dailyTotalParties={dailyTotalParties}
          score={score}
          shiftTipsEarned={shiftTipsEarned}
          combo={combo}
          maxCombo={maxCombo}
          sessionNewWordsCount={sessionNewWordsCount}
          correctAnswersCount={correctAnswersCount}
          wrongAnswersCount={wrongAnswersCount}
          goalScore={shiftMeta.shiftProfile.goalScore}
          expertScore={shiftMeta.shiftProfile.expertScore}
          isExpertAchieved={shiftMeta.isExpertAchieved}
          expertProgressPct={shiftMeta.expertProgressPct}
          customReturnTab={shiftMeta.customReturnTab}
          customReturnLabel={shiftMeta.customReturnLabel}
          musicVolume={audio.musicVolume}
          sfxVolume={audio.sfxVolume}
          isMusicMuted={audio.isMusicMuted}
          isSfxMuted={audio.isSfxMuted}
          currentOst={audio.currentOst}
          onToggleMusicMute={audio.toggleMusicMute}
          onToggleSfxMute={audio.toggleSfxMute}
          onChangeMusicVolume={audio.handleChangeMusicVolume}
          onChangeSfxVolume={audio.handleChangeSfxVolume}
          isMenuOpen={floorCtrl.isMenuOpen}
          isPenaltyLocked={ticketCtrl.isPenaltyLocked}
          activeTicketQuestion={floorCtrl.activeTicketQuestion}
          activeMenuSource={floorCtrl.activeMenuSource}
          activeParty={floorCtrl.activeParty}
          feedbackBanner={ticketCtrl.feedbackBanner}
          currentShiftNewWordIds={shiftMeta.currentShiftNewWordIds}
          suppressedHintWordIds={liveMeta.suppressedHintWordIds}
          disableInlineHints={liveMeta.disableInlineHints}
          disableEnglishPromptHints={liveMeta.disableEnglishPromptHints}
          isAlmanacDrill={liveMeta.isAlmanacDrill}
          hideNounGenderHints={liveMeta.hideNounGenderHints}
          clozeInput={ticketCtrl.clozeInput}
          setClozeInput={ticketCtrl.setClozeInput}
          clozeInputRef={ticketCtrl.clozeInputRef}
          selectedScrambleIndices={ticketCtrl.selectedScrambleIndices}
          setSelectedScrambleIndices={ticketCtrl.setSelectedScrambleIndices}
          activeBlankIdx={ticketCtrl.activeBlankIdx}
          filledBlanks={ticketCtrl.filledBlanks}
          pressedChoiceIdx={ticketCtrl.pressedChoiceIdx}
          showCluelessConfirm={ticketCtrl.showCluelessConfirm}
          setShowCluelessConfirm={ticketCtrl.setShowCluelessConfirm}
          onCloseMenu={() => {
            soundFX.playMenuClose();
            floorCtrl.setSelectedSlotIndex(null);
            floorCtrl.setIsPhoneMenuOpen(false);
          }}
          onRevealWrongAnswer={ticketCtrl.handleRevealWrongAnswer}
          onConfirmCluelessReveal={ticketCtrl.handleCluelessReveal}
          onAnswerSubmit={ticketCtrl.handleAnswerSubmit}
          onInsertAccent={ticketCtrl.handleInsertAccent}
          onOpenShiftGuide={() => {
            soundFX.playMenuOpen();
            setIsPreShiftTutorial(false);
            setIsTutorialOpen(true);
          }}
          onTogglePause={() => setShiftStatus((prev) => (prev === 'PLAYING' ? 'PAUSED' : 'PLAYING'))}
          onResumeService={() => { soundFX.playUiClick(); setShiftStatus('PLAYING'); }}
          onRestartShift={() =>
            lifecycle.startNewShift(currentLevel, customSession, selectedDifficulty, {
              showEntryIntro: false,
              withTransition: false,
            })
          }
          onStartNextLevel={(nextLvl) => {
            setCustomSession(null);
            setCurrentLevel(nextLvl);
            lifecycle.startNewShift(nextLvl, null, selectedDifficulty, {
              showEntryIntro: true,
              withTransition: true,
              transitionLabel: `Opening Shift ${nextLvl.levelNumber}...`,
            });
          }}
          onNavigateToServiceMap={() => navigateWithTransition('SERVICE_MAP', { label: 'Opening Service Map...' })}
          onNavigateToStudyHub={(tab, label) => navigateWithTransition('STUDY_HUB', { studyTab: tab, label })}
          onNavigateToMainMenu={() => navigateWithTransition('MAIN_MENU', { label: 'Returning to Main Menu...' })}
          playtestMode={playtest.playtestMode}
          playtestBarOpen={playtest.playtestBarOpen}
          onTogglePlaytestBarOpen={() => playtest.setPlaytestBarOpen((v) => !v)}
          playtestInfPatience={playtest.playtestInfPatience}
          onTogglePlaytestInfPatience={() => playtest.setPlaytestInfPatience((v) => !v)}
          playtestAutoFill={playtest.playtestAutoFill}
          onTogglePlaytestAutoFill={() => playtest.setPlaytestAutoFill((v) => !v)}
          playtestSpeed={playtest.playtestSpeed}
          onTogglePlaytestSpeed={() => playtest.setPlaytestSpeed((s) => (s === 1 ? 2 : 1))}
          playtestBlackoutBg={playtest.playtestBlackoutBg}
          onTogglePlaytestBlackoutBg={() => playtest.setPlaytestBlackoutBg((v) => !v)}
          playtestCustomBgUrl={playtest.playtestCustomBgUrl}
          onUploadPlaytestBg={playtest.handlePlaytestBgUpload}
          onClearPlaytestBg={playtest.handleClearPlaytestBg}
          onPlaytestSpawnGuest={lifecycle.handlePlaytestSpawnGuest}
          onPlaytestFastCook={lifecycle.handlePlaytestFastCook}
          onPlaytestBusAll={lifecycle.handlePlaytestBusAll}
          onPlaytestToggleOutage={lifecycle.handlePlaytestToggleOutage}
          onPlaytestWinShift={lifecycle.handlePlaytestWinShift}
        />
      )}
      <ScreenTransitionOverlay
        phase={transitionPhase}
        label={transitionLabel}
        showLoader={transitionShowLoader}
      />
    </>
  );
}
