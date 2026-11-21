/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  CAMPAIGN_LEVELS,
  CURRICULUM_STEPS,
  getDifficultyProfile,
} from './data/curriculum';
import { CURRICULUM_TOPICS } from './data/topics';
import {
  VOCAB_BY_ID,
  getVocabItemsForShift,
  extractVocabItemsFromText,
  expandSuppressedVocabIds,
} from './data/vocabCatalog';
import { ShiftSessionTracker } from './engine/shiftSession';
import { computeLevelFloorDiff, createSeededRng } from './engine/tableProgression';
import { PendingPartySpec, PODIUM_RECHARGE_SEC } from './engine/floorSimHelpers';
import { buildEffectiveLevelConfig } from './engine/shiftTicketHelpers';
import {
  PartyFactoryContext,
  buildIncomingPhoneCallEntity,
  buildWaitingPartyEntity,
} from './engine/shiftInitialization';
import { getGrammarShiftFeaturedVerbs } from './engine/verbShiftCards';
import { buildLevelIntroBrief } from './engine/levelIntroBriefs';
import { useShiftFloorController } from './hooks/useShiftFloorController';
import { useOrderTicketController } from './hooks/useOrderTicketController';
import { useShiftAudioLoops } from './hooks/useShiftAudioLoops';
import { usePlaytestShiftSettings } from './hooks/usePlaytestShiftSettings';
import { useScreenTransition } from './hooks/useScreenTransition';
import { useShiftLifecycle } from './hooks/useShiftLifecycle';
import {
  loadProgressState,
  resetProgressState,
  isWorldUnlocked,
  addDiscoveredWords,
  getUpgradeEffects,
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
  StarDifficulty,
  StepDefinition,
  StudyHubTab,
  TicketQuestion,
  TopicDefinition,
  VocabItem,
} from './types/game';
import { MainMenuView } from './components/MainMenuView';
import { ServiceMapView } from './components/ServiceMapView';
import { StudyShopHubView } from './components/StudyShopHubView';
import { WorldViewerView } from './components/WorldViewerView';
import { Diorama2DViewerView } from './components/Diorama2DViewerView';
import { Diorama3DSandboxView } from './components/Diorama3DSandboxView';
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

  const [practiceFilter] = useState<PracticeFilterMode>('MIXED');

  const partyCounterRef = useRef<number>(1);
  const rngRef = useRef<() => number>(createSeededRng(101));
  const prevAngryCountRef = useRef<number>(0);
  const discoveredIdsRef = useRef<string[]>(progress.discoveredWordIds);
  const wrongQuestionsRef = useRef<TicketQuestion[]>(progress.wrongQuestions);
  const inspectorPriorityWrongIdsRef = useRef<string[]>(
    progress.inspectorPriorityWrongIds || []
  );
  const captureTimeoutRef = useRef<number | null>(null);
  const shiftTrackerRef = useRef<ShiftSessionTracker | null>(null);
  const victoryRecordedRef = useRef<boolean>(false);
  const scoreRef = useRef<number>(0);
  const tipsEarnedRef = useRef<number>(0);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);
  useEffect(() => {
    tipsEarnedRef.current = shiftTipsEarned;
  }, [shiftTipsEarned]);
  useEffect(() => {
    discoveredIdsRef.current = progress.discoveredWordIds;
  }, [progress.discoveredWordIds]);
  useEffect(() => {
    wrongQuestionsRef.current = progress.wrongQuestions;
  }, [progress.wrongQuestions]);
  useEffect(() => {
    inspectorPriorityWrongIdsRef.current = progress.inspectorPriorityWrongIds || [];
  }, [progress.inspectorPriorityWrongIds]);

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

  const upgradeEffects = useMemo(
    () => getUpgradeEffects(progress.activeUpgrades),
    [progress.activeUpgrades]
  );

  const effectiveLevelConfig: LevelConfig = useMemo(
    () => buildEffectiveLevelConfig(currentLevel, customSession),
    [currentLevel, customSession]
  );

  const shiftProfile = useMemo(() => {
    const base = getDifficultyProfile(effectiveLevelConfig, selectedDifficulty);
    if (!customSession) return base;
    const customOrders = effectiveLevelConfig.targetOrders;
    return {
      ...base,
      targetOrders: customOrders,
      targetWeight: customOrders * 3,
      estimatedMinGuests: customOrders,
      estimatedMaxGuests: customOrders,
      goalScore: Math.floor(Math.round(customOrders * 260) / 6),
      expertScore: Math.floor(Math.round(customOrders * 430) / 6),
    };
  }, [effectiveLevelConfig, selectedDifficulty, customSession]);

  const hasDrinkCooler =
    upgradeEffects.coolerUnlockedFromStart || (!customSession && currentLevel.levelNumber >= 11);
  const currentFloorDiff = useMemo(
    () => (customSession ? null : computeLevelFloorDiff(currentLevel.levelNumber)),
    [customSession, currentLevel.levelNumber]
  );
  const hasElectricityPanel = !customSession && currentLevel.levelNumber >= 5;
  const hasPhoneOrders = !customSession && currentLevel.levelNumber >= 7;
  const hasPodium = !customSession && currentLevel.levelNumber >= 26;
  const hasVinylPlayer = !customSession && currentLevel.levelNumber >= 34;
  const hasDessertStand = !customSession && currentLevel.levelNumber >= 41;
  const hasTapasStand = !customSession && currentLevel.levelNumber >= 55;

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
      buildWaitingPartyEntity(
        partyFactoryCtx,
        spec,
        levelToUse,
        sessionToUse,
        heartIntervalSec,
        rng
      ),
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

  const handleAutoFillOrderSlot = useCallback((slotIndex: number) => {
    autoFillSlotHandlerRef.current(slotIndex);
  }, []);
  const handleAutoFillPhoneOrder = useCallback(() => {
    autoFillPhoneHandlerRef.current();
  }, []);
  const handleAutoResolveOutage = useCallback(() => {
    autoResolveOutageHandlerRef.current();
  }, []);

  const floorCtrl = useShiftFloorController({
    screen,
    shiftStatus,
    isTutorialOpen,
    showServerIntro,
    isMobileViewportRef,
    activeHeartIntervalSec,
    hasDrinkCooler,
    hasPodium,
    hasDessertStand,
    hasTapasStand,
    hasVinylPlayer,
    hasElectricityPanel,
    hasPhoneOrders,
    upgradeEffects,
    effectiveLevelConfig,
    customSession,
    selectedDifficulty,
    spawnIntervalMs: shiftProfile.spawnIntervalMs,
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
  });

  const { floorState, floorStateRef, commitFloorState } = floorCtrl;

  const hasActiveStylistDecorating = floorState.slots.some(
    (slot) => (slot.decorSetupTimerSec ?? 0) > 0
  );

  const audio = useShiftAudioLoops({
    screen,
    shiftStatus,
    showServerIntro,
    isTutorialOpen,
    isChefCooking: floorState.chef.state === 'COOKING',
    electricityOutage: floorState.electricityOutage,
    hasActiveStylistDecorating,
  });

  const tutorialStep: StepDefinition | null = customSession
    ? customSession.kind === 'RECIPE'
      ? customSession.step
      : null
    : currentLevel.primaryStep
    ? CURRICULUM_STEPS.find((s) => s.stepNumber === currentLevel.primaryStep) || null
    : null;

  const tutorialTopic: TopicDefinition | null =
    customSession?.kind === 'TOPIC' ? customSession.topic : null;

  const tutorialVocabItems: VocabItem[] = useMemo(() => {
    if (customSession?.kind === 'TOPIC') {
      return customSession.topic.vocabIds
        .map((id) => VOCAB_BY_ID[id])
        .filter((v): v is VocabItem => Boolean(v));
    }
    if (customSession?.kind === 'ALMANAC') {
      return customSession.wordIds
        .slice(0, 24)
        .map((id) => VOCAB_BY_ID[id])
        .filter((v): v is VocabItem => Boolean(v));
    }
    const baseItems =
      !customSession && currentLevel.vocabFocusShift
        ? getVocabItemsForShift(currentLevel.vocabFocusShift)
        : [];
    const featuredVerbs = tutorialStep ? getGrammarShiftFeaturedVerbs(tutorialStep) : [];
    if (featuredVerbs.length === 0) return baseItems;
    const seen = new Set(baseItems.map((item) => item.id));
    return [...baseItems, ...featuredVerbs.filter((v) => !seen.has(v.id))];
  }, [customSession, currentLevel.vocabFocusShift, tutorialStep]);

  const currentShiftNewWordIds: string[] = useMemo(() => {
    if (customSession?.kind === 'ALMANAC') return [];
    const ids = new Set<string>();
    if (!customSession) {
      const shiftNum = effectiveLevelConfig.vocabFocusShift ?? effectiveLevelConfig.levelNumber;
      for (const item of getVocabItemsForShift(shiftNum)) ids.add(item.id);
      if (effectiveLevelConfig.levelNumber !== shiftNum) {
        for (const item of getVocabItemsForShift(effectiveLevelConfig.levelNumber)) {
          ids.add(item.id);
        }
      }
    }
    for (const item of tutorialVocabItems) ids.add(item.id);
    return Array.from(ids);
  }, [customSession, effectiveLevelConfig, tutorialVocabItems]);

  const shiftHasNewMaterial =
    customSession?.kind !== 'ALMANAC' &&
    Boolean(
      tutorialStep ||
        tutorialTopic ||
        tutorialVocabItems.length > 0 ||
        (!customSession && effectiveLevelConfig.legacySteps.length > 0)
    );

  const handleWordsCaptured = useCallback((newIds: string[], newlyFound: VocabItem[]) => {
    setProgress((prev) => addDiscoveredWords(prev, newIds));
    setSessionNewWordsCount((prev) => prev + newlyFound.length);
    setCapturedAlmanacItems(newlyFound);

    if (captureTimeoutRef.current) window.clearTimeout(captureTimeoutRef.current);
    captureTimeoutRef.current = window.setTimeout(() => setCapturedAlmanacItems([]), 2200);
  }, []);

  const handleRecordWrong = useCallback((question: TicketQuestion) => {
    setProgress((prevProg) => recordWrongQuestion(prevProg, question));
  }, []);

  const handleRecordInspectorPriorityWrong = useCallback((question: TicketQuestion) => {
    setProgress((prevProg) => recordInspectorPriorityWrongQuestion(prevProg, question));
  }, []);

  const handleSpendTips = useCallback((amount: number) => {
    setProgress((prevProg) => spendTips(prevProg, amount));
  }, []);

  const handleRemoveWrong = useCallback((questionId: string) => {
    setProgress((prevProg) => removeWrongQuestion(prevProg, questionId));
  }, []);

  const ticketCtrl = useOrderTicketController({
    screen,
    shiftStatus,
    setShiftStatus,
    showServerIntro,
    setShowServerIntro,
    isTutorialOpen,
    setIsTutorialOpen,
    isPreShiftTutorial,
    setIsPreShiftTutorial,
    shiftHasNewMaterial,
    combo,
    setCombo,
    setMaxCombo,
    setScore,
    scoreRef,
    setCorrectAnswersCount,
    setWrongAnswersCount,
    cookDurationSec: upgradeEffects.cookDurationSec,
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
  });

  // Wire Playtest auto-fill handlers directly to finalizePartyOrder / finalizePhoneOrder / outage restore
  autoFillSlotHandlerRef.current = (slotIndex: number) => {
    const slot = floorStateRef.current.slots[slotIndex];
    if (
      slot?.state === 'OCCUPIED' &&
      slot.party &&
      slot.party.phase === 'READY_TO_ORDER' &&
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
    setShiftTipsEarned((t) => t + Math.floor((12 * upgradeEffects.tipMultiplier) / 6));
    floorCtrl.setIsWiringModalOpen(false);
  };

  const {
    startNewShift,
    handlePlaytestSpawnGuest,
    handlePlaytestFastCook,
    handlePlaytestBusAll,
    handlePlaytestToggleOutage,
    handlePlaytestWinShift,
  } = useShiftLifecycle({
    screen,
    setScreen,
    shiftStatus,
    setShiftStatus,
    currentLevel,
    effectiveLevelConfig,
    customSession,
    selectedDifficulty,
    setSelectedDifficulty,
    activeHeartIntervalSec,
    setActiveHeartIntervalSec,
    progress,
    setProgress,
    playtestMode: playtest.playtestMode,
    expertScore: shiftProfile.expertScore,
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
    setCurrentOst: audio.setCurrentOst,
    runBlackTransition,
  });

  const levelIntroBrief = useMemo(
    () =>
      buildLevelIntroBrief({
        level: effectiveLevelConfig,
        customSession,
        shiftVocabItems: tutorialVocabItems,
        hasTutorialGuide: shiftHasNewMaterial,
      }),
    [effectiveLevelConfig, customSession, tutorialVocabItems, shiftHasNewMaterial]
  );

  const handlePurchaseUpgrade = (upgradeId: BistroUpgradeId) => {
    setProgress((prev) => purchaseUpgrade(prev, upgradeId));
  };
  const handleSetActiveUpgradeLevel = (upgradeId: BistroUpgradeId, level: number) => {
    setProgress((prev) => setUpgradeActiveLevel(prev, upgradeId, level));
  };

  const coolerCooldownProgress = hasDrinkCooler
    ? floorState.coolerReady
      ? 100
      : Math.max(
          0,
          Math.min(
            100,
            ((upgradeEffects.drinkCooldownSec - floorState.coolerCooldownSec) /
              upgradeEffects.drinkCooldownSec) *
              100
          )
        )
    : 0;

  const podiumCooldownProgress = hasPodium
    ? floorState.podiumReady
      ? 100
      : Math.max(
          0,
          Math.min(
            100,
            ((PODIUM_RECHARGE_SEC - floorState.podiumCooldownSec) / PODIUM_RECHARGE_SEC) * 100
          )
        )
    : 0;

  const isAlmanacDrill = customSession?.kind === 'ALMANAC';
  const disableInlineHints = isAlmanacDrill;
  const isMetaEnglishPrompt = Boolean(
    floorCtrl.activeTicketQuestion &&
      /^(?:Build |Choose |What does this |Type the English|Type the Spanish article|About\s+")/i.test(
        floorCtrl.activeTicketQuestion.englishPrompt.trim()
      )
  );
  const disableEnglishPromptHints = disableInlineHints || isMetaEnglishPrompt;
  const hideNounGenderHints = Boolean(
    floorCtrl.activeTicketQuestion && [1, 2, 17, 33].includes(floorCtrl.activeTicketQuestion.stepId)
  );

  const suppressedHintWordIds: string[] = useMemo(() => {
    const q = floorCtrl.activeTicketQuestion;
    if (!q) return [];
    const ids = new Set<string>();
    for (const item of extractVocabItemsFromText(q.correctAnswer)) ids.add(item.id);
    if (q.messageBlanks) {
      for (const blank of q.messageBlanks) {
        for (const item of extractVocabItemsFromText(blank.correctAnswer)) ids.add(item.id);
      }
    }
    if (q.hideHintsOnChoices && q.choices) {
      for (const choice of q.choices) {
        for (const item of extractVocabItemsFromText(choice)) ids.add(item.id);
      }
    }
    return expandSuppressedVocabIds(ids);
  }, [floorCtrl.activeTicketQuestion]);

  const isExpertAchieved = score >= shiftProfile.expertScore;
  const expertProgressPct = Math.min(
    100,
    Math.round((score / Math.max(1, shiftProfile.expertScore)) * 100)
  );
  const customReturnTab: StudyHubTab =
    customSession?.kind === 'TOPIC'
      ? 'STEPS'
      : customSession?.kind === 'RECIPE'
      ? 'CODEX'
      : 'ALMANAC';
  const customReturnLabel =
    customSession?.kind === 'TOPIC'
      ? `${CURRICULUM_TOPICS.length} Topics`
      : customSession?.kind === 'RECIPE'
      ? 'Recipes'
      : customSession?.kind === 'ALMANAC'
      ? 'Almanac'
      : 'Service Map';

  let activeScreenView: React.ReactNode = null;

  if (screen === 'MAIN_MENU') {
    const isNextWorldLocked =
      !playtest.unlockAllLevels && !isWorldUnlocked(currentLevel.sector, progress.starsByShift);
    const playableLevel = isNextWorldLocked ? CAMPAIGN_LEVELS[0] : currentLevel;

    activeScreenView = (
      <MainMenuView
        progress={progress}
        playableLevel={playableLevel}
        selectedDifficulty={selectedDifficulty}
        onSelectDifficulty={setSelectedDifficulty}
        onStartPlayableShift={() => {
          setCustomSession(null);
          setCurrentLevel(playableLevel);
          startNewShift(playableLevel, null, selectedDifficulty, {
            showEntryIntro: true,
            withTransition: true,
            transitionLabel: `Opening Shift ${playableLevel.levelNumber}...`,
          });
        }}
        onOpenServiceMap={() =>
          navigateWithTransition('SERVICE_MAP', { label: 'Opening Service Map...', showLoader: false })
        }
        onOpenStudyHub={(tab) =>
          navigateWithTransition('STUDY_HUB', {
            studyTab: tab,
            label: tab === 'SHOP' ? 'Opening Bistro Shop...' : 'Opening Study & Shop...',
            showLoader: false,
          })
        }
        onResetProgress={() => {
          const fresh = resetProgressState();
          setProgress(fresh);
          setCurrentLevel(CAMPAIGN_LEVELS[0]);
          setSelectedDifficulty(1);
        }}
        onImportProgress={(imported) => {
          setProgress(imported);
          const targetIdx = Math.max(
            0,
            Math.min(CAMPAIGN_LEVELS.length - 1, imported.lastShiftNumber - 1)
          );
          setCurrentLevel(CAMPAIGN_LEVELS[targetIdx]);
          setSelectedDifficulty(imported.preferredDifficulty);
        }}
        isMusicMuted={audio.isMusicMuted}
        isSfxMuted={audio.isSfxMuted}
        musicVolume={audio.musicVolume}
        sfxVolume={audio.sfxVolume}
        onToggleMusicMute={audio.toggleMusicMute}
        onToggleSfxMute={audio.toggleSfxMute}
        onChangeMusicVolume={audio.handleChangeMusicVolume}
        onChangeSfxVolume={audio.handleChangeSfxVolume}
        unlockAllLevels={playtest.unlockAllLevels}
        onToggleUnlockAll={playtest.handleToggleUnlockAll}
        playtestMode={playtest.playtestMode}
        onTogglePlaytestMode={playtest.handleTogglePlaytestMode}
        onLaunchPlaytestShift={() => {
          playtest.enablePlaytestMode();
          setCustomSession(null);
          setCurrentLevel(playableLevel);
          startNewShift(playableLevel, null, selectedDifficulty, {
            showEntryIntro: false,
            withTransition: true,
            transitionLabel: `Playtesting Shift ${playableLevel.levelNumber}...`,
          });
        }}
        onOpenWorldViewer={() =>
          navigateWithTransition('WORLD_VIEWER', { showLoader: false })
        }
        onOpenDioramaViewer={() =>
          navigateWithTransition('DIORAMA_VIEWER', { showLoader: false })
        }
        onOpenDiorama3DSandbox={() =>
          navigateWithTransition('DIORAMA_3D_SANDBOX', { showLoader: false })
        }
      />
    );
  } else if (screen === 'WORLD_VIEWER') {
    activeScreenView = (
      <WorldViewerView
        onBack={() => navigateWithTransition('MAIN_MENU', { showLoader: false })}
      />
    );
  } else if (screen === 'DIORAMA_VIEWER') {
    activeScreenView = (
      <Diorama2DViewerView
        onBack={() => navigateWithTransition('MAIN_MENU', { showLoader: false })}
      />
    );
  } else if (screen === 'DIORAMA_3D_SANDBOX') {
    activeScreenView = (
      <Diorama3DSandboxView
        onBack={() => navigateWithTransition('MAIN_MENU', { showLoader: false })}
      />
    );
  } else if (screen === 'SERVICE_MAP') {
    activeScreenView = (
      <ServiceMapView
        starsByShift={progress.starsByShift}
        tips={progress.tips}
        bestScoresByShift={progress.bestScoresByShift}
        expertShifts={progress.expertShifts}
        currentLevelNumber={currentLevel.levelNumber}
        preferredDifficulty={selectedDifficulty}
        unlockAllLevels={playtest.unlockAllLevels}
        onBack={() =>
          navigateWithTransition('MAIN_MENU', { label: 'Returning to Main Menu...', showLoader: false })
        }
        onSelectLevel={(lvl, difficulty) => {
          setCustomSession(null);
          setCurrentLevel(lvl);
          startNewShift(lvl, null, difficulty, {
            showEntryIntro: true,
            withTransition: true,
            transitionLabel: `Opening Shift ${lvl.levelNumber}...`,
          });
        }}
      />
    );
  } else if (screen === 'STUDY_HUB') {
    activeScreenView = (
      <StudyShopHubView
        progress={progress}
        currentLevelNumber={currentLevel.levelNumber}
        activeTab={studyHubTab}
        setActiveTab={setStudyHubTab}
        onPurchaseUpgrade={handlePurchaseUpgrade}
        onSetActiveUpgradeLevel={handleSetActiveUpgradeLevel}
        onBack={() =>
          navigateWithTransition('MAIN_MENU', { label: 'Returning to Main Menu...' })
        }
        onSelectTopicDrill={(topic, difficulty, inputMode) => {
          const nextSession: CustomPracticeSession = { kind: 'TOPIC', topic, difficulty, inputMode };
          setCustomSession(nextSession);
          startNewShift(currentLevel, nextSession, difficulty, {
            showEntryIntro: true,
            withTransition: true,
            transitionLabel: `Opening Topic ${topic.topicNumber}...`,
          });
        }}
        onSelectStepDrill={(step, difficulty, inputMode) => {
          const nextSession: CustomPracticeSession = { kind: 'RECIPE', step, difficulty, inputMode };
          setCustomSession(nextSession);
          startNewShift(currentLevel, nextSession, difficulty, {
            showEntryIntro: true,
            withTransition: true,
            transitionLabel: `Opening Recipe #${step.stepNumber}...`,
          });
        }}
        onStartAlmanacDrill={(wordIds, inputMode, difficulty, title, subtitle) => {
          const nextSession: CustomPracticeSession = {
            kind: 'ALMANAC',
            title,
            subtitle,
            wordIds,
            inputMode,
            difficulty,
          };
          setCustomSession(nextSession);
          startNewShift(currentLevel, nextSession, difficulty, {
            showEntryIntro: true,
            withTransition: true,
            transitionLabel: 'Starting Almanac Drill...',
          });
        }}
      />
    );
  } else {
    activeScreenView = (
      <PlayingShiftStage
        shiftStatus={shiftStatus}
        showServerIntro={showServerIntro}
        isTutorialOpen={isTutorialOpen}
        isPreShiftTutorial={isPreShiftTutorial}
        isWiringModalOpen={floorCtrl.isWiringModalOpen}
        panelAnchor={floorCtrl.panelAnchor}
        setPanelAnchor={floorCtrl.setPanelAnchor}
        levelIntroBrief={levelIntroBrief}
        tutorialStep={tutorialStep}
        tutorialTopic={tutorialTopic}
        tutorialVocabItems={tutorialVocabItems}
        shiftHasNewMaterial={shiftHasNewMaterial}
        customSession={customSession}
        currentLevel={currentLevel}
        effectiveLevelConfig={effectiveLevelConfig}
        selectedDifficulty={selectedDifficulty}
        progress={progress}
        floorState={floorState}
        currentFloorDiff={currentFloorDiff}
        isMobileViewport={isMobileViewport}
        visualStyle={playtest.visualStyle}
        onToggleVisualStyle={playtest.handleToggleVisualStyle}
        selectedSlotIndex={floorCtrl.selectedSlotIndex}
        selectedTrayId={floorCtrl.selectedTrayId}
        isDrinkArmed={floorCtrl.isDrinkArmed}
        isDessertArmed={floorCtrl.isDessertArmed}
        isTapasArmed={floorCtrl.isTapasArmed}
        isStylistArmed={floorCtrl.isStylistArmed}
        hasDrinkCooler={hasDrinkCooler}
        coolerCooldownProgress={coolerCooldownProgress}
        hasPodium={hasPodium}
        podiumCooldownProgress={podiumCooldownProgress}
        hasDessertStand={hasDessertStand}
        hasTapasStand={hasTapasStand}
        hasVinylPlayer={hasVinylPlayer}
        hasElectricityPanel={hasElectricityPanel}
        hasPhoneOrders={hasPhoneOrders}
        onSelectReadyTray={floorCtrl.handleSelectReadyTray}
        onClickPassSlot={floorCtrl.handleClickPassSlot}
        onToggleDrinkArmed={() => {
          soundFX.playUiClick();
          floorCtrl.setIsDrinkArmed((prev) => !prev);
        }}
        onClickCoolerStation={floorCtrl.handleClickCoolerStation}
        onSeatPartyImmediate={floorCtrl.handleSeatPartyImmediate}
        onClickTable={floorCtrl.handleClickTable}
        onClickFloor={floorCtrl.handleClickFloor}
        onDragServeTray={floorCtrl.handleDragServeTray}
        onGiveDrink={floorCtrl.handleGiveDrink}
        onUsePodium={floorCtrl.handleUsePodium}
        onToggleDessertArmed={() => {
          soundFX.playUiClick();
          floorCtrl.setIsDessertArmed((prev) => !prev);
        }}
        onClickDessertStation={floorCtrl.handleClickDessertStation}
        onGiveDessert={floorCtrl.handleGiveDessert}
        onToggleTapasArmed={() => {
          soundFX.playUiClick();
          floorCtrl.setIsTapasArmed((prev) => !prev);
        }}
        onClickTapasStation={floorCtrl.handleClickTapasStation}
        onGiveTapas={floorCtrl.handleGiveTapas}
        onUseVinyl={floorCtrl.handleUseVinyl}
        onToggleStylistArmed={() => {
          soundFX.playUiClick();
          floorCtrl.setIsStylistArmed((prev) => !prev);
        }}
        onAssignStylist={floorCtrl.handleAssignStylist}
        onClickElectricityPanel={floorCtrl.handleClickElectricityPanel}
        onClickPhone={floorCtrl.handleClickPhone}
        onClickPackagingTable={floorCtrl.handleClickPackagingTable}
        onDragServePackaging={floorCtrl.handleDragServePackaging}
        onSkipStartingPeriod={() => {
          const prev = floorStateRef.current;
          if (prev.startingPeriodSec <= 0) return;
          soundFX.playUiClick();
          commitFloorState({ ...prev, startingPeriodSec: 0.001 });
        }}
        onAdvanceServerIntro={() => {
          setShowServerIntro(false);
          if (shiftHasNewMaterial) {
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
          setShiftTipsEarned((t) => t + Math.floor((12 * upgradeEffects.tipMultiplier) / 6));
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
        goalScore={shiftProfile.goalScore}
        expertScore={shiftProfile.expertScore}
        isExpertAchieved={isExpertAchieved}
        expertProgressPct={expertProgressPct}
        customReturnTab={customReturnTab}
        customReturnLabel={customReturnLabel}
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
        currentShiftNewWordIds={currentShiftNewWordIds}
        suppressedHintWordIds={suppressedHintWordIds}
        disableInlineHints={disableInlineHints}
        disableEnglishPromptHints={disableEnglishPromptHints}
        isAlmanacDrill={isAlmanacDrill}
        hideNounGenderHints={hideNounGenderHints}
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
        onResumeService={() => {
          soundFX.playUiClick();
          setShiftStatus('PLAYING');
        }}
        onRestartShift={() =>
          startNewShift(currentLevel, customSession, selectedDifficulty, {
            showEntryIntro: false,
            withTransition: false,
          })
        }
        onStartNextLevel={(nextLvl) => {
          setCustomSession(null);
          setCurrentLevel(nextLvl);
          startNewShift(nextLvl, null, selectedDifficulty, {
            showEntryIntro: true,
            withTransition: true,
            transitionLabel: `Opening Shift ${nextLvl.levelNumber}...`,
          });
        }}
        onNavigateToServiceMap={() =>
          navigateWithTransition('SERVICE_MAP', { label: 'Opening Service Map...' })
        }
        onNavigateToStudyHub={(tab, label) =>
          navigateWithTransition('STUDY_HUB', { studyTab: tab, label })
        }
        onNavigateToMainMenu={() =>
          navigateWithTransition('MAIN_MENU', { label: 'Returning to Main Menu...' })
        }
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
        onPlaytestSpawnGuest={handlePlaytestSpawnGuest}
        onPlaytestFastCook={handlePlaytestFastCook}
        onPlaytestBusAll={handlePlaytestBusAll}
        onPlaytestToggleOutage={handlePlaytestToggleOutage}
        onPlaytestWinShift={handlePlaytestWinShift}
      />
    );
  }

  return (
    <>
      {activeScreenView}
      <ScreenTransitionOverlay
        phase={transitionPhase}
        label={transitionLabel}
        showLoader={transitionShowLoader}
      />
    </>
  );
}
