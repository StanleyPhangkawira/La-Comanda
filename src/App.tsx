/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  CAMPAIGN_LEVELS,
  CURRICULUM_STEPS,
  WORLDS,
  getDifficultyProfile,
} from './data/curriculum';
import { CURRICULUM_TOPICS } from './data/topics';
import {
  VOCAB_BY_ID,
  getVocabItemsForShift,
  extractVocabItemsFromText,
  expandSuppressedVocabIds,
} from './data/vocabCatalog';
import {
  generateAlmanacTranslationQuestion,
  generateQuestionForLevel,
  generateQuestionForStep,
  generateQuestionForTopic,
  validateSpanishAnswer,
} from './engine/questionGenerator';
import {
  buildPracticeWeightDeck,
  buildShiftWeightDeck,
  createShiftSessionTracker,
  ShiftSessionTracker,
  TableGenerationContext,
} from './engine/shiftSession';
import {
  ARCHETYPE_RULES,
  BISTRO_COLOR_THEMES,
  CUSTOMER_NAMES,
  ObstacleRect,
  TAKEOUT_STATIONS_OBSTACLE,
  computeLevelFloorDiff,
  createInitialSeatedSlots,
  createSeededRng,
  getTableLayoutForCustomSession,
  getTableLayoutForLevel,
  getTableServiceAnchor,
  buildInitialTableSlots,
  buildDailyPartySizeQueue,
  getBalancedPartyIntervalMs,
  pickArchetypeForParty,
  pickPartyCustomerColors,
  resolveWalkableFloorPoint,
} from './engine/tableProgression';
import {
  FloatingTipPopup,
  createAlertFloatingPopup,
  createBadgeFloatingPopup,
  createCheckoutFloatingPopup,
  createSeatMatchFloatingPopup,
  tickFloatingPopups,
} from './engine/floatingPopups';
import {
  PendingPartySpec,
  FloorSimState,
  READ_MENU_SECONDS,
  STARTING_PERIOD_SECONDS,
  CELEBRATING_PAYMENT_SECONDS,
  DESSERT_EATING_SECONDS,
  PODIUM_RECHARGE_SEC,
  PODIUM_USE_SEC,
  SERVICE_BONUS_SECONDS,
  MAX_WAITING_QUEUE,
  SERVER_SPEED_PX_PER_SEC,
  CHEF_SPEED_PX_PER_SEC,
  CHEF_STOVE_X,
  CHEF_STOVE_Y,
  CHEF_AISLE_X,
  CHEF_PLACE_X,
  PASS_DROP_Y,
  PHOTO_SNAP_WAIT_SEC,
  BUS_CLEAN_SECONDS,
  PACKAGING_WRAP_SECONDS,
  PHONE_RING_ANNOYANCE_INTERVAL_SEC,
  PHONE_RING_SOUND_INTERVAL_SEC,
  ANNOYED_FACE_DURATION_SEC,
  createInitialPassSlots,
  createInitialChef,
  createInitialServer,
  isSameServerTask,
  computeServerWaypoints,
  resolveStationWalkDestination,
  resolveStationArrivalFacing,
} from './engine/floorSimHelpers';
import { getGrammarShiftFeaturedVerbs } from './engine/verbShiftCards';
import {
  loadProgressState,
  resetProgressState,
  isWorldUnlocked,
  recordShiftClear,
  addBonusTips,
  addDiscoveredWords,
  getUpgradeEffects,
  purchaseUpgrade,
  setUpgradeActiveLevel,
  recordWrongQuestion,
  removeWrongQuestion,
} from './utils/progressStorage';
import {
  ActivePhoneCall,
  BistroColor,
  BistroUpgradeId,
  ChainActionType,
  ChefWorkerState,
  CookingTicket,
  CustomPracticeSession,
  CustomerParty,
  CustomerWeightTier,
  GameScreen,
  LevelConfig,
  PlayerProgressState,
  PracticeFilterMode,
  SeatMatchPopup,
  SeatedCustomer,
  ServerTask,
  ServerWorkerState,
  StarDifficulty,
  StepDefinition,
  StudyHubTab,
  TableSlot,
  TicketQuestion,
  TopicDefinition,
  VocabItem,
} from './types/game';
import { MainMenuView } from './components/MainMenuView';
import { ServiceMapView } from './components/ServiceMapView';
import { StudyShopHubView } from './components/StudyShopHubView';
import {
  ScreenTransitionOverlay,
  ScreenTransitionPhase,
} from './components/ScreenTransitionOverlay';
import { ServerBriefingBubble } from './components/ServerBriefingBubble';
import { VictoryBillModal } from './components/VictoryBillModal';
import { buildLevelIntroBrief } from './engine/levelIntroBriefs';
import {
  BistroSuitEmblemSVG,
  DrinkTarget,
  FLOOR_COORDS,
  IsometricCafeFloor,
  getFloorPodiumAndQueueCoords,
  getSeatOffsetsForCapacity,
} from './components/IsometricCafeFloor';
import { TutorialRecipeModal } from './components/TutorialRecipeModal';
import { VoxelCustomerSVG } from './components/VoxelCustomerSVG';
import { HighlightableSpanishText } from './components/HighlightableSpanishText';
import { AlmanacCaptureOverlay } from './components/AlmanacCaptureOverlay';
import { ElectricityWiringModal } from './components/ElectricityWiringModal';
import { PowerOutageOverlay, PanelScreenAnchor } from './components/PowerOutageOverlay';
import { AudioVolumeControl } from './components/AudioVolumeControl';
import { useIsMobileViewport, useTransientScrollListener } from './utils/mobileViewport';
import { soundFX, OstTrackInfo } from './utils/sound';
import {
  Flame,
  Check,
  AlertTriangle,
  RotateCcw,
  Pause,
  Play,
  XCircle,
  BookOpen,
  Delete,
  X,
  Coins,
  Phone,
  Eye,
  Sparkles,
} from 'lucide-react';

const ACCENT_CHARS = ['á', 'é', 'í', 'ó', 'ú', 'ñ', '¿', '¡'];

const PASTEL_BUTTON_STYLES = [
  {
    base: 'bg-gradient-to-b from-[#E7F8F3] to-[#CCEBE2] hover:brightness-[1.02] text-[#143D33] shadow-[0_5px_0_#469A90,inset_0_2px_0_rgba(255,255,255,0.85)] active:shadow-[0_2px_0_#469A90]',
    badge: 'bg-[#BCECE3] text-[#143D33] shadow-[0_2px_0_#78C8BE]',
  },
  {
    base: 'bg-gradient-to-b from-[#FEF6DC] to-[#FBE3A5] hover:brightness-[1.02] text-[#4A2B0A] shadow-[0_5px_0_#C97544,inset_0_2px_0_rgba(255,255,255,0.85)] active:shadow-[0_2px_0_#C97544]',
    badge: 'bg-[#F7BA55]/50 text-[#4A2B0A] shadow-[0_2px_0_#C97544]',
  },
  {
    base: 'bg-gradient-to-b from-[#EAF1FB] to-[#D4E2F5] hover:brightness-[1.02] text-[#1D314F] shadow-[0_5px_0_#5B7FB0,inset_0_2px_0_rgba(255,255,255,0.85)] active:shadow-[0_2px_0_#5B7FB0]',
    badge: 'bg-[#CBDDF5] text-[#1D314F] shadow-[0_2px_0_#7E9EC9]',
  },
  {
    base: 'bg-gradient-to-b from-[#FDE8EC] to-[#F7CED6] hover:brightness-[1.02] text-[#4F1926] shadow-[0_5px_0_#B26070,inset_0_2px_0_rgba(255,255,255,0.85)] active:shadow-[0_2px_0_#B26070]',
    badge: 'bg-[#F5C6D0] text-[#4F1926] shadow-[0_2px_0_#CA7B8A]',
  },
];

const REVEAL_ANSWER_COST = Math.floor(1000 / 6);

function checkQuestionHasUncollectedWord(
  question: TicketQuestion,
  discoveredWordIds: string[]
): boolean {
  const discoveredSet = new Set(discoveredWordIds);
  const candidateIds = new Set<string>(question.featuredWordIds || []);
  for (const item of extractVocabItemsFromText(question.spanishPrompt)) {
    candidateIds.add(item.id);
  }
  for (const item of extractVocabItemsFromText(question.correctAnswer)) {
    candidateIds.add(item.id);
  }
  if (question.messageBlanks) {
    for (const blank of question.messageBlanks) {
      for (const item of extractVocabItemsFromText(blank.correctAnswer)) {
        candidateIds.add(item.id);
      }
    }
  }
  if (question.messageSegments) {
    for (const seg of question.messageSegments) {
      for (const item of extractVocabItemsFromText(seg)) {
        candidateIds.add(item.id);
      }
    }
  }
  return Array.from(candidateIds).some((id) => !discoveredSet.has(id));
}

function getTableBadgeCoords(slot: TableSlot): { x: number; y: number } {
  const th = slot.capacity === 6 ? 136 : slot.capacity >= 4 ? 116 : 76;
  return { x: slot.x, y: slot.y - th / 2 - 38 };
}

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
  const [transitionPhase, setTransitionPhase] = useState<ScreenTransitionPhase>('IDLE');
  const [transitionLabel, setTransitionLabel] = useState<string>('Heading to the bistro...');
  const transitionTimersRef = useRef<number[]>([]);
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

  const [floorState, setFloorState] = useState<FloorSimState>(() => ({
    slots: buildInitialTableSlots(getTableLayoutForLevel(CAMPAIGN_LEVELS[0], null)),
    waitingQueue: [],
    pendingParties: [],
    spawnTimerSec: 1.5,
    startingPeriodSec: 0,
    angryDepartures: 0,
    coolerReady: true,
    coolerCooldownSec: 0,
    podiumReady: true,
    podiumCooldownSec: 0,
    podiumActiveSec: 0,
    electricityOutage: false,
    electricityTriggered: false,
    electricityTriggerParty: 1,
    electricityTriggerDelaySec: 4,
    totalTableParties: 0,
    pendingPhoneCalls: 0,
    phoneTriggerMilestones: [],
    activePhoneCall: null,
    packagingSlot: null,
    floatingPopups: [],
    floorTapRing: null,
    passSlots: createInitialPassSlots(),
    server: createInitialServer(),
    chef: createInitialChef(),
    actionChain: { type: null, count: 0, visibleSec: 0 },
    lastSeatColor: null,
    colorChainCount: 0,
  }));
  const floorStateRef = useRef<FloorSimState>(floorState);

  const commitFloorState = useCallback((next: FloorSimState) => {
    floorStateRef.current = next;
    setFloorState(next);
  }, []);

  // Floor click/selection helpers
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number | null>(null);
  const [selectedTrayId, setSelectedTrayId] = useState<string | null>(null);
  const [isDrinkArmed, setIsDrinkArmed] = useState<boolean>(false);
  const [isDessertArmed, setIsDessertArmed] = useState<boolean>(false);
  const [isWiringModalOpen, setIsWiringModalOpen] = useState<boolean>(false);
  const [panelAnchor, setPanelAnchor] = useState<PanelScreenAnchor | null>(null);

  // Almanac & Metrics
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
  const [isMusicMuted, setIsMusicMuted] = useState<boolean>(() => soundFX.isMusicMuted);
  const [isSfxMuted, setIsSfxMuted] = useState<boolean>(() => soundFX.isSfxMuted);
  const [musicVolume, setMusicVolume] = useState<number>(() => soundFX.musicVolume);
  const [sfxVolume, setSfxVolume] = useState<number>(() => soundFX.sfxVolume);
  const [currentOst, setCurrentOst] = useState<OstTrackInfo | null>(null);

  // Menu Input State
  const [clozeInput, setClozeInput] = useState<string>('');
  const [selectedScrambleIndices, setSelectedScrambleIndices] = useState<number[]>([]);
  const [activeBlankIdx, setActiveBlankIdx] = useState<number>(0);
  const [filledBlanks, setFilledBlanks] = useState<string[]>([]);
  const [isPenaltyLocked, setIsPenaltyLocked] = useState<boolean>(false);
  const [pressedChoiceIdx, setPressedChoiceIdx] = useState<number | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'SUCCESS' | 'ERROR' | 'SOFT_ACCENT';
    message: string;
    ruleExplanation?: string;
    revealAnswerText?: string;
    revealed?: boolean;
    isFreeReveal?: boolean;
  } | null>(null);

  const clozeInputRef = useRef<HTMLInputElement | null>(null);
  const partyCounterRef = useRef<number>(1);
  const rngRef = useRef<() => number>(createSeededRng(101));
  const prevAngryCountRef = useRef<number>(0);
  const discoveredIdsRef = useRef<string[]>(progress.discoveredWordIds);
  const wrongQuestionsRef = useRef<TicketQuestion[]>(progress.wrongQuestions);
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
    soundFX.preloadCoreSfx();
    return () => {
      for (const tid of transitionTimersRef.current) {
        window.clearTimeout(tid);
      }
      transitionTimersRef.current = [];
      soundFX.setCookingLoopActive(false);
      soundFX.setElectricOutageLoopActive(false);
    };
  }, []);

  const runBlackTransition = useCallback((label: string, onMidpoint: () => void) => {
    for (const tid of transitionTimersRef.current) {
      window.clearTimeout(tid);
    }
    transitionTimersRef.current = [];
    setTransitionLabel(label);
    setTransitionPhase('FADING_IN');

    const t1 = window.setTimeout(() => {
      setTransitionPhase('HOLDING');
      onMidpoint();
      const t2 = window.setTimeout(() => {
        setTransitionPhase('FADING_OUT');
        const t3 = window.setTimeout(() => {
          setTransitionPhase('IDLE');
        }, 210);
        transitionTimersRef.current.push(t3);
      }, 150);
      transitionTimersRef.current.push(t2);
    }, 210);
    transitionTimersRef.current.push(t1);
  }, []);

  const navigateWithTransition = useCallback(
    (
      targetScreen: GameScreen,
      options?: { studyTab?: StudyHubTab; label?: string }
    ) => {
      const defaultLabel =
        targetScreen === 'SERVICE_MAP'
          ? 'Opening Service Map...'
          : targetScreen === 'STUDY_HUB'
          ? options?.studyTab === 'SHOP'
            ? 'Opening Bistro Shop...'
            : 'Opening Study Hub...'
          : 'Returning to Main Menu...';
      soundFX.playUiClick();
      runBlackTransition(options?.label || defaultLabel, () => {
        if (options?.studyTab) {
          setStudyHubTab(options.studyTab);
        }
        setShowServerIntro(false);
        setIsTutorialOpen(false);
        setScreen(targetScreen);
      });
    },
    [runBlackTransition]
  );

  useEffect(() => {
    if (screen !== 'PLAYING') {
      const track = soundFX.playMenuOst();
      setCurrentOst(track);
    }
  }, [screen]);

  useEffect(() => {
    if (screen === 'PLAYING' && shiftStatus !== 'VICTORY' && shiftStatus !== 'GAME_OVER') {
      soundFX.setMusicPaused(shiftStatus !== 'PLAYING');
    }
  }, [screen, shiftStatus]);

  useEffect(() => {
    discoveredIdsRef.current = progress.discoveredWordIds;
  }, [progress.discoveredWordIds]);
  useEffect(() => {
    wrongQuestionsRef.current = progress.wrongQuestions;
  }, [progress.wrongQuestions]);

  const upgradeEffects = useMemo(
    () => getUpgradeEffects(progress.activeUpgrades),
    [progress.activeUpgrades]
  );

  const buildEffectiveConfig = useCallback(
    (levelToUse: LevelConfig, sessionToUse: CustomPracticeSession | null): LevelConfig => {
      if (!sessionToUse) return levelToUse;
      const customTargetOrders =
        sessionToUse.difficulty === 1 ? 8 : sessionToUse.difficulty === 2 ? 10 : 12;
      if (sessionToUse.kind === 'TOPIC') {
        return {
          levelNumber: sessionToUse.topic.topicNumber,
          sector: sessionToUse.topic.sector,
          type: 'Vocab',
          title: sessionToUse.topic.title,
          subtitle: sessionToUse.topic.situation,
          primaryStep: null,
          legacySteps: [],
          vocabFocusShift: null,
          targetOrders: customTargetOrders,
          baseSpawnIntervalMs: 5600,
        };
      }
      if (sessionToUse.kind === 'RECIPE') {
        return {
          levelNumber: sessionToUse.step.stepNumber,
          sector: sessionToUse.step.sector,
          type: 'Grammar',
          title: sessionToUse.step.title,
          subtitle: sessionToUse.step.summary,
          primaryStep: sessionToUse.step.stepNumber,
          legacySteps: [],
          vocabFocusShift: null,
          targetOrders: customTargetOrders,
          baseSpawnIntervalMs: 5600,
        };
      }
      return {
        levelNumber: 1,
        sector: 1,
        type: 'Vocab',
        title: sessionToUse.title,
        subtitle: sessionToUse.subtitle,
        primaryStep: null,
        legacySteps: [],
        vocabFocusShift: null,
        targetOrders: customTargetOrders,
        baseSpawnIntervalMs: 5200,
      };
    },
    []
  );

  const effectiveLevelConfig: LevelConfig = useMemo(
    () => buildEffectiveConfig(currentLevel, customSession),
    [buildEffectiveConfig, currentLevel, customSession]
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

  const currentFloorDiff = useMemo(
    () => (customSession ? null : computeLevelFloorDiff(currentLevel.levelNumber)),
    [customSession, currentLevel.levelNumber]
  );
  const hasDrinkCooler =
    upgradeEffects.coolerUnlockedFromStart || (!customSession && currentLevel.levelNumber >= 11);
  const hasElectricityPanel = !customSession && currentLevel.levelNumber >= 5;
  const hasPhoneOrders = !customSession && currentLevel.levelNumber >= 7;
  const hasPodium = !customSession && currentLevel.levelNumber >= 26;
  const hasDessertStand = !customSession && currentLevel.levelNumber >= 41;

  const pickStepForTicket = useCallback(
    (levelToUse: LevelConfig, rng: () => number): number => {
      const { primaryStep, legacySteps } = levelToUse;
      if (primaryStep && legacySteps.length === 0) return primaryStep;
      if (!primaryStep && legacySteps.length > 0) {
        return legacySteps[Math.floor(rng() * legacySteps.length)];
      }
      if (primaryStep && legacySteps.length > 0) {
        return rng() < 0.7 ? primaryStep : legacySteps[Math.floor(rng() * legacySteps.length)];
      }
      return 1;
    },
    []
  );

  const createWaitingParty = useCallback(
    (
      spec: PendingPartySpec,
      levelToUse: LevelConfig,
      sessionToUse: CustomPracticeSession | null,
      heartIntervalSec: number,
      rng: () => number
    ): CustomerParty => {
      const partyNum = partyCounterRef.current;
      partyCounterRef.current += 1;
      const baseVariant = Math.floor(rng() * 8);
      const isCritic = !sessionToUse && Boolean(spec.isCritic);
      const archetype = sessionToUse
        ? 'REGULAR'
        : isCritic
        ? 'CRITIC'
        : pickArchetypeForParty(levelToUse.levelNumber, rng);
      const colorPoolLevel = sessionToUse
        ? sessionToUse.difficulty === 3
          ? 25
          : 1
        : levelToUse.levelNumber;
      const customerColors = pickPartyCustomerColors(spec.size, colorPoolLevel, rng);
      const colorId = customerColors[0] ?? 'CORAL';

      const tableCtx: TableGenerationContext = {
        seatIndex: 0,
        partySize: spec.size,
        tableModesSoFar: [],
        tableHasMessageNote: spec.weightTier === 5,
      };

      let question: TicketQuestion;
      let criticSourceWrongId: string | undefined;

      if (sessionToUse) {
        if (sessionToUse.kind === 'TOPIC') {
          question = generateQuestionForTopic(
            sessionToUse.topic,
            sessionToUse.inputMode,
            discoveredIdsRef.current,
            shiftTrackerRef.current || undefined,
            tableCtx,
            wrongQuestionsRef.current
          );
        } else if (sessionToUse.kind === 'RECIPE') {
          question = generateQuestionForStep(
            sessionToUse.step.stepNumber,
            sessionToUse.inputMode,
            Math.max(20, sessionToUse.step.stepNumber * 2),
            CAMPAIGN_LEVELS.length,
            shiftTrackerRef.current || undefined,
            tableCtx,
            undefined,
            wrongQuestionsRef.current,
            discoveredIdsRef.current
          );
        } else {
          question = generateAlmanacTranslationQuestion(
            sessionToUse.wordIds,
            sessionToUse.inputMode,
            shiftTrackerRef.current || undefined
          );
        }
      } else if (isCritic && wrongQuestionsRef.current.length > 0) {
        const pool = wrongQuestionsRef.current;
        const pickedWrong = pool[Math.floor(rng() * pool.length)];
        criticSourceWrongId = pickedWrong.id;
        question = {
          ...pickedWrong,
          tableLabel: 'Counter',
        };
      } else if (isCritic && levelToUse.levelNumber > 1) {
        const earlierIdx = Math.floor(rng() * Math.max(1, levelToUse.levelNumber - 1));
        const reviewLevel = CAMPAIGN_LEVELS[earlierIdx] ?? levelToUse;
        const reviewStepId = pickStepForTicket(reviewLevel, rng);
        question = generateQuestionForLevel(
          reviewLevel,
          reviewStepId,
          practiceFilter,
          discoveredIdsRef.current,
          undefined,
          tableCtx,
          3,
          wrongQuestionsRef.current
        );
      } else {
        const stepId = pickStepForTicket(levelToUse, rng);
        question = generateQuestionForLevel(
          levelToUse,
          stepId,
          practiceFilter,
          discoveredIdsRef.current,
          shiftTrackerRef.current || undefined,
          tableCtx,
          spec.weightTier,
          wrongQuestionsRef.current
        );
      }

      const wantsDessert = !sessionToUse && levelToUse.levelNumber >= 41 && rng() < 0.2;

      const customers: SeatedCustomer[] = Array.from({ length: spec.size }, (_, cIdx) => ({
        id: `cust_${partyNum}_${cIdx}_${Math.random().toString(36).slice(2, 6)}`,
        name: CUSTOMER_NAMES[(partyNum + cIdx * 3) % CUSTOMER_NAMES.length],
        avatarVariant: (baseVariant + cIdx * 2) % 8,
        archetype,
        colorId: customerColors[cIdx] ?? colorId,
      }));

      return {
        id: `party_${partyNum}_${Math.random().toString(36).slice(2, 6)}`,
        partyNumber: partyNum,
        size: spec.size,
        archetype,
        colorId,
        weightTier: spec.weightTier,
        question,
        orderStatus: 'IDLE',
        photoPending: false,
        photoCompleted: false,
        photoCooldownSec: archetype === 'TOURIST' ? 4.2 + rng() * 4.8 : 999,
        hadWrongAnswer: false,
        isCritic,
        criticSourceWrongId,
        wantsDessert,
        dessertServed: false,
        phase: 'WAITING_IN_LINE',
        phaseTimerSec: 0,
        hearts: 5,
        maxHearts: 5,
        secondsUntilHeartLoss: heartIntervalSec,
        customers,
      };
    },
    [pickStepForTicket, practiceFilter]
  );

  const createIncomingPhoneCall = useCallback(
    (
      levelToUse: LevelConfig,
      heartIntervalSec: number,
      rng: () => number
    ): ActivePhoneCall => {
      const stepId = pickStepForTicket(levelToUse, rng);
      const weightTier: CustomerWeightTier = rng() < 0.35 ? 5 : 3;
      const question = generateQuestionForLevel(
        levelToUse,
        stepId,
        practiceFilter,
        discoveredIdsRef.current,
        shiftTrackerRef.current || undefined,
        {
          seatIndex: 0,
          partySize: 1,
          tableModesSoFar: [],
          tableHasMessageNote: weightTier === 5,
        },
        weightTier,
        wrongQuestionsRef.current
      );
      const callerName = CUSTOMER_NAMES[Math.floor(rng() * CUSTOMER_NAMES.length)];
      const colors: BistroColor[] = ['CORAL', 'TEAL', 'GOLD', 'PLUM', 'GREEN'];
      const colorId = colors[Math.floor(rng() * colors.length)];
      return {
        id: `phone_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        callerName,
        stage: 'RINGING',
        question: {
          ...question,
          tableLabel: 'Phone To-Go',
        },
        colorId,
        weightTier,
        hearts: 5,
        maxHearts: 5,
        secondsUntilHeartLoss: heartIntervalSec * 2,
        unansweredRingTimerSec: 0,
        ringSoundCooldownSec: 0,
        hadWrongAnswer: false,
      };
    },
    [pickStepForTicket, practiceFilter]
  );

  // Start or Restart a Shift (Campaign or Exclusive Custom Practice)
  const startNewShift = useCallback(
    (
      levelToRun: LevelConfig = currentLevel,
      sessionToRun: CustomPracticeSession | null = customSession,
      difficulty: StarDifficulty = selectedDifficulty,
      options?: {
        showEntryIntro?: boolean;
        withTransition?: boolean;
        transitionLabel?: string;
      }
    ) => {
      const showEntryIntro = options?.showEntryIntro ?? true;
      const withTransition = options?.withTransition ?? showEntryIntro;

      const executeStart = () => {
        const effects = getUpgradeEffects(progress.activeUpgrades);
        const effConfig = buildEffectiveConfig(levelToRun, sessionToRun);

        const profile = getDifficultyProfile(effConfig, difficulty);
        const heartInterval = Math.max(5, profile.heartLossSeconds + effects.extraHeartIntervalSec);
        setSelectedDifficulty(difficulty);
        setActiveHeartIntervalSec(heartInterval);

        const seed = sessionToRun
          ? sessionToRun.kind === 'TOPIC'
            ? sessionToRun.topic.topicNumber * 1009 + difficulty * 31
            : sessionToRun.kind === 'RECIPE'
            ? sessionToRun.step.stepNumber * 997 + difficulty * 31
            : sessionToRun.wordIds.length * 433 + difficulty * 31
          : levelToRun.levelNumber * 1337 + difficulty * 31;
        const rng = createSeededRng(seed);
        rngRef.current = rng;
        partyCounterRef.current = 1;
        prevAngryCountRef.current = 0;
        victoryRecordedRef.current = false;

        const layout = sessionToRun
          ? getTableLayoutForCustomSession(difficulty)
          : getTableLayoutForLevel(levelToRun, null);
        const initialSlots = buildInitialTableSlots(layout);
        const weightDeck = sessionToRun
          ? buildPracticeWeightDeck(effConfig.targetOrders)
          : buildShiftWeightDeck(effConfig, profile.targetWeight, rng);
        shiftTrackerRef.current = createShiftSessionTracker(
          effConfig,
          weightDeck.length,
          sessionToRun?.kind === 'RECIPE' ? sessionToRun.step : null,
          sessionToRun ? weightDeck.length * 3 : profile.targetWeight,
          sessionToRun
        );
        const partySizes = buildDailyPartySizeQueue(weightDeck.length, layout, rng);
        const allPending: PendingPartySpec[] = partySizes.map((size, idx) => ({
          size,
          weightTier: weightDeck[idx] ?? 3,
        }));

        // Food Critic (Campaign Level 16+ only): Guaranteed 1 solo critic per shift
        if (!sessionToRun && effConfig.levelNumber >= 16 && allPending.length > 0) {
          const sizeOneIndices = allPending
            .map((p, idx) => (p.size === 1 ? idx : -1))
            .filter((idx) => idx !== -1);
          const criticIdx =
            sizeOneIndices.length > 0
              ? sizeOneIndices[Math.floor(rng() * sizeOneIndices.length)]
              : Math.min(
                  allPending.length - 1,
                  allPending.length > 2 ? 1 + Math.floor(rng() * (allPending.length - 1)) : 0
                );
          allPending[criticIdx] = {
            size: 1,
            weightTier: 3,
            isCritic: true,
          };
        }

        // Skip 3s starting pulse on world opener levels and custom practice shifts
        const isWorldOpener = (effConfig.levelNumber - 1) % 10 === 0;
        const useStartingPeriod = !sessionToRun && !isWorldOpener;
        const firstQueue: CustomerParty[] = [];
        let remaining = allPending;
        if (!useStartingPeriod && allPending.length > 0) {
          firstQueue.push(
            createWaitingParty(allPending[0], effConfig, sessionToRun, heartInterval, rng)
          );
          remaining = allPending.slice(1);
        }

        const nextIntervalSec =
          remaining.length > 0
            ? getBalancedPartyIntervalMs(profile.spawnIntervalMs, layout, remaining[0].weightTier, {
                levelNumber: effConfig.levelNumber,
                difficulty,
                levelType: effConfig.type,
                hasPhoneOrders: !sessionToRun && effConfig.levelNumber >= 7,
                hasDessertStand: !sessionToRun && effConfig.levelNumber >= 41,
              }) / 1000
            : 0;

        const totalTableParties = Math.max(1, allPending.length);
        const avgIntervalSec = profile.spawnIntervalMs / 1000;

        // Electricity (Lv 5+): uniformly pick a random party milestone between #1 and #N + random delay
        const elecParty = Math.floor(Math.random() * totalTableParties) + 1;
        const elecDelaySec =
          (elecParty === 1 ? 0.9 : 0.15) + Math.random() * Math.max(2.5, avgIntervalSec * 0.9);

        // Phone Orders (Lv 7+): 1 or 2 calls uniformly placed across parties #1..#N (never before #1 or after #N)
        const shiftHasPhoneOrders = !sessionToRun && effConfig.levelNumber >= 7;
        const phoneCallCount = shiftHasPhoneOrders ? (Math.random() < 0.5 ? 1 : 2) : 0;
        const partyIndices = Array.from({ length: totalTableParties }, (_, idx) => idx + 1);
        for (let i = partyIndices.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [partyIndices[i], partyIndices[j]] = [partyIndices[j], partyIndices[i]];
        }
        const chosenPhoneParties = partyIndices.slice(0, phoneCallCount).sort((a, b) => a - b);
        const phoneMilestones = chosenPhoneParties.map((afterParty) => ({
          afterParty,
          delaySec:
            (afterParty === 1 ? 0.9 : 0.15) +
            Math.random() * Math.max(2.0, avgIntervalSec * 0.85),
        }));

        const nextFloor: FloorSimState = {
          slots: initialSlots,
          waitingQueue: firstQueue,
          pendingParties: remaining,
          spawnTimerSec: useStartingPeriod ? 0 : Math.min(6.4, nextIntervalSec * 0.55),
          startingPeriodSec: useStartingPeriod ? STARTING_PERIOD_SECONDS : 0,
          angryDepartures: 0,
          coolerReady: true,
          coolerCooldownSec: 0,
          podiumReady: true,
          podiumCooldownSec: 0,
          podiumActiveSec: 0,
          electricityOutage: false,
          electricityTriggered: false,
          electricityTriggerParty: elecParty,
          electricityTriggerDelaySec: elecDelaySec,
          totalTableParties,
          pendingPhoneCalls: phoneCallCount,
          phoneTriggerMilestones: phoneMilestones,
          activePhoneCall: null,
          packagingSlot: null,
          floatingPopups: [],
          floorTapRing: null,
          passSlots: createInitialPassSlots(),
          server: createInitialServer(),
          chef: createInitialChef(),
          actionChain: { type: null, count: 0, visibleSec: 0 },
          lastSeatColor: null,
          colorChainCount: 0,
        };
        commitFloorState(nextFloor);

        setSelectedSlotIndex(null);
        setIsPhoneMenuOpen(false);
        setSelectedTrayId(null);
        setIsDrinkArmed(false);
        setIsDessertArmed(false);
        setIsWiringModalOpen(false);
        setCapturedAlmanacItems([]);
        setSessionNewWordsCount(0);
        setCustomersServed(0);
        setDailyTotalParties(weightDeck.length + phoneCallCount);
        setScore(0);
        setShiftTipsEarned(0);
        scoreRef.current = 0;
        tipsEarnedRef.current = 0;
        setCombo(1);
        setMaxCombo(1);
        setCorrectAnswersCount(0);
        setWrongAnswersCount(0);
        setClozeInput('');
        setSelectedScrambleIndices([]);
        setActiveBlankIdx(0);
        setFilledBlanks([]);
        setIsPenaltyLocked(false);
        setPressedChoiceIdx(null);
        setFeedbackBanner(null);
        setShiftStatus('PLAYING');
        setScreen('PLAYING');

        const pickedOst = soundFX.playRandomShiftOst();
        setCurrentOst(pickedOst);

        const shiftVocabPack =
          !sessionToRun && levelToRun.vocabFocusShift
            ? getVocabItemsForShift(levelToRun.vocabFocusShift)
            : [];
        const hasNewConcept = sessionToRun
          ? sessionToRun.kind !== 'ALMANAC'
          : Boolean(levelToRun.primaryStep !== null || shiftVocabPack.length > 0);

        if (showEntryIntro) {
          soundFX.playRestaurantOpenBell();
          setShowServerIntro(true);
          setIsPreShiftTutorial(false);
          setIsTutorialOpen(false);
        } else {
          setShowServerIntro(false);
          setIsPreShiftTutorial(true);
          setIsTutorialOpen(hasNewConcept);
        }
      };

      if (withTransition) {
        const label =
          options?.transitionLabel ||
          (sessionToRun
            ? sessionToRun.kind === 'TOPIC'
              ? `Opening Topic ${sessionToRun.topic.topicNumber}...`
              : sessionToRun.kind === 'RECIPE'
              ? `Opening Recipe #${sessionToRun.step.stepNumber}...`
              : 'Starting Almanac Drill...'
            : `Opening Shift ${levelToRun.levelNumber}...`);
        runBlackTransition(label, executeStart);
      } else {
        executeStart();
      }
    },
    [
      currentLevel,
      customSession,
      selectedDifficulty,
      progress.activeUpgrades,
      buildEffectiveConfig,
      commitFloorState,
      createWaitingParty,
      runBlackTransition,
    ]
  );

  // Active table / phone & question inside Slide-Out Menu Book
  const [isPhoneMenuOpen, setIsPhoneMenuOpen] = useState<boolean>(false);
  const isPhoneMenuOpenRef = useRef<boolean>(false);
  useEffect(() => {
    isPhoneMenuOpenRef.current = isPhoneMenuOpen;
  }, [isPhoneMenuOpen]);

  const activeSlot = selectedSlotIndex !== null ? floorState.slots[selectedSlotIndex] : null;
  const activeParty =
    activeSlot?.state === 'OCCUPIED' &&
    activeSlot.party &&
    activeSlot.party.phase === 'READY_TO_ORDER' &&
    activeSlot.party.orderStatus === 'WAITING_ORDER'
      ? activeSlot.party
      : null;
  const activePhoneQuestion =
    isPhoneMenuOpen && floorState.activePhoneCall?.stage === 'ANSWERED'
      ? floorState.activePhoneCall.question
      : null;
  const activeMenuSource: 'TABLE' | 'PHONE' | null =
    activeParty && activeParty.question
      ? 'TABLE'
      : activePhoneQuestion
      ? 'PHONE'
      : null;
  const activeTicketQuestion =
    activeMenuSource === 'TABLE'
      ? activeParty?.question || null
      : activeMenuSource === 'PHONE'
      ? activePhoneQuestion
      : null;
  const isMenuOpen = Boolean(activeMenuSource && activeTicketQuestion);
  const isMenuOpenRef = useRef<boolean>(isMenuOpen);
  const selectedSlotIndexRef = useRef<number | null>(selectedSlotIndex);
  const isWiringModalOpenRef = useRef<boolean>(isWiringModalOpen);
  useEffect(() => {
    isMenuOpenRef.current = isMenuOpen;
  }, [isMenuOpen]);
  useEffect(() => {
    selectedSlotIndexRef.current = selectedSlotIndex;
  }, [selectedSlotIndex]);
  useEffect(() => {
    isWiringModalOpenRef.current = isWiringModalOpen;
  }, [isWiringModalOpen]);

  // Enqueue Server task helper
  const enqueueServerTasks = useCallback(
    (newTasks: ServerTask[]) => {
      const prev = floorStateRef.current;
      const isIdleWalk = (t: ServerTask | null | undefined) =>
        t?.type === 'MOVE_TO' || t?.type === 'WALK_STATION';
      const cancelIdleMove =
        newTasks.length > 0 && isIdleWalk(prev.server.activeTask);
      const queueCopy: ServerTask[] = prev.server.taskQueue.filter(
        (t) => !isIdleWalk(t)
      );
      for (const task of newTasks) {
        if (queueCopy.length >= 6) break;
        const alreadyQueued =
          (!cancelIdleMove &&
            prev.server.activeTask &&
            isSameServerTask(prev.server.activeTask, task)) ||
          queueCopy.some((t) => isSameServerTask(t, task));
        if (!alreadyQueued) {
          queueCopy.push(task);
        }
      }
      commitFloorState({
        ...prev,
        server: {
          ...prev.server,
          activeTask: cancelIdleMove ? null : prev.server.activeTask,
          waypoints: cancelIdleMove ? [] : prev.server.waypoints,
          taskQueue: queueCopy,
        },
      });
    },
    [commitFloorState]
  );

  // Instant Seating Handler (Immediate chair coloring, per-chair x2-x4 streaks, Happy match feedback)
  const handleSeatPartyImmediate = useCallback(
    (partyId: string, slotIndex: number, overrideSlots?: Array<SeatedCustomer | null>) => {
      const prev = floorStateRef.current;
      if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      const party = prev.waitingQueue.find((p) => p.id === partyId);
      const slot = prev.slots[slotIndex];
      if (!party || !slot || slot.state !== 'EMPTY' || slot.capacity < party.size) return;

      const finalSlots =
        overrideSlots && overrideSlots.length === slot.capacity
          ? overrideSlots
          : createInitialSeatedSlots(party.customers, slot.capacity);
      const arch = ARCHETYPE_RULES[party.archetype];
      const seats = getSeatOffsetsForCapacity(slot.capacity);

      const prevStreaks =
        slot.seatStreaks && slot.seatStreaks.length === slot.capacity
          ? slot.seatStreaks
          : Array.from({ length: slot.capacity }, () => 0);

      const immediateSeatColors = [...slot.seatColors];
      const nextSeatStreaks = [...prevStreaks];
      const seatMatchPopups: Array<SeatMatchPopup | null> = Array.from(
        { length: slot.capacity },
        () => null
      );
      const newFloatingPopups: FloatingTipPopup[] = [];

      let matchedSeats = 0;
      let firstMatchedColor: BistroColor | null = null;
      let streakScoreSum = 0;
      let streakTipsSum = 0;

      for (let sIdx = 0; sIdx < finalSlots.length; sIdx++) {
        const cust = finalSlots[sIdx];
        if (!cust) continue;

        const chairColor = slot.seatColors[sIdx];
        const prevStreak = prevStreaks[sIdx] ?? 0;

        if (chairColor && chairColor === cust.colorId) {
          const nextStreak = Math.min(4, Math.max(2, prevStreak + 1));
          nextSeatStreaks[sIdx] = nextStreak;
          immediateSeatColors[sIdx] = cust.colorId;
          matchedSeats++;
          if (!firstMatchedColor) firstMatchedColor = cust.colorId;

          const seatBaseAmount = Math.floor(100 / 6);
          const seatReward = Math.floor((100 * nextStreak) / 6);
          streakScoreSum += seatReward;
          streakTipsSum += 14 * nextStreak;
          seatMatchPopups[sIdx] = {
            amount: seatBaseAmount,
            streak: nextStreak,
            colorId: cust.colorId,
            timerSec: 1.05,
          };
          const seat = seats[sIdx];
          if (seat) {
            newFloatingPopups.push(
              createSeatMatchFloatingPopup(
                slot.x + seat.x + (seat.side === 'left' ? 2 : -2),
                slot.y + seat.y - 58,
                seatBaseAmount,
                nextStreak,
                cust.colorId
              )
            );
          }
        } else {
          // Empty chair or different color resets streak to 1x (not displayed on chair)
          nextSeatStreaks[sIdx] = 1;
          immediateSeatColors[sIdx] = cust.colorId;
        }
      }

      const fullTableMatch = matchedSeats === party.size && matchedSeats >= 2;
      let nextColorChain = prev.colorChainCount;
      let nextLastSeatColor = prev.lastSeatColor;
      let matchScore = 0;
      let matchTips = 0;

      if (matchedSeats > 0 && firstMatchedColor) {
        nextColorChain = nextLastSeatColor === firstMatchedColor ? prev.colorChainCount + 1 : 1;
        nextLastSeatColor = firstMatchedColor;
        matchScore =
          streakScoreSum +
          (fullTableMatch ? Math.floor(100 / 6) : 0) +
          (nextColorChain >= 2 ? Math.floor((40 * nextColorChain) / 6) : 0);
        matchTips = Math.floor(
          ((streakTipsSum + (fullTableMatch ? 16 : 0) + nextColorChain * 5) *
            upgradeEffects.tipMultiplier) /
            6
        );
      } else {
        nextColorChain = 0;
        nextLastSeatColor = null;
      }

      soundFX.playSeatGuests();
      if (matchedSeats > 0) {
        window.setTimeout(() => soundFX.playColorSeatMatch(), 45);
      }

      const orderedCustomers = finalSlots.filter((c): c is SeatedCustomer => c !== null);
      const nextSlots = prev.slots.map((s) =>
        s.slotIndex === slotIndex
          ? {
              ...s,
              state: 'OCCUPIED' as const,
              seatColors: immediateSeatColors,
              seatStreaks: nextSeatStreaks,
              party: {
                ...party,
                customers: orderedCustomers,
                seatedSlots: finalSlots,
                seatMatchPopups,
                phase: 'READING_MENU' as const,
                phaseTimerSec: READ_MENU_SECONDS * arch.readMultiplier,
                phaseTotalSec: READ_MENU_SECONDS * arch.readMultiplier,
                hearts: Math.min(party.maxHearts, party.hearts + matchedSeats),
                secondsUntilHeartLoss: party.secondsUntilHeartLoss + SERVICE_BONUS_SECONDS,
                question: {
                  ...party.question,
                  tableLabel: `Table ${s.tableNumber}`,
                },
              },
            }
          : s
      );

      commitFloorState({
        ...prev,
        slots: nextSlots,
        waitingQueue: prev.waitingQueue.filter((p) => p.id !== partyId),
        floatingPopups: [...prev.floatingPopups, ...newFloatingPopups],
        lastSeatColor: nextLastSeatColor,
        colorChainCount: nextColorChain,
      });

      if (matchScore > 0) setScore((s) => s + matchScore);
      if (matchTips > 0) setShiftTipsEarned((t) => t + matchTips);
    },
    [shiftStatus, isTutorialOpen, showServerIntro, upgradeEffects.tipMultiplier, commitFloorState]
  );

  // Queue Drink Delivery
  const handleGiveDrink = useCallback(
    (target: DrinkTarget) => {
      if (!hasDrinkCooler) return;
      const prev = floorStateRef.current;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      if (!prev.coolerReady && !prev.server.carryingDrink) return;
      soundFX.playUiClick();
      setIsDrinkArmed(false);
      if (target.kind === 'WAITING') {
        enqueueServerTasks([{ type: 'DRINK_WAITING', partyId: target.partyId }]);
      } else {
        enqueueServerTasks([{ type: 'DRINK_TABLE', slotIndex: target.slotIndex }]);
      }
    },
    [hasDrinkCooler, enqueueServerTasks]
  );

  // Queue Host Podium (+1 heart to waiting queue after 7s use, 28s recharge) or walk there
  const handleUsePodium = useCallback(() => {
    if (!hasPodium) return;
    const prev = floorStateRef.current;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    if (prev.electricityOutage) {
      soundFX.playWrongPenalty();
      return;
    }
    soundFX.playUiClick();
    if (prev.podiumReady && prev.podiumActiveSec <= 0) {
      enqueueServerTasks([{ type: 'USE_PODIUM' }]);
    } else {
      enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'PODIUM' }]);
    }
  }, [hasPodium, shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

  // Queue Dessert Delivery (Lv41+)
  const handleGiveDessert = useCallback(
    (slotIndex: number) => {
      if (!hasDessertStand) return;
      const prev = floorStateRef.current;
      if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      const slot = prev.slots[slotIndex];
      if (!slot || slot.state !== 'OCCUPIED' || slot.party?.phase !== 'WAITING_DESSERT') return;
      soundFX.playUiClick();
      setIsDessertArmed(false);
      enqueueServerTasks([{ type: 'SERVE_DESSERT', slotIndex }]);
    },
    [hasDessertStand, shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]
  );

  // Queue Electricity Breaker Fix (Lv5+) or walk to panel
  const handleClickElectricityPanel = useCallback(() => {
    if (!hasElectricityPanel) return;
    const prev = floorStateRef.current;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    soundFX.playUiClick();
    if (prev.electricityOutage) {
      const fixTask: ServerTask = { type: 'FIX_ELECTRICITY' };
      if (prev.server.activeTask?.type === 'FIX_ELECTRICITY') return;
      commitFloorState({
        ...prev,
        server: {
          ...prev.server,
          activeTask: null,
          waypoints: [],
          taskWaitSec: 0,
          taskQueue: [fixTask],
        },
      });
    } else {
      enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'PANEL' }]);
    }
  }, [hasElectricityPanel, shiftStatus, isTutorialOpen, commitFloorState, enqueueServerTasks]);

  // Drag ready tray directly onto its matching table
  const handleDragServeTray = useCallback(
    (ticketId: string, slotIndex: number) => {
      const prev = floorStateRef.current;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      const passIdx = prev.passSlots.findIndex((t) => t !== null && t.id === ticketId && t.ready);
      const ticket = passIdx >= 0 ? prev.passSlots[passIdx] ?? undefined : undefined;
      const heldTicket = prev.server.heldTrays.find((t) => t.id === ticketId);
      const targetTicket = ticket || heldTicket;
      if (
        !targetTicket ||
        targetTicket.targetType === 'PACKAGING' ||
        targetTicket.slotIndex !== slotIndex
      ) {
        return;
      }

      soundFX.playUiClick();
      setSelectedTrayId(null);
      if (ticket) {
        enqueueServerTasks([
          { type: 'PICKUP_TRAY', ticketId: ticket.id, passSlotIndex: passIdx },
          { type: 'SERVE_TRAY', slotIndex },
        ]);
      } else {
        enqueueServerTasks([{ type: 'SERVE_TRAY', slotIndex }]);
      }
    },
    [enqueueServerTasks]
  );

  // Drag ready TO-GO tray onto Packaging Table
  const handleDragServePackaging = useCallback(
    (ticketId: string) => {
      const prev = floorStateRef.current;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      if (prev.packagingSlot) return;
      const passIdx = prev.passSlots.findIndex(
        (t) => t !== null && t.id === ticketId && t.ready && t.targetType === 'PACKAGING'
      );
      const passTicket = passIdx >= 0 ? prev.passSlots[passIdx] ?? undefined : undefined;
      const heldTicket = prev.server.heldTrays.find(
        (t) => t.id === ticketId && t.targetType === 'PACKAGING'
      );
      if (!passTicket && !heldTicket) return;

      soundFX.playUiClick();
      setSelectedTrayId(null);
      if (passTicket) {
        enqueueServerTasks([
          { type: 'PICKUP_TRAY', ticketId: passTicket.id, passSlotIndex: passIdx },
          { type: 'SERVE_PACKAGING' },
        ]);
      } else {
        enqueueServerTasks([{ type: 'SERVE_PACKAGING' }]);
      }
    },
    [enqueueServerTasks]
  );

  // Answer ringing phone (or reopen active call Menu Book), or walk to phone desk
  const handleClickPhone = useCallback(() => {
    const prev = floorStateRef.current;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    if (prev.electricityOutage) {
      soundFX.playWrongPenalty();
      return;
    }
    soundFX.playUiClick();
    const call = prev.activePhoneCall;
    if (call && (call.stage === 'RINGING' || call.stage === 'ANSWERED')) {
      enqueueServerTasks([{ type: 'ANSWER_PHONE', phoneOrderId: call.id }]);
    } else {
      enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'PHONE' }]);
    }
  }, [shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

  // Click Packaging Table to deliver held/ready TO-GO tray, or walk to packaging counter
  const handleClickPackagingTable = useCallback(() => {
    const prev = floorStateRef.current;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    if (prev.electricityOutage) {
      soundFX.playWrongPenalty();
      return;
    }
    if (prev.packagingSlot) {
      soundFX.playUiClick();
      enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'PACKAGING' }]);
      return;
    }

    const heldToGo = prev.server.heldTrays.find((t) => t.targetType === 'PACKAGING');
    if (heldToGo) {
      soundFX.playUiClick();
      setSelectedTrayId(null);
      enqueueServerTasks([{ type: 'SERVE_PACKAGING' }]);
      return;
    }

    const passIdx = prev.passSlots.findIndex(
      (t) => t !== null && t.ready && t.targetType === 'PACKAGING'
    );
    const passTicket = passIdx >= 0 ? prev.passSlots[passIdx] ?? undefined : undefined;
    if (!passTicket) {
      soundFX.playUiClick();
      enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'PACKAGING' }]);
      return;
    }

    const pickupAlreadyQueued =
      (prev.server.activeTask?.type === 'PICKUP_TRAY' &&
        prev.server.activeTask.ticketId === passTicket.id) ||
      prev.server.taskQueue.some(
        (t) => t.type === 'PICKUP_TRAY' && t.ticketId === passTicket.id
      );

    soundFX.playUiClick();
    setSelectedTrayId(null);
    if (pickupAlreadyQueued) {
      enqueueServerTasks([{ type: 'SERVE_PACKAGING' }]);
    } else {
      enqueueServerTasks([
        { type: 'PICKUP_TRAY', ticketId: passTicket.id, passSlotIndex: passIdx },
        { type: 'SERVE_PACKAGING' },
      ]);
    }
  }, [shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

  // Select or queue Ready Tray pickup on Pass Counter (or walk to counter when hands full)
  const handleSelectReadyTray = useCallback(
    (ticketId: string | null) => {
      if (!ticketId) {
        setSelectedTrayId(null);
        return;
      }
      const prev = floorStateRef.current;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      const passIdx = prev.passSlots.findIndex((t) => t !== null && t.id === ticketId && t.ready);
      const ticket = passIdx >= 0 ? prev.passSlots[passIdx] ?? undefined : undefined;
      if (!ticket) return;
      const queuedPickups = prev.server.taskQueue.filter((t) => t.type === 'PICKUP_TRAY').length;
      const activePickup = prev.server.activeTask?.type === 'PICKUP_TRAY' ? 1 : 0;
      soundFX.playUiClick();
      if (prev.server.heldTrays.length + queuedPickups + activePickup < 2) {
        setSelectedTrayId(ticketId);
        enqueueServerTasks([{ type: 'PICKUP_TRAY', ticketId, passSlotIndex: passIdx }]);
      } else {
        enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'PASS', passSlotIndex: passIdx }]);
      }
    },
    [enqueueServerTasks]
  );

  // Click empty/cooking pass slot or pass counter slab to walk directly there (or pick up if ready)
  const handleClickPassSlot = useCallback(
    (passSlotIndex: number) => {
      const prev = floorStateRef.current;
      if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      soundFX.playUiClick();
      const ticket = passSlotIndex >= 0 ? prev.passSlots[passSlotIndex] ?? null : null;
      const queuedPickups = prev.server.taskQueue.filter((t) => t.type === 'PICKUP_TRAY').length;
      const activePickup = prev.server.activeTask?.type === 'PICKUP_TRAY' ? 1 : 0;
      if (ticket?.ready && prev.server.heldTrays.length + queuedPickups + activePickup < 2) {
        setSelectedTrayId(ticket.id);
        enqueueServerTasks([{ type: 'PICKUP_TRAY', ticketId: ticket.id, passSlotIndex }]);
      } else {
        enqueueServerTasks([
          {
            type: 'WALK_STATION',
            stationKind: 'PASS',
            passSlotIndex: passSlotIndex >= 0 ? passSlotIndex : undefined,
          },
        ]);
      }
    },
    [shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]
  );

  const handleClickCoolerStation = useCallback(() => {
    const prev = floorStateRef.current;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    if (prev.electricityOutage) {
      soundFX.playWrongPenalty();
      return;
    }
    soundFX.playUiClick();
    enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'COOLER' }]);
  }, [shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

  const handleClickDessertStation = useCallback(() => {
    const prev = floorStateRef.current;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    if (prev.electricityOutage) {
      soundFX.playWrongPenalty();
      return;
    }
    soundFX.playUiClick();
    enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'DESSERT' }]);
  }, [shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

  // Unified Table Click Handler
  const handleClickTable = useCallback(
    (slotIndex: number) => {
      const prev = floorStateRef.current;
      if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      const slot = prev.slots[slotIndex];
      if (!slot) return;

      // 1. If Drink is armed and table is occupied (not eating/celebrating) -> Serve drink!
      if (
        isDrinkArmed &&
        slot.state === 'OCCUPIED' &&
        slot.party &&
        slot.party.phase !== 'EATING' &&
        slot.party.phase !== 'EATING_DESSERT' &&
        slot.party.phase !== 'CELEBRATING_PAYMENT'
      ) {
        handleGiveDrink({ kind: 'TABLE', slotIndex });
        return;
      }

      // 2. Dirty table -> Queue BUS!
      if (slot.state === 'DIRTY') {
        soundFX.playUiClick();
        enqueueServerTasks([{ type: 'BUS', slotIndex }]);
        return;
      }

      if (slot.state === 'OCCUPIED' && slot.party) {
        const party = slot.party;

        // 3. Waiting for Dessert -> Serve dessert!
        if (party.phase === 'WAITING_DESSERT' && (isDessertArmed || hasDessertStand)) {
          handleGiveDessert(slotIndex);
          return;
        }

        // 4. Tourist asking for Photo -> prioritize PHOTO if not already queued
        const photoAlreadyQueued =
          (prev.server.activeTask?.type === 'PHOTO' && prev.server.activeTask.slotIndex === slotIndex) ||
          prev.server.taskQueue.some((t) => t.type === 'PHOTO' && t.slotIndex === slotIndex);
        if (party.photoPending && !photoAlreadyQueued) {
          soundFX.playUiClick();
          enqueueServerTasks([{ type: 'PHOTO', slotIndex }]);
          return;
        }

        // 5. Food Ready on Pass or Held by Server -> Queue pickup (if needed) + SERVE_TRAY
        if (party.phase === 'READY_TO_ORDER' && party.orderStatus === 'READY_ON_PASS') {
          const isHeld = prev.server.heldTrays.some((t) => t.slotIndex === slotIndex);
          const passIdx = prev.passSlots.findIndex(
            (t) => t !== null && t.slotIndex === slotIndex && t.ready
          );
          const passTicket = passIdx >= 0 ? prev.passSlots[passIdx] ?? undefined : undefined;
          const pickupAlreadyQueued =
            (prev.server.activeTask?.type === 'PICKUP_TRAY' &&
              passTicket &&
              prev.server.activeTask.ticketId === passTicket.id) ||
            prev.server.taskQueue.some(
              (t) => t.type === 'PICKUP_TRAY' && passTicket && t.ticketId === passTicket.id
            );

          setSelectedTrayId(null);
          if (isHeld || pickupAlreadyQueued) {
            soundFX.playUiClick();
            enqueueServerTasks([{ type: 'SERVE_TRAY', slotIndex }]);
            return;
          }
          if (passTicket) {
            soundFX.playUiClick();
            enqueueServerTasks([
              { type: 'PICKUP_TRAY', ticketId: passTicket.id, passSlotIndex: passIdx },
              { type: 'SERVE_TRAY', slotIndex },
            ]);
            return;
          }
        }

        // 6. Ready to Order -> Queue ORDER (Server walks over orthogonally and opens Menu Book!)
        if (party.phase === 'READY_TO_ORDER' && party.orderStatus === 'WAITING_ORDER') {
          soundFX.playUiClick();
          enqueueServerTasks([{ type: 'ORDER', slotIndex }]);
          return;
        }
      }

      // 7. Table currently needs nothing or is empty -> walk directly to its interaction spot
      soundFX.playUiClick();
      enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'TABLE', slotIndex }]);
    },
    [
      shiftStatus,
      isTutorialOpen,
      showServerIntro,
      isDrinkArmed,
      isDessertArmed,
      hasDessertStand,
      handleGiveDrink,
      handleGiveDessert,
      enqueueServerTasks,
    ]
  );

  // Open Floor Click-to-Move Handler
  const handleClickFloor = useCallback(
    (svgX: number, svgY: number) => {
      const prev = floorStateRef.current;
      if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;

      const extraObstacles: ObstacleRect[] = hasPhoneOrders ? [TAKEOUT_STATIONS_OBSTACLE] : [];
      const dest = resolveWalkableFloorPoint(svgX, svgY, prev.slots, extraObstacles);
      if (!dest) return;

      soundFX.playUiClick();
      const nextRing = {
        id: `tap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        x: dest.x,
        y: dest.y,
        elapsedSec: 0,
        durationSec: 0.55,
      };
      const moveTask: ServerTask = { type: 'MOVE_TO', x: dest.x, y: dest.y };

      if (!prev.server.activeTask || prev.server.activeTask.type === 'MOVE_TO') {
        const waypoints = computeServerWaypoints(
          prev.server.x,
          prev.server.y,
          dest.x,
          dest.y,
          prev.slots,
          extraObstacles
        );
        commitFloorState({
          ...prev,
          floorTapRing: nextRing,
          server: {
            ...prev.server,
            activeTask: moveTask,
            waypoints,
            taskWaitSec: 0,
          },
        });
      } else {
        const queueCopy: ServerTask[] = prev.server.taskQueue.filter(
          (t) => t.type !== 'MOVE_TO'
        );
        if (queueCopy.length < 6) {
          queueCopy.push(moveTask);
        }
        commitFloorState({
          ...prev,
          floorTapRing: nextRing,
          server: {
            ...prev.server,
            taskQueue: queueCopy,
          },
        });
      }
    },
    [shiftStatus, isTutorialOpen, showServerIntro, hasPhoneOrders, commitFloorState]
  );

  // ============================================================================
  // SMOOTH 60FPS SIMULATION LOOP (Orthogonal Worker Pathing, Chef Pass, Pacing)
  // ============================================================================
  useEffect(() => {
    if (screen !== 'PLAYING' || shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro) return;

    let cancelled = false;
    let rafId = 0;
    let lastTimestamp = performance.now();

    const stepSimulation = (now: number) => {
      if (cancelled) return;
      const rawDt = (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      // Smoothly clamp dt to prevent frame-hitch dashing while keeping constant 720 px/s server speed!
      const dt = Math.min(0.033, Math.max(0.001, rawDt));

      const prev = floorStateRef.current;

      // 0. Starting Period (3s floor diff preview before arrivals & timers begin)
      if (prev.startingPeriodSec > 0) {
        const nextStartingPeriod = Math.max(0, prev.startingPeriodSec - dt);
        let nextWaitingSP = prev.waitingQueue;
        let nextPendingSP = prev.pendingParties;
        let nextSpawnTimerSP = prev.spawnTimerSec;
        let spawnedStartParty = false;

        if (nextStartingPeriod <= 0 && nextWaitingSP.length === 0 && nextPendingSP.length > 0) {
          const firstSpec = nextPendingSP[0];
          nextPendingSP = nextPendingSP.slice(1);
          nextWaitingSP = [
            createWaitingParty(
              firstSpec,
              effectiveLevelConfig,
              customSession,
              activeHeartIntervalSec,
              rngRef.current
            ),
          ];
          spawnedStartParty = true;
          if (nextPendingSP.length > 0) {
            const caps = prev.slots.map((s) => s.capacity);
            const firstInterval =
              getBalancedPartyIntervalMs(
                shiftProfile.spawnIntervalMs,
                caps,
                nextPendingSP[0].weightTier
              ) / 1000;
            nextSpawnTimerSP = Math.min(6.4, firstInterval * 0.55);
          }
        }

        commitFloorState({
          ...prev,
          startingPeriodSec: nextStartingPeriod,
          waitingQueue: nextWaitingSP,
          pendingParties: nextPendingSP,
          spawnTimerSec: nextSpawnTimerSP,
          floatingPopups: [],
          floorTapRing: null,
        });
        if (spawnedStartParty) soundFX.playGuestArrive();

        if (!cancelled) {
          rafId = window.requestAnimationFrame(stepSimulation);
        }
        return;
      }

      const menuOpenNow = isMenuOpenRef.current;
      const wiringModalNow = isWiringModalOpenRef.current;
      let nextOutage = prev.electricityOutage;
      let nextTriggered = prev.electricityTriggered;
      let nextElectricityDelaySec = prev.electricityTriggerDelaySec;
      let outageJustStarted = false;
      const soundEvents: Array<() => void> = [];

      // Trigger Electricity Issue at a random moment between the 1st and last customer (Lv 5+)
      if (hasElectricityPanel && !nextTriggered && !nextOutage) {
        const spawnedPartiesPrev = Math.max(0, prev.totalTableParties - prev.pendingParties.length);
        const occupiedPrev = prev.slots.filter((s) => s.state === 'OCCUPIED' && s.party);
        const hasLiveCustomersPrev =
          prev.pendingParties.length > 0 || prev.waitingQueue.length > 0 || occupiedPrev.length > 0;

        if (hasLiveCustomersPrev && spawnedPartiesPrev >= prev.electricityTriggerParty) {
          nextElectricityDelaySec -= dt;
          const isFinalTableClosing =
            prev.pendingParties.length === 0 &&
            prev.waitingQueue.length === 0 &&
            occupiedPrev.length === 1 &&
            (occupiedPrev[0].party?.phase === 'CELEBRATING_PAYMENT' ||
              occupiedPrev[0].party?.phase === 'WAITING_DESSERT' ||
              (occupiedPrev[0].party?.phase === 'EATING' &&
                (occupiedPrev[0].party?.phaseTimerSec ?? 99) <= 1.2));
          if (nextElectricityDelaySec <= 0 || isFinalTableClosing) {
            nextOutage = true;
            nextTriggered = true;
            outageJustStarted = true;
            soundEvents.push(() => soundFX.playPowerOutage());
          }
        }
      }

      // During an Electricity Outage, patience drains actively to force immediate resolution while appliances & eating stall!
      const slowPatienceDt = nextOutage
        ? wiringModalNow
          ? dt * 0.55
          : dt * 1.25
        : menuOpenNow
        ? dt * 0.4
        : dt;
      const spawnDt = nextOutage ? 0 : menuOpenNow ? dt * 0.55 : dt;
      const activeDeviceDt = nextOutage ? 0 : dt;
      const serverDt = dt;

      let nextAngry = prev.angryDepartures;
      let nextSlots = prev.slots.map((s) => ({ ...s }));
      let nextWaiting = [...prev.waitingQueue];
      let nextPending = [...prev.pendingParties];
      let nextSpawnTimer = prev.spawnTimerSec;
      let nextPendingPhoneCalls = prev.pendingPhoneCalls;
      const nextPhoneMilestones = prev.phoneTriggerMilestones.map((m) => ({ ...m }));
      let skippedPhoneCalls = 0;
      let nextPhoneCall = prev.activePhoneCall ? { ...prev.activePhoneCall } : null;
      let nextPackagingSlot = prev.packagingSlot ? { ...prev.packagingSlot } : null;
      const nextFloatingPopups = tickFloatingPopups(prev.floatingPopups, dt);
      const nextFloorTapRing =
        prev.floorTapRing && prev.floorTapRing.elapsedSec + dt < prev.floorTapRing.durationSec
          ? { ...prev.floorTapRing, elapsedSec: prev.floorTapRing.elapsedSec + dt }
          : null;
      const nextPassSlots: Array<CookingTicket | null> = prev.passSlots.map((t) =>
        t ? { ...t } : null
      );
      let nextCoolerReady = prev.coolerReady;
      let nextCoolerCooldown = prev.coolerCooldownSec;
      let nextPodiumReady = prev.podiumReady;
      let nextPodiumCooldown = prev.podiumCooldownSec;
      let nextPodiumActiveSec = prev.podiumActiveSec;
      let nextActionChain = {
        ...prev.actionChain,
        visibleSec: Math.max(0, prev.actionChain.visibleSec - dt),
      };
      const nextChef: ChefWorkerState = {
        ...prev.chef,
        bellGlowSec: Math.max(0, prev.chef.bellGlowSec - dt),
        activeOrder: prev.chef.activeOrder ? { ...prev.chef.activeOrder } : null,
        carryingOrder: prev.chef.carryingOrder ? { ...prev.chef.carryingOrder } : null,
        orderQueue: prev.chef.orderQueue.map((t) => ({ ...t })),
      };
      const nextServer: ServerWorkerState = {
        ...prev.server,
        heldTrays: [...prev.server.heldTrays],
        waypoints: [...prev.server.waypoints],
        taskQueue: [...prev.server.taskQueue],
        cameraFlashSec: Math.max(0, prev.server.cameraFlashSec - dt),
      };

      const extraObstacles: ObstacleRect[] = hasPhoneOrders ? [TAKEOUT_STATIONS_OBSTACLE] : [];
      let scoreDelta = 0;
      let tipsDelta = 0;
      let servedDelta = 0;
      let openMenuSlot: number | null = null;
      let openPhoneMenu = false;
      let openWiringModal = false;

      const advanceChain = (type: ChainActionType) => {
        const nextCount = nextActionChain.type === type ? nextActionChain.count + 1 : 1;
        nextActionChain = {
          type,
          count: nextCount,
          visibleSec: nextCount >= 2 ? 1.85 : 0,
        };
        if (nextCount >= 2) {
          scoreDelta += Math.floor((30 * nextCount) / 6);
          tipsDelta += Math.floor((5 * nextCount * upgradeEffects.tipMultiplier) / 6);
          soundEvents.push(() => soundFX.playActionChain(nextCount));
        }
      };

      // 1. Waiting Queue Patience
      const survivingWaiting: CustomerParty[] = [];
      for (const party of nextWaiting) {
        let timeLeft = party.secondsUntilHeartLoss - slowPatienceDt;
        let hearts = party.hearts;
        if (timeLeft <= 0) {
          hearts -= 1;
          timeLeft += activeHeartIntervalSec;
        }
        const nextHappyTimer =
          party.happyTimerSec && party.happyTimerSec > 0
            ? Math.max(0, party.happyTimerSec - dt)
            : undefined;
        if (hearts <= 0) {
          nextAngry += 1;
        } else {
          survivingWaiting.push({
            ...party,
            hearts,
            secondsUntilHeartLoss: timeLeft,
            happyTimerSec: nextHappyTimer,
          });
        }
      }
      nextWaiting = survivingWaiting;

      // 2. Spawn Next Party from Deck
      if (nextPending.length > 0 && nextWaiting.length < MAX_WAITING_QUEUE) {
        nextSpawnTimer -= spawnDt;
        if (nextSpawnTimer <= 0) {
          const nextSpec = nextPending[0];
          nextPending = nextPending.slice(1);
          const spawned = createWaitingParty(
            nextSpec,
            effectiveLevelConfig,
            customSession,
            activeHeartIntervalSec,
            rngRef.current
          );
          nextWaiting.push(spawned);
          soundEvents.push(() => soundFX.playGuestArrive());

          if (nextPending.length > 0) {
            const caps = nextSlots.map((s) => s.capacity);
            nextSpawnTimer =
              getBalancedPartyIntervalMs(
                shiftProfile.spawnIntervalMs,
                caps,
                nextPending[0].weightTier,
                {
                  levelNumber: effectiveLevelConfig.levelNumber,
                  difficulty: selectedDifficulty,
                  levelType: effectiveLevelConfig.type,
                  hasPhoneOrders,
                  hasDessertStand,
                }
              ) / 1000;
          }
        }
      }

      // 3. Tick Chef Cooking, Orthogonal Delivery Walk, & Pass-Full Waiting
      const stepChefAlong = (destX: number, destY: number, maxStep: number) => {
        const dx = destX - nextChef.x;
        const dy = destY - nextChef.y;
        if (Math.abs(dx) >= Math.abs(dy)) {
          if (Math.abs(dx) > 0.5) nextChef.direction = dx < 0 ? 'left' : 'right';
          if (Math.abs(dx) <= maxStep) {
            nextChef.x = destX;
          } else {
            nextChef.x += Math.sign(dx) * maxStep;
          }
        } else {
          if (Math.abs(dy) > 0.5) nextChef.direction = dy < 0 ? 'up' : 'down';
          if (Math.abs(dy) <= maxStep) {
            nextChef.y = destY;
          } else {
            nextChef.y += Math.sign(dy) * maxStep;
          }
        }
      };

      if (nextChef.state === 'IDLE') {
        nextChef.x = CHEF_STOVE_X;
        nextChef.y = CHEF_STOVE_Y;
        nextChef.direction = 'down';
        const hasOpenSlot = nextPassSlots.some((s) => s === null);
        if (!nextOutage && hasOpenSlot && nextChef.orderQueue.length > 0) {
          const nextOrder = nextChef.orderQueue.shift()!;
          nextChef.activeOrder = nextOrder;
          nextChef.dishName = nextOrder.dishName;
          nextChef.state = 'COOKING';
        } else {
          nextChef.dishName = null;
        }
      } else if (nextChef.state === 'COOKING') {
        nextChef.x = CHEF_STOVE_X;
        nextChef.y = CHEF_STOVE_Y;
        nextChef.direction = 'up';
        if (!nextChef.activeOrder) {
          nextChef.state = 'IDLE';
          nextChef.dishName = null;
        } else {
          nextChef.activeOrder.remainingCookSec = Math.max(
            0,
            nextChef.activeOrder.remainingCookSec - activeDeviceDt
          );
          if (nextChef.activeOrder.remainingCookSec <= 0) {
            const dropIdx = nextPassSlots.findIndex((s) => s === null);
            if (dropIdx !== -1) {
              nextChef.carryingOrder = {
                ...nextChef.activeOrder,
                remainingCookSec: 0,
                ready: true,
              };
              nextChef.activeOrder = null;
              nextChef.targetPassSlot = dropIdx;
              nextChef.state = 'WALKING_TO_PASS';
            }
          }
        }
      } else if (nextChef.state === 'WALKING_TO_PASS') {
        if (!nextChef.carryingOrder) {
          nextChef.targetPassSlot = null;
          nextChef.dishName = null;
          nextChef.state = 'WALKING_TO_STOVE';
        } else {
          let targetSlot = nextChef.targetPassSlot;
          if (targetSlot === null || nextPassSlots[targetSlot] !== null) {
            const fallbackIdx = nextPassSlots.findIndex((s) => s === null);
            targetSlot = fallbackIdx !== -1 ? fallbackIdx : null;
            nextChef.targetPassSlot = targetSlot;
          }
          if (targetSlot !== null) {
            const targetY = PASS_DROP_Y[targetSlot] ?? PASS_DROP_Y[0];
            const stepDist = CHEF_SPEED_PX_PER_SEC * dt;
            if (Math.abs(nextChef.y - targetY) > 1) {
              if (Math.abs(nextChef.x - CHEF_AISLE_X) > 1) {
                stepChefAlong(CHEF_AISLE_X, nextChef.y, stepDist);
              } else {
                nextChef.x = CHEF_AISLE_X;
                stepChefAlong(CHEF_AISLE_X, targetY, stepDist);
              }
            } else {
              nextChef.y = targetY;
              stepChefAlong(CHEF_PLACE_X, targetY, stepDist);
            }

            if (
              Math.abs(nextChef.x - CHEF_PLACE_X) <= 1 &&
              Math.abs(nextChef.y - targetY) <= 1
            ) {
              nextChef.x = CHEF_PLACE_X;
              nextChef.y = targetY;
              nextChef.direction = 'left';
              const placedTicket: CookingTicket = {
                ...nextChef.carryingOrder,
                remainingCookSec: 0,
                ready: true,
              };
              nextPassSlots[targetSlot] = placedTicket;
              nextChef.bellGlowSec = 1.4;
              soundEvents.push(() => soundFX.playKitchenReady());
              if (
                placedTicket.targetType === 'PACKAGING' &&
                nextPhoneCall &&
                nextPhoneCall.id === placedTicket.phoneOrderId
              ) {
                nextPhoneCall.stage = 'READY_ON_PASS';
              } else {
                const slot = nextSlots[placedTicket.slotIndex];
                if (slot?.state === 'OCCUPIED' && slot.party?.id === placedTicket.partyId) {
                  nextSlots[placedTicket.slotIndex] = {
                    ...slot,
                    party: {
                      ...slot.party,
                      orderStatus: 'READY_ON_PASS',
                    },
                  };
                }
              }
              nextChef.carryingOrder = null;
              nextChef.targetPassSlot = null;
              nextChef.dishName = null;
              nextChef.state = 'WALKING_TO_STOVE';
            }
          }
        }
      } else if (nextChef.state === 'WALKING_TO_STOVE') {
        const stepDist = CHEF_SPEED_PX_PER_SEC * dt;
        if (Math.abs(nextChef.y - CHEF_STOVE_Y) > 1) {
          if (Math.abs(nextChef.x - CHEF_AISLE_X) > 1) {
            stepChefAlong(CHEF_AISLE_X, nextChef.y, stepDist);
          } else {
            nextChef.x = CHEF_AISLE_X;
            stepChefAlong(CHEF_AISLE_X, CHEF_STOVE_Y, stepDist);
          }
        } else {
          nextChef.y = CHEF_STOVE_Y;
          stepChefAlong(CHEF_STOVE_X, CHEF_STOVE_Y, stepDist);
        }

        if (
          Math.abs(nextChef.x - CHEF_STOVE_X) <= 1 &&
          Math.abs(nextChef.y - CHEF_STOVE_Y) <= 1
        ) {
          nextChef.x = CHEF_STOVE_X;
          nextChef.y = CHEF_STOVE_Y;
          nextChef.direction = 'down';
          nextChef.state = 'IDLE';
        }
      }

      // 3b. Tick Telephone Takeout Orders, Hidden 10s Ring Penalty & Packaging Table Animation

      if (hasPhoneOrders && nextPendingPhoneCalls > 0 && !nextPhoneCall && !nextPackagingSlot && !nextOutage) {
        const spawnedPartiesNow = Math.max(0, prev.totalTableParties - nextPending.length);
        const occupiedNow = nextSlots.filter((s) => s.state === 'OCCUPIED' && s.party);
        const hasLiveDineIn =
          nextPending.length > 0 || nextWaiting.length > 0 || occupiedNow.length > 0;

        if (!hasLiveDineIn) {
          // Never initiate a new phone call after the last dine-in customer has departed
          skippedPhoneCalls = nextPendingPhoneCalls;
          nextPendingPhoneCalls = 0;
          nextPhoneMilestones.length = 0;
        } else {
          const milestone = nextPhoneMilestones[0];
          if (milestone && spawnedPartiesNow >= milestone.afterParty) {
            milestone.delaySec -= spawnDt;
            const lastParty = occupiedNow[0]?.party;
            const isLastCustomerClosing =
              nextPending.length === 0 &&
              nextWaiting.length === 0 &&
              occupiedNow.length <= 1 &&
              (!lastParty ||
                lastParty.phase === 'CELEBRATING_PAYMENT' ||
                lastParty.phase === 'WAITING_DESSERT' ||
                (lastParty.phase === 'EATING' && lastParty.phaseTimerSec <= 1.5));
            if (isLastCustomerClosing) {
              milestone.delaySec = 0;
            }
            if (milestone.delaySec <= 0) {
              nextPhoneMilestones.shift();
              nextPendingPhoneCalls -= 1;
              nextPhoneCall = createIncomingPhoneCall(
                effectiveLevelConfig,
                activeHeartIntervalSec,
                rngRef.current
              );
              soundEvents.push(() => soundFX.playPhoneRing());
            }
          }
        }
      }

      let triggerRingAnnoyance = false;
      if (nextPhoneCall && nextPhoneCall.stage === 'RINGING') {
        if (!nextOutage) {
          const prevRingPhase = Math.floor(
            nextPhoneCall.ringSoundCooldownSec / PHONE_RING_SOUND_INTERVAL_SEC
          );
          nextPhoneCall.ringSoundCooldownSec += dt;
          if (
            Math.floor(nextPhoneCall.ringSoundCooldownSec / PHONE_RING_SOUND_INTERVAL_SEC) >
            prevRingPhase
          ) {
            soundEvents.push(() => soundFX.playPhoneRing());
          }
        }

        nextPhoneCall.unansweredRingTimerSec += slowPatienceDt;
        if (nextPhoneCall.unansweredRingTimerSec >= PHONE_RING_ANNOYANCE_INTERVAL_SEC) {
          nextPhoneCall.unansweredRingTimerSec -= PHONE_RING_ANNOYANCE_INTERVAL_SEC;
          triggerRingAnnoyance = true;
        }
      }

      if (nextPhoneCall) {
        const phoneMenuBlocking =
          isPhoneMenuOpenRef.current && nextPhoneCall.stage === 'ANSWERED';
        const phoneDrainDt = nextOutage
          ? wiringModalNow
            ? dt * 0.45
            : dt * 0.9
          : phoneMenuBlocking
          ? 0
          : menuOpenNow
          ? dt * 0.4
          : dt;
        nextPhoneCall.secondsUntilHeartLoss -= phoneDrainDt;
        if (nextPhoneCall.secondsUntilHeartLoss <= 0) {
          nextPhoneCall.hearts -= 1;
          nextPhoneCall.secondsUntilHeartLoss += activeHeartIntervalSec * 2;
        }
        if (nextPhoneCall.hearts <= 0) {
          const deadPhoneId = nextPhoneCall.id;
          nextAngry += 1;
          nextPhoneCall = null;
          nextFloatingPopups.push(
            createAlertFloatingPopup(FLOOR_COORDS.PHONE_X, FLOOR_COORDS.PHONE_Y - 50, '✕')
          );
          soundEvents.push(() => soundFX.playPhoneHangup());
          for (let pIdx = 0; pIdx < nextPassSlots.length; pIdx++) {
            if (nextPassSlots[pIdx]?.phoneOrderId === deadPhoneId) {
              nextPassSlots[pIdx] = null;
            }
          }
          nextChef.orderQueue = nextChef.orderQueue.filter((t) => t.phoneOrderId !== deadPhoneId);
          if (nextChef.activeOrder?.phoneOrderId === deadPhoneId) {
            nextChef.activeOrder = null;
            nextChef.dishName = null;
            nextChef.state = 'IDLE';
          }
          if (nextChef.carryingOrder?.phoneOrderId === deadPhoneId) {
            nextChef.carryingOrder = null;
            nextChef.targetPassSlot = null;
            nextChef.dishName = null;
            nextChef.state = 'WALKING_TO_STOVE';
          }
          nextServer.heldTrays = nextServer.heldTrays.filter(
            (t) => t.phoneOrderId !== deadPhoneId
          );
        }
      }

      if (nextPackagingSlot) {
        nextPackagingSlot.timerSec -= activeDeviceDt;
        if (nextPackagingSlot.timerSec <= 0) {
          scoreDelta += nextPackagingSlot.payoutAmount;
          tipsDelta += nextPackagingSlot.tipsAmount;
          servedDelta += 1;
          nextFloatingPopups.push(
            createCheckoutFloatingPopup(
              FLOOR_COORDS.PACKAGING_X,
              FLOOR_COORDS.PACKAGING_Y - 50,
              nextPackagingSlot.payoutAmount
            )
          );
          nextPackagingSlot = null;
          soundEvents.push(() => {
            soundFX.playPackagingComplete();
            soundFX.playChaChing();
          });
        }
      }

      if (triggerRingAnnoyance) {
        const hasSittingGuests = nextSlots.some(
          (s) => s.state === 'OCCUPIED' && s.party && s.party.phase !== 'CELEBRATING_PAYMENT'
        );
        if (hasSittingGuests) {
          soundEvents.push(() => soundFX.playRingAnnoyance());
        }
      }

      // 4. Tick Seated Tables (Seat match popups, Annoyance reactions, Archetypes, Tourist photos, Eating -> 1s Happy Payment -> Dirty)
      nextSlots = nextSlots.map((slot) => {
        if (slot.state !== 'OCCUPIED' || !slot.party) return slot;
        let party = slot.party;
        const arch = ARCHETYPE_RULES[party.archetype];

        if (party.annoyedTimerSec && party.annoyedTimerSec > 0) {
          const nextAnnoyed = party.annoyedTimerSec - dt;
          party = {
            ...party,
            annoyedTimerSec: nextAnnoyed > 0 ? nextAnnoyed : undefined,
          };
        }

        if (triggerRingAnnoyance && party.phase !== 'CELEBRATING_PAYMENT') {
          const isEatingPhase = party.phase === 'EATING' || party.phase === 'EATING_DESSERT';
          const reducedHearts = party.hearts - 1;
          if (!isEatingPhase && reducedHearts <= 0) {
            nextAngry += 1;
            for (let pIdx = 0; pIdx < nextPassSlots.length; pIdx++) {
              if (nextPassSlots[pIdx]?.partyId === party.id) {
                nextPassSlots[pIdx] = null;
              }
            }
            nextChef.orderQueue = nextChef.orderQueue.filter((t) => t.partyId !== party.id);
            if (nextChef.activeOrder?.partyId === party.id) {
              nextChef.activeOrder = null;
              nextChef.dishName = null;
              nextChef.state = 'IDLE';
            }
            if (nextChef.carryingOrder?.partyId === party.id) {
              nextChef.carryingOrder = null;
              nextChef.targetPassSlot = null;
              nextChef.dishName = null;
              nextChef.state = 'WALKING_TO_STOVE';
            }
            nextServer.heldTrays = nextServer.heldTrays.filter((t) => t.partyId !== party.id);
            return {
              ...slot,
              state: 'EMPTY' as const,
              party: null,
            };
          }
          party = {
            ...party,
            hearts: Math.max(1, reducedHearts),
            annoyedTimerSec: ANNOYED_FACE_DURATION_SEC,
          };
        }

        // Tick per-seat Happy match popups
        if (party.seatMatchPopups) {
          let anyActivePopup = false;
          const tickedPopups = party.seatMatchPopups.map((mp) => {
            if (!mp) return null;
            const nextT = mp.timerSec - dt;
            if (nextT <= 0) return null;
            anyActivePopup = true;
            return { ...mp, timerSec: nextT };
          });
          party = {
            ...party,
            seatMatchPopups: anyActivePopup ? tickedPopups : undefined,
          };
        }

        // Tourist photo trigger check
        let photoPending = party.photoPending;
        let photoCooldownSec = party.photoCooldownSec;
        if (
          arch.asksForPhotos &&
          !party.photoCompleted &&
          !photoPending &&
          party.phase !== 'EATING' &&
          party.phase !== 'WAITING_DESSERT' &&
          party.phase !== 'EATING_DESSERT' &&
          party.phase !== 'CELEBRATING_PAYMENT'
        ) {
          photoCooldownSec -= slowPatienceDt;
          if (photoCooldownSec <= 0) {
            photoPending = true;
          }
        }

        if (party.phase === 'READING_MENU') {
          const nextTimer = party.phaseTimerSec - slowPatienceDt;
          if (nextTimer <= 0) {
            soundEvents.push(() => soundFX.playMenuDoneReading());
            return {
              ...slot,
              party: {
                ...party,
                photoPending,
                photoCooldownSec,
                phase: 'READY_TO_ORDER',
                orderStatus: 'WAITING_ORDER',
                phaseTimerSec: 0,
              },
            };
          }
          return {
            ...slot,
            party: {
              ...party,
              photoPending,
              photoCooldownSec,
              phaseTimerSec: nextTimer,
            },
          };
        }

        if (party.phase === 'READY_TO_ORDER') {
          if (menuOpenNow && selectedSlotIndexRef.current === slot.slotIndex) {
            return { ...slot, party };
          }
          const drainRate = slowPatienceDt * arch.patienceDrainMultiplier;
          let timeLeft = party.secondsUntilHeartLoss - drainRate;
          let hearts = party.hearts;
          if (timeLeft <= 0) {
            hearts -= 1;
            timeLeft += activeHeartIntervalSec;
          }
          if (hearts <= 0) {
            nextAngry += 1;
            for (let pIdx = 0; pIdx < nextPassSlots.length; pIdx++) {
              if (nextPassSlots[pIdx]?.partyId === party.id) {
                nextPassSlots[pIdx] = null;
              }
            }
            nextChef.orderQueue = nextChef.orderQueue.filter((t) => t.partyId !== party.id);
            if (nextChef.activeOrder?.partyId === party.id) {
              nextChef.activeOrder = null;
              nextChef.dishName = null;
              nextChef.state = 'IDLE';
            }
            if (nextChef.carryingOrder?.partyId === party.id) {
              nextChef.carryingOrder = null;
              nextChef.targetPassSlot = null;
              nextChef.dishName = null;
              nextChef.state = 'WALKING_TO_STOVE';
            }
            nextServer.heldTrays = nextServer.heldTrays.filter((t) => t.partyId !== party.id);
            return {
              ...slot,
              state: 'EMPTY' as const,
              party: null,
            };
          }
          return {
            ...slot,
            party: {
              ...party,
              photoPending,
              photoCooldownSec,
              hearts,
              secondsUntilHeartLoss: timeLeft,
            },
          };
        }

        if (party.phase === 'EATING') {
          const nextTimer = party.phaseTimerSec - activeDeviceDt;
          if (nextTimer <= 0) {
            if (party.wantsDessert && !party.dessertServed) {
              return {
                ...slot,
                party: {
                  ...party,
                  phase: 'WAITING_DESSERT' as const,
                  phaseTimerSec: 0,
                  secondsUntilHeartLoss: Math.max(
                    party.secondsUntilHeartLoss,
                    activeHeartIntervalSec * 0.85
                  ),
                },
              };
            }

            const perCust = party.perCustomerPayment ?? Math.floor(85 / 6);
            const totalBill = party.pendingCheckoutScore ?? perCust * party.size;
            const checkoutTips = party.pendingCheckoutTips ?? Math.floor(20 / 6);
            scoreDelta += totalBill;
            tipsDelta += checkoutTips;
            soundEvents.push(() => soundFX.playChaChing());

            const seats = getSeatOffsetsForCapacity(slot.capacity);
            const seatedList =
              party.seatedSlots ?? createInitialSeatedSlots(party.customers, slot.capacity);
            seats.forEach((seat, sIdx) => {
              if (!seatedList[sIdx]) return;
              nextFloatingPopups.push(
                createCheckoutFloatingPopup(
                  slot.x + seat.x + (seat.side === 'left' ? 2 : -2),
                  slot.y + seat.y - 58,
                  perCust
                )
              );
            });

            return {
              ...slot,
              party: {
                ...party,
                phase: 'CELEBRATING_PAYMENT' as const,
                phaseTimerSec: CELEBRATING_PAYMENT_SECONDS,
                phaseTotalSec: CELEBRATING_PAYMENT_SECONDS,
                perCustomerPayment: perCust,
              },
            };
          }
          return {
            ...slot,
            party: {
              ...party,
              phaseTimerSec: nextTimer,
            },
          };
        }

        if (party.phase === 'WAITING_DESSERT') {
          const drainRate = slowPatienceDt * arch.patienceDrainMultiplier;
          let timeLeft = party.secondsUntilHeartLoss - drainRate;
          let hearts = party.hearts;
          if (timeLeft <= 0) {
            hearts -= 1;
            timeLeft += activeHeartIntervalSec;
          }
          if (hearts <= 0) {
            nextAngry += 1;
            return {
              ...slot,
              state: 'EMPTY' as const,
              party: null,
            };
          }
          return {
            ...slot,
            party: {
              ...party,
              hearts,
              secondsUntilHeartLoss: timeLeft,
            },
          };
        }

        if (party.phase === 'EATING_DESSERT') {
          const nextTimer = party.phaseTimerSec - activeDeviceDt;
          if (nextTimer <= 0) {
            const perCust = party.perCustomerPayment ?? Math.floor(85 / 6);
            const dessertBonus = Math.floor(80 / 6);
            const finalPerCust = perCust + Math.floor(dessertBonus / Math.max(1, party.size));
            const totalBill = (party.pendingCheckoutScore ?? perCust * party.size) + dessertBonus;
            const dessertTip = Math.floor((15 * arch.tipMultiplier * upgradeEffects.tipMultiplier) / 6);
            const checkoutTips = (party.pendingCheckoutTips ?? Math.floor(20 / 6)) + dessertTip;
            scoreDelta += totalBill;
            tipsDelta += checkoutTips;
            soundEvents.push(() => soundFX.playChaChing());

            const seats = getSeatOffsetsForCapacity(slot.capacity);
            const seatedList =
              party.seatedSlots ?? createInitialSeatedSlots(party.customers, slot.capacity);
            seats.forEach((seat, sIdx) => {
              if (!seatedList[sIdx]) return;
              nextFloatingPopups.push(
                createCheckoutFloatingPopup(
                  slot.x + seat.x + (seat.side === 'left' ? 2 : -2),
                  slot.y + seat.y - 58,
                  finalPerCust
                )
              );
            });

            return {
              ...slot,
              party: {
                ...party,
                phase: 'CELEBRATING_PAYMENT' as const,
                phaseTimerSec: CELEBRATING_PAYMENT_SECONDS,
                phaseTotalSec: CELEBRATING_PAYMENT_SECONDS,
                perCustomerPayment: finalPerCust,
              },
            };
          }
          return {
            ...slot,
            party: {
              ...party,
              phaseTimerSec: nextTimer,
            },
          };
        }

        if (party.phase === 'CELEBRATING_PAYMENT') {
          const nextTimer = party.phaseTimerSec - activeDeviceDt;
          if (nextTimer <= 0) {
            return {
              ...slot,
              state: 'DIRTY' as const,
              party: null,
            };
          }
          return {
            ...slot,
            party: {
              ...party,
              phaseTimerSec: nextTimer,
            },
          };
        }

        return { ...slot, party };
      });

      // 5. Tick Drink Cooler & Host Podium Cooldowns
      if (hasDrinkCooler && !nextCoolerReady) {
        nextCoolerCooldown -= activeDeviceDt;
        if (nextCoolerCooldown <= 0) {
          nextCoolerReady = true;
          nextCoolerCooldown = 0;
        }
      }
      if (hasPodium && !nextPodiumReady && nextPodiumActiveSec <= 0) {
        nextPodiumCooldown -= activeDeviceDt;
        if (nextPodiumCooldown <= 0) {
          nextPodiumReady = true;
          nextPodiumCooldown = 0;
        }
      }

      // 6. Server Worker Strictly Orthogonal Waypoint Pathing & Task Execution
      const isTaskStillValid = (task: ServerTask): boolean => {
        switch (task.type) {
          case 'ORDER': {
            const s = nextSlots[task.slotIndex];
            return Boolean(
              s?.state === 'OCCUPIED' &&
                s.party?.phase === 'READY_TO_ORDER' &&
                s.party.orderStatus === 'WAITING_ORDER'
            );
          }
          case 'PHOTO': {
            const s = nextSlots[task.slotIndex];
            return Boolean(
              s?.state === 'OCCUPIED' &&
                s.party?.photoPending &&
                s.party.phase !== 'CELEBRATING_PAYMENT'
            );
          }
          case 'PICKUP_TRAY':
            return (
              nextServer.heldTrays.length < 2 &&
              nextPassSlots.some((t) => t !== null && t.id === task.ticketId && t.ready)
            );
          case 'SERVE_TRAY': {
            const s = nextSlots[task.slotIndex];
            const hasTray = nextServer.heldTrays.some((t) => t.slotIndex === task.slotIndex);
            return Boolean(s?.state === 'OCCUPIED' && s.party && hasTray);
          }
          case 'BUS':
            return nextSlots[task.slotIndex]?.state === 'DIRTY';
          case 'DRINK_WAITING':
            return (
              (nextCoolerReady || nextServer.carryingDrink) &&
              nextWaiting.some((w) => w.id === task.partyId)
            );
          case 'DRINK_TABLE': {
            const s = nextSlots[task.slotIndex];
            return Boolean(
              (nextCoolerReady || nextServer.carryingDrink) &&
                s?.state === 'OCCUPIED' &&
                s.party &&
                s.party.phase !== 'EATING' &&
                s.party.phase !== 'EATING_DESSERT' &&
                s.party.phase !== 'CELEBRATING_PAYMENT'
            );
          }
          case 'USE_PODIUM':
            return hasPodium && (nextPodiumReady || nextPodiumActiveSec > 0);
          case 'SERVE_DESSERT': {
            const s = nextSlots[task.slotIndex];
            return Boolean(s?.state === 'OCCUPIED' && s.party?.phase === 'WAITING_DESSERT');
          }
          case 'FIX_ELECTRICITY':
            return hasElectricityPanel && nextOutage;
          case 'ANSWER_PHONE':
            return Boolean(
              hasPhoneOrders &&
                nextPhoneCall &&
                nextPhoneCall.id === task.phoneOrderId &&
                (nextPhoneCall.stage === 'RINGING' || nextPhoneCall.stage === 'ANSWERED')
            );
          case 'SERVE_PACKAGING':
            return Boolean(
              hasPhoneOrders &&
                !nextPackagingSlot &&
                nextServer.heldTrays.some((t) => t.targetType === 'PACKAGING')
            );
          case 'MOVE_TO':
            return true;
          case 'WALK_STATION':
            return true;
        }
      };

      const mobileFloorPQ = getFloorPodiumAndQueueCoords(isMobileViewportRef.current);

      const getTaskDestination = (
        task: ServerTask,
        carryingDrinkFlag: boolean,
        carryingDessertFlag: boolean
      ): { x: number; y: number } => {
        if (task.type === 'WALK_STATION') {
          return resolveStationWalkDestination(
            task.stationKind,
            nextServer.x,
            nextServer.y,
            nextSlots,
            extraObstacles,
            task.slotIndex,
            task.passSlotIndex,
            isMobileViewportRef.current
          );
        }
        if (task.type === 'DRINK_WAITING' || task.type === 'DRINK_TABLE') {
          if (!carryingDrinkFlag) {
            return { x: FLOOR_COORDS.COOLER_WALK_X, y: FLOOR_COORDS.COOLER_WALK_Y };
          }
        }
        if (task.type === 'SERVE_DESSERT') {
          if (!carryingDessertFlag) {
            return { x: FLOOR_COORDS.DESSERT_WALK_X, y: FLOOR_COORDS.DESSERT_WALK_Y };
          }
        }
        if (task.type === 'USE_PODIUM') {
          return { x: mobileFloorPQ.podiumWalkX, y: mobileFloorPQ.podiumWalkY };
        }
        if (task.type === 'FIX_ELECTRICITY') {
          return { x: FLOOR_COORDS.PANEL_WALK_X, y: FLOOR_COORDS.PANEL_WALK_Y };
        }
        if (task.type === 'ANSWER_PHONE') {
          return { x: FLOOR_COORDS.PHONE_WALK_X, y: FLOOR_COORDS.PHONE_WALK_Y };
        }
        if (task.type === 'SERVE_PACKAGING') {
          return { x: FLOOR_COORDS.PACKAGING_WALK_X, y: FLOOR_COORDS.PACKAGING_WALK_Y };
        }
        if (
          task.type === 'ORDER' ||
          task.type === 'PHOTO' ||
          task.type === 'SERVE_TRAY' ||
          task.type === 'BUS' ||
          task.type === 'DRINK_TABLE' ||
          task.type === 'SERVE_DESSERT'
        ) {
          const targetSlot = nextSlots[task.slotIndex];
          if (!targetSlot) return { x: nextServer.x, y: nextServer.y };
          return getTableServiceAnchor(
            nextServer.x,
            nextServer.y,
            targetSlot,
            nextSlots,
            extraObstacles
          );
        }
        if (task.type === 'PICKUP_TRAY') {
          const actualIdx = nextPassSlots.findIndex((t) => t !== null && t.id === task.ticketId);
          const slotIdx = actualIdx >= 0 ? actualIdx : task.passSlotIndex;
          return {
            x: FLOOR_COORDS.PASS_WALK_X,
            y: PASS_DROP_Y[slotIdx] ?? FLOOR_COORDS.PASS_WALK_Y,
          };
        }
        if (task.type === 'MOVE_TO') {
          return { x: task.x, y: task.y };
        }
        const wIdx = nextWaiting.findIndex((p) => p.id === task.partyId);
        return {
          x: FLOOR_COORDS.WAITING_X + 74,
          y: mobileFloorPQ.waitingSlotY[wIdx >= 0 ? wIdx : 0] ?? mobileFloorPQ.waitingSlotY[0],
        };
      };

      while (!nextServer.activeTask && nextServer.taskQueue.length > 0) {
        const candidate = nextServer.taskQueue.shift()!;
        if (isTaskStillValid(candidate)) {
          nextServer.activeTask = candidate;
          nextServer.taskWaitSec = 0;
          const dest = getTaskDestination(
            candidate,
            nextServer.carryingDrink,
            nextServer.carryingDessert
          );
          nextServer.waypoints = computeServerWaypoints(
            nextServer.x,
            nextServer.y,
            dest.x,
            dest.y,
            nextSlots,
            extraObstacles
          );
        }
      }

      if (nextServer.activeTask && !isTaskStillValid(nextServer.activeTask)) {
        if (
          nextServer.activeTask.type === 'DRINK_WAITING' ||
          nextServer.activeTask.type === 'DRINK_TABLE'
        ) {
          nextServer.carryingDrink = false;
        }
        if (nextServer.activeTask.type === 'SERVE_DESSERT') {
          nextServer.carryingDessert = false;
        }
        nextServer.activeTask = null;
        nextServer.waypoints = [];
        nextServer.taskWaitSec = 0;
      }

      if (nextServer.activeTask) {
        const task = nextServer.activeTask;
        if (nextServer.taskWaitSec > 0) {
          nextServer.taskWaitSec -= serverDt;
          if (task.type === 'USE_PODIUM') {
            nextPodiumActiveSec = Math.max(0, nextServer.taskWaitSec);
          }
          if (nextServer.taskWaitSec <= 0) {
            nextServer.taskWaitSec = 0;
            if (task.type === 'PHOTO') {
              const s = nextSlots[task.slotIndex];
              if (s?.state === 'OCCUPIED' && s.party) {
                const photoTips = Math.floor((25 * upgradeEffects.tipMultiplier * 1.1) / 6);
                scoreDelta += Math.floor(100 / 6);
                tipsDelta += photoTips;
                nextSlots[task.slotIndex] = {
                  ...s,
                  party: {
                    ...s.party,
                    photoPending: false,
                    photoCompleted: true,
                    hearts: Math.min(s.party.maxHearts, s.party.hearts + 1),
                  },
                };
                const badgePt = getTableBadgeCoords(s);
                nextFloatingPopups.push(
                  createBadgeFloatingPopup(badgePt.x, badgePt.y, 'heart', '+1', 'gold')
                );
              }
            } else if (task.type === 'USE_PODIUM') {
              nextPodiumActiveSec = 0;
              nextPodiumCooldown = PODIUM_RECHARGE_SEC;
              nextWaiting = nextWaiting.map((p, wIdx) => {
                const wy =
                  mobileFloorPQ.waitingSlotY[wIdx] ??
                  mobileFloorPQ.waitingSlotY[mobileFloorPQ.waitingSlotY.length - 1];
                nextFloatingPopups.push(
                  createBadgeFloatingPopup(FLOOR_COORDS.WAITING_X, wy - 50, 'heart', '+1', 'heart')
                );
                return {
                  ...p,
                  hearts: Math.min(p.maxHearts, p.hearts + 1),
                  happyTimerSec: 1.0,
                };
              });
              soundEvents.push(() => soundFX.playPodiumChime());
            } else if (task.type === 'BUS') {
              const s = nextSlots[task.slotIndex];
              if (s?.state === 'DIRTY') {
                advanceChain('BUS');
                const busBase = Math.floor(45 / 6);
                scoreDelta += busBase + upgradeEffects.busBonusPoints;
                tipsDelta += Math.floor((6 * upgradeEffects.tipMultiplier) / 6);
                soundEvents.push(() => soundFX.playTakeDishes());
                nextSlots[task.slotIndex] = {
                  ...s,
                  state: 'EMPTY',
                  party: null,
                };
                if (upgradeEffects.busBonusPoints > 0) {
                  const badgePt = getTableBadgeCoords(s);
                  nextFloatingPopups.push(
                    createBadgeFloatingPopup(
                      badgePt.x,
                      badgePt.y,
                      'star',
                      `+${busBase + upgradeEffects.busBonusPoints}`,
                      'green'
                    )
                  );
                }
              }
            }
            nextServer.activeTask = null;
            nextServer.waypoints = [];
          }
        } else {
          let remainingStep = SERVER_SPEED_PX_PER_SEC * serverDt;
          while (remainingStep > 0 && nextServer.waypoints.length > 0) {
            const wp = nextServer.waypoints[0];
            const dx = wp.x - nextServer.x;
            const dy = wp.y - nextServer.y;
            const segDist = Math.abs(dx) + Math.abs(dy);

            if (Math.abs(dx) >= Math.abs(dy)) {
              if (Math.abs(dx) > 0.5) {
                const dir = dx < 0 ? 'left' : 'right';
                nextServer.facing = dir;
                nextServer.direction = dir;
              }
            } else if (Math.abs(dy) > 0.5) {
              nextServer.direction = dy < 0 ? 'up' : 'down';
            }

            if (segDist <= remainingStep) {
              nextServer.x = wp.x;
              nextServer.y = wp.y;
              nextServer.waypoints.shift();
              remainingStep -= segDist;
            } else {
              if (Math.abs(dx) >= Math.abs(dy)) {
                nextServer.x += Math.sign(dx) * remainingStep;
              } else {
                nextServer.y += Math.sign(dy) * remainingStep;
              }
              remainingStep = 0;
            }
          }

          if (nextServer.waypoints.length === 0) {
            const pickingUpDrinkNow =
              (task.type === 'DRINK_WAITING' || task.type === 'DRINK_TABLE') &&
              !nextServer.carryingDrink;
            const pickingUpDessertNow =
              task.type === 'SERVE_DESSERT' && !nextServer.carryingDessert;

            // Face cleanly toward the counter/table upon arrival
            if (task.type === 'WALK_STATION') {
              const arr = resolveStationArrivalFacing(
                task.stationKind,
                nextServer.y,
                nextSlots,
                task.slotIndex
              );
              nextServer.direction = arr.direction;
              if (arr.facing) nextServer.facing = arr.facing;
            } else if (pickingUpDrinkNow || pickingUpDessertNow || task.type === 'PICKUP_TRAY' || task.type === 'FIX_ELECTRICITY') {
              nextServer.direction = 'right';
              nextServer.facing = 'right';
            } else if (task.type === 'ANSWER_PHONE' || task.type === 'SERVE_PACKAGING') {
              nextServer.direction = 'down';
            } else if ('slotIndex' in task && task.slotIndex !== undefined) {
              const targetSl = nextSlots[task.slotIndex];
              if (targetSl) {
                nextServer.direction = targetSl.y >= nextServer.y ? 'down' : 'up';
              }
            } else if (task.type === 'MOVE_TO') {
              // Keep current arrival facing direction on open floor
            } else {
              nextServer.direction = 'left';
              nextServer.facing = 'left';
            }

            if (task.type === 'MOVE_TO') {
              nextServer.activeTask = null;
            } else if (task.type === 'WALK_STATION') {
              // Execute if an actionable task became ready at this station upon arrival; otherwise stay idle facing station
              if (task.stationKind === 'TABLE' && task.slotIndex !== undefined) {
                const sIdx = task.slotIndex;
                const s = nextSlots[sIdx];
                if (s?.state === 'DIRTY') {
                  nextServer.activeTask = { type: 'BUS', slotIndex: sIdx };
                  nextServer.taskWaitSec = BUS_CLEAN_SECONDS;
                  soundEvents.push(() => soundFX.playTableWipe());
                } else if (s?.state === 'OCCUPIED' && s.party) {
                  if (s.party.photoPending) {
                    soundEvents.push(() => soundFX.playCameraSnap());
                    nextServer.activeTask = { type: 'PHOTO', slotIndex: sIdx };
                    nextServer.taskWaitSec = PHOTO_SNAP_WAIT_SEC;
                    nextServer.cameraFlashSec = PHOTO_SNAP_WAIT_SEC;
                  } else {
                    const heldTrayIdx = nextServer.heldTrays.findIndex(
                      (t) => t.slotIndex === sIdx && t.targetType !== 'PACKAGING'
                    );
                    if (heldTrayIdx !== -1) {
                      const [tray] = nextServer.heldTrays.splice(heldTrayIdx, 1);
                      const arch = ARCHETYPE_RULES[s.party.archetype];
                      const eatDuration = upgradeEffects.eatDurationSec * arch.eatMultiplier;
                      advanceChain('SERVE');
                      const dishTips = Math.floor(
                        (tray.tipsValue * arch.tipMultiplier * upgradeEffects.tipMultiplier) / 6
                      );
                      const perCustomerPay = Math.floor(
                        ((75 + (s.party.weightTier === 5 ? 25 : 0)) *
                          (s.party.hearts >= 4 ? 1.15 : 1.0)) /
                          6
                      );
                      const checkoutScore = perCustomerPay * s.party.size;
                      scoreDelta += tray.pointsValue;
                      servedDelta += 1;
                      soundEvents.push(() => soundFX.playUiClick());
                      nextSlots[sIdx] = {
                        ...s,
                        party: {
                          ...s.party,
                          orderStatus: 'SERVED',
                          phase: 'EATING',
                          phaseTimerSec: eatDuration,
                          phaseTotalSec: eatDuration,
                          pendingCheckoutScore: checkoutScore,
                          pendingCheckoutTips: dishTips,
                          perCustomerPayment: perCustomerPay,
                        },
                      };
                      nextServer.activeTask = null;
                    } else if (
                      s.party.phase === 'READY_TO_ORDER' &&
                      s.party.orderStatus === 'WAITING_ORDER'
                    ) {
                      openMenuSlot = sIdx;
                      soundEvents.push(() => soundFX.playMenuOpen());
                      nextServer.activeTask = null;
                    } else {
                      nextServer.activeTask = null;
                    }
                  }
                } else {
                  nextServer.activeTask = null;
                }
              } else if (task.stationKind === 'PASS') {
                const candidateIdx =
                  task.passSlotIndex !== undefined &&
                  nextPassSlots[task.passSlotIndex]?.ready
                    ? task.passSlotIndex
                    : nextPassSlots.findIndex((t) => t !== null && t.ready);
                if (
                  candidateIdx !== -1 &&
                  nextPassSlots[candidateIdx] &&
                  nextServer.heldTrays.length < 2
                ) {
                  const picked = nextPassSlots[candidateIdx]!;
                  nextPassSlots[candidateIdx] = null;
                  nextServer.heldTrays.push(picked);
                  soundEvents.push(() => soundFX.playTrayPickup());
                }
                nextServer.activeTask = null;
              } else if (task.stationKind === 'PODIUM') {
                if (hasPodium && nextPodiumReady && nextPodiumActiveSec <= 0) {
                  nextPodiumReady = false;
                  nextPodiumActiveSec = PODIUM_USE_SEC;
                  nextServer.taskWaitSec = PODIUM_USE_SEC;
                  nextServer.activeTask = { type: 'USE_PODIUM' };
                  soundEvents.push(() => soundFX.playPodiumStart());
                } else {
                  nextServer.activeTask = null;
                }
              } else if (task.stationKind === 'PANEL') {
                if (hasElectricityPanel && nextOutage) {
                  openWiringModal = true;
                }
                nextServer.activeTask = null;
              } else if (task.stationKind === 'PHONE') {
                if (
                  hasPhoneOrders &&
                  nextPhoneCall &&
                  (nextPhoneCall.stage === 'RINGING' || nextPhoneCall.stage === 'ANSWERED')
                ) {
                  if (nextPhoneCall.stage === 'RINGING') {
                    nextPhoneCall.stage = 'ANSWERED';
                    soundEvents.push(() => soundFX.playPhonePickup());
                  } else {
                    soundEvents.push(() => soundFX.playMenuOpen());
                  }
                  openPhoneMenu = true;
                }
                nextServer.activeTask = null;
              } else if (task.stationKind === 'PACKAGING') {
                const toGoIdx = nextServer.heldTrays.findIndex(
                  (t) => t.targetType === 'PACKAGING'
                );
                if (hasPhoneOrders && toGoIdx !== -1 && !nextPackagingSlot) {
                  const [tray] = nextServer.heldTrays.splice(toGoIdx, 1);
                  const phoneScore = tray.pointsValue + Math.floor(160 / 6);
                  const phoneTips = Math.floor(
                    (tray.tipsValue * upgradeEffects.tipMultiplier * 1.15) / 6
                  );
                  nextPackagingSlot = {
                    id: tray.id,
                    callerName: nextPhoneCall?.callerName ?? 'Phone To-Go',
                    dishName: tray.dishName,
                    colorId: tray.colorId,
                    dishSeed: tray.dishSeed,
                    timerSec: PACKAGING_WRAP_SECONDS,
                    totalSec: PACKAGING_WRAP_SECONDS,
                    payoutAmount: phoneScore,
                    tipsAmount: phoneTips,
                  };
                  advanceChain('SERVE');
                  soundEvents.push(() => soundFX.playPackagingWrap());
                  nextPhoneCall = null;
                }
                nextServer.activeTask = null;
              } else {
                nextServer.activeTask = null;
              }
            } else if (task.type === 'ORDER') {
              openMenuSlot = task.slotIndex;
              soundEvents.push(() => soundFX.playMenuOpen());
              nextServer.activeTask = null;
            } else if (task.type === 'PHOTO') {
              soundEvents.push(() => soundFX.playCameraSnap());
              nextServer.taskWaitSec = PHOTO_SNAP_WAIT_SEC;
              nextServer.cameraFlashSec = PHOTO_SNAP_WAIT_SEC;
            } else if (task.type === 'PICKUP_TRAY') {
              const tIdx = nextPassSlots.findIndex(
                (t) => t !== null && t.id === task.ticketId && t.ready
              );
              if (tIdx !== -1 && nextServer.heldTrays.length < 2) {
                const picked = nextPassSlots[tIdx]!;
                nextPassSlots[tIdx] = null;
                nextServer.heldTrays.push(picked);
                soundEvents.push(() => soundFX.playTrayPickup());
              }
              nextServer.activeTask = null;
            } else if (task.type === 'SERVE_TRAY') {
              const trayIdx = nextServer.heldTrays.findIndex(
                (t) => t.slotIndex === task.slotIndex && t.targetType !== 'PACKAGING'
              );
              const slot = nextSlots[task.slotIndex];
              if (trayIdx !== -1 && slot?.state === 'OCCUPIED' && slot.party) {
                const [tray] = nextServer.heldTrays.splice(trayIdx, 1);
                const arch = ARCHETYPE_RULES[slot.party.archetype];
                const eatDuration = upgradeEffects.eatDurationSec * arch.eatMultiplier;

                advanceChain('SERVE');
                const dishTips = Math.floor(
                  (tray.tipsValue * arch.tipMultiplier * upgradeEffects.tipMultiplier) / 6
                );
                const perCustomerPay = Math.floor(
                  ((75 + (slot.party.weightTier === 5 ? 25 : 0)) *
                    (slot.party.hearts >= 4 ? 1.15 : 1.0)) /
                    6
                );
                const checkoutScore = perCustomerPay * slot.party.size;
                scoreDelta += tray.pointsValue;
                servedDelta += 1;

                soundEvents.push(() => soundFX.playUiClick());

                nextSlots[task.slotIndex] = {
                  ...slot,
                  party: {
                    ...slot.party,
                    orderStatus: 'SERVED',
                    phase: 'EATING',
                    phaseTimerSec: eatDuration,
                    phaseTotalSec: eatDuration,
                    pendingCheckoutScore: checkoutScore,
                    pendingCheckoutTips: dishTips,
                    perCustomerPayment: perCustomerPay,
                  },
                };
              }
              nextServer.activeTask = null;
            } else if (task.type === 'BUS') {
              const slot = nextSlots[task.slotIndex];
              if (slot?.state === 'DIRTY') {
                nextServer.taskWaitSec = BUS_CLEAN_SECONDS;
                soundEvents.push(() => soundFX.playTableWipe());
              } else {
                nextServer.activeTask = null;
              }
            } else if (task.type === 'DRINK_WAITING') {
              if (!nextServer.carryingDrink) {
                nextServer.carryingDrink = true;
                nextCoolerReady = false;
                nextCoolerCooldown = upgradeEffects.drinkCooldownSec;
                soundEvents.push(() => soundFX.playTrayPickup());
                if (isTaskStillValid(task)) {
                  const dest = getTaskDestination(task, true, nextServer.carryingDessert);
                  nextServer.waypoints = computeServerWaypoints(
                    nextServer.x,
                    nextServer.y,
                    dest.x,
                    dest.y,
                    nextSlots,
                    extraObstacles
                  );
                } else {
                  nextServer.carryingDrink = false;
                  nextServer.activeTask = null;
                }
              } else {
                const wIdx = nextWaiting.findIndex((p) => p.id === task.partyId);
                if (wIdx >= 0) {
                  const wy =
                    mobileFloorPQ.waitingSlotY[wIdx] ?? mobileFloorPQ.waitingSlotY[0];
                  nextFloatingPopups.push(
                    createBadgeFloatingPopup(FLOOR_COORDS.WAITING_X, wy - 50, 'heart', '+1', 'heart')
                  );
                }
                nextWaiting = nextWaiting.map((p) =>
                  p.id === task.partyId
                    ? { ...p, hearts: Math.min(p.maxHearts, p.hearts + 1), happyTimerSec: 0.9 }
                    : p
                );
                nextServer.carryingDrink = false;
                soundEvents.push(() => soundFX.playDrinkServe());
                nextServer.activeTask = null;
              }
            } else if (task.type === 'DRINK_TABLE') {
              if (!nextServer.carryingDrink) {
                nextServer.carryingDrink = true;
                nextCoolerReady = false;
                nextCoolerCooldown = upgradeEffects.drinkCooldownSec;
                soundEvents.push(() => soundFX.playTrayPickup());
                if (isTaskStillValid(task)) {
                  const dest = getTaskDestination(task, true, nextServer.carryingDessert);
                  nextServer.waypoints = computeServerWaypoints(
                    nextServer.x,
                    nextServer.y,
                    dest.x,
                    dest.y,
                    nextSlots,
                    extraObstacles
                  );
                } else {
                  nextServer.carryingDrink = false;
                  nextServer.activeTask = null;
                }
              } else {
                const slot = nextSlots[task.slotIndex];
                if (slot?.state === 'OCCUPIED' && slot.party) {
                  nextSlots[task.slotIndex] = {
                    ...slot,
                    party: {
                      ...slot.party,
                      hearts: Math.min(slot.party.maxHearts, slot.party.hearts + 1),
                    },
                  };
                  soundEvents.push(() => soundFX.playDrinkServe());
                  const badgePt = getTableBadgeCoords(slot);
                  nextFloatingPopups.push(
                    createBadgeFloatingPopup(badgePt.x, badgePt.y, 'heart', '+1', 'heart')
                  );
                }
                nextServer.carryingDrink = false;
                nextServer.activeTask = null;
              }
            } else if (task.type === 'USE_PODIUM') {
              nextPodiumReady = false;
              nextPodiumActiveSec = PODIUM_USE_SEC;
              nextServer.taskWaitSec = PODIUM_USE_SEC;
              soundEvents.push(() => soundFX.playPodiumStart());
            } else if (task.type === 'SERVE_DESSERT') {
              if (!nextServer.carryingDessert) {
                nextServer.carryingDessert = true;
                soundEvents.push(() => soundFX.playTrayPickup());
                if (isTaskStillValid(task)) {
                  const dest = getTaskDestination(task, nextServer.carryingDrink, true);
                  nextServer.waypoints = computeServerWaypoints(
                    nextServer.x,
                    nextServer.y,
                    dest.x,
                    dest.y,
                    nextSlots,
                    extraObstacles
                  );
                } else {
                  nextServer.carryingDessert = false;
                  nextServer.activeTask = null;
                }
              } else {
                const slot = nextSlots[task.slotIndex];
                if (slot?.state === 'OCCUPIED' && slot.party) {
                  nextSlots[task.slotIndex] = {
                    ...slot,
                    party: {
                      ...slot.party,
                      phase: 'EATING_DESSERT',
                      phaseTimerSec: DESSERT_EATING_SECONDS,
                      phaseTotalSec: DESSERT_EATING_SECONDS,
                      dessertServed: true,
                      hearts: Math.min(slot.party.maxHearts, slot.party.hearts + 1),
                    },
                  };
                  soundEvents.push(() => soundFX.playDessertServe());
                  const badgePt = getTableBadgeCoords(slot);
                  nextFloatingPopups.push(
                    createBadgeFloatingPopup(badgePt.x, badgePt.y, 'heart', '+1', 'gold')
                  );
                }
                nextServer.carryingDessert = false;
                nextServer.activeTask = null;
              }
            } else if (task.type === 'FIX_ELECTRICITY') {
              openWiringModal = true;
              nextServer.activeTask = null;
            } else if (task.type === 'ANSWER_PHONE') {
              if (nextPhoneCall && nextPhoneCall.id === task.phoneOrderId) {
                if (nextPhoneCall.stage === 'RINGING') {
                  nextPhoneCall.stage = 'ANSWERED';
                  soundEvents.push(() => soundFX.playPhonePickup());
                } else {
                  soundEvents.push(() => soundFX.playMenuOpen());
                }
                openPhoneMenu = true;
              }
              nextServer.activeTask = null;
            } else if (task.type === 'SERVE_PACKAGING') {
              const trayIdx = nextServer.heldTrays.findIndex(
                (t) => t.targetType === 'PACKAGING'
              );
              if (trayIdx !== -1 && !nextPackagingSlot) {
                const [tray] = nextServer.heldTrays.splice(trayIdx, 1);
                const phoneScore = tray.pointsValue + Math.floor(160 / 6);
                const phoneTips = Math.floor(
                  (tray.tipsValue * upgradeEffects.tipMultiplier * 1.15) / 6
                );
                nextPackagingSlot = {
                  id: tray.id,
                  callerName: nextPhoneCall?.callerName ?? 'Phone To-Go',
                  dishName: tray.dishName,
                  colorId: tray.colorId,
                  dishSeed: tray.dishSeed,
                  timerSec: PACKAGING_WRAP_SECONDS,
                  totalSec: PACKAGING_WRAP_SECONDS,
                  payoutAmount: phoneScore,
                  tipsAmount: phoneTips,
                };
                advanceChain('SERVE');
                soundEvents.push(() => soundFX.playPackagingWrap());
                nextPhoneCall = null;
              }
              nextServer.activeTask = null;
            }
          }
        }
      }

      const nextState: FloorSimState = {
        slots: nextSlots,
        waitingQueue: nextWaiting,
        pendingParties: nextPending,
        spawnTimerSec: nextSpawnTimer,
        startingPeriodSec: prev.startingPeriodSec,
        angryDepartures: nextAngry,
        coolerReady: nextCoolerReady,
        coolerCooldownSec: nextCoolerCooldown,
        podiumReady: nextPodiumReady,
        podiumCooldownSec: nextPodiumCooldown,
        podiumActiveSec: nextPodiumActiveSec,
        electricityOutage: nextOutage,
        electricityTriggered: nextTriggered,
        electricityTriggerParty: prev.electricityTriggerParty,
        electricityTriggerDelaySec: nextElectricityDelaySec,
        totalTableParties: prev.totalTableParties,
        pendingPhoneCalls: nextPendingPhoneCalls,
        phoneTriggerMilestones: nextPhoneMilestones,
        activePhoneCall: nextPhoneCall,
        packagingSlot: nextPackagingSlot,
        floatingPopups: nextFloatingPopups,
        floorTapRing: nextFloorTapRing,
        passSlots: nextPassSlots,
        server: nextServer,
        chef: nextChef,
        actionChain: nextActionChain,
        lastSeatColor: prev.lastSeatColor,
        colorChainCount: prev.colorChainCount,
      };
      commitFloorState(nextState);

      for (const fn of soundEvents) fn();
      if (scoreDelta > 0) setScore((s) => s + scoreDelta);
      if (tipsDelta > 0) setShiftTipsEarned((t) => t + tipsDelta);
      if (servedDelta > 0) setCustomersServed((c) => c + servedDelta);
      if (skippedPhoneCalls > 0) {
        setDailyTotalParties((d) => Math.max(0, d - skippedPhoneCalls));
      }
      if (outageJustStarted) {
        setSelectedSlotIndex(null);
        setIsPhoneMenuOpen(false);
        setSelectedTrayId(null);
        setIsDrinkArmed(false);
        setIsDessertArmed(false);
      }
      if (openMenuSlot !== null) {
        setIsPhoneMenuOpen(false);
        setSelectedSlotIndex(openMenuSlot);
      }
      if (openPhoneMenu) {
        setSelectedSlotIndex(null);
        setIsPhoneMenuOpen(true);
      }
      if (openWiringModal) setIsWiringModalOpen(true);

      if (!cancelled) {
        rafId = window.requestAnimationFrame(stepSimulation);
      }
    };

    rafId = window.requestAnimationFrame(stepSimulation);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [
    screen,
    shiftStatus,
    isTutorialOpen,
    showServerIntro,
    activeHeartIntervalSec,
    hasDrinkCooler,
    hasPodium,
    hasElectricityPanel,
    hasPhoneOrders,
    upgradeEffects,
    effectiveLevelConfig,
    customSession,
    shiftProfile.spawnIntervalMs,
    createWaitingParty,
    createIncomingPhoneCall,
    commitFloorState,
  ]);

  // Monitor angry departures, game over (3 angry sets), victory, and stale Menu Book
  useEffect(() => {
    if (screen !== 'PLAYING' || shiftStatus !== 'PLAYING') return;

    if (floorState.angryDepartures > prevAngryCountRef.current) {
      prevAngryCountRef.current = floorState.angryDepartures;
      soundFX.playBacklogStrike();
      setCombo(1);
    }

    if (floorState.angryDepartures >= 3) {
      soundFX.playShiftDefeat();
      setSelectedSlotIndex(null);
      setIsPhoneMenuOpen(false);
      setShiftStatus('GAME_OVER');
      return;
    }

    if (selectedSlotIndex !== null) {
      const slot = floorState.slots[selectedSlotIndex];
      const stillValid =
        slot?.state === 'OCCUPIED' &&
        slot.party?.phase === 'READY_TO_ORDER' &&
        slot.party.orderStatus === 'WAITING_ORDER';
      if (!stillValid) {
        setSelectedSlotIndex(null);
      }
    }

    if (isPhoneMenuOpen && floorState.activePhoneCall?.stage !== 'ANSWERED') {
      setIsPhoneMenuOpen(false);
    }

    // Victory Check: All parties & phone takeout orders completed, and no trays left!
    const anyOccupied = floorState.slots.some((s) => s.state === 'OCCUPIED');
    const allPassSlotsEmpty = floorState.passSlots.every((t) => t === null);
    const chefClear =
      !floorState.chef.activeOrder &&
      !floorState.chef.carryingOrder &&
      floorState.chef.orderQueue.length === 0;
    const phoneClear =
      floorState.pendingPhoneCalls === 0 &&
      !floorState.activePhoneCall &&
      !floorState.packagingSlot;
    if (
      !floorState.electricityOutage &&
      floorState.pendingParties.length === 0 &&
      floorState.waitingQueue.length === 0 &&
      !anyOccupied &&
      allPassSlotsEmpty &&
      chefClear &&
      phoneClear &&
      floorState.server.heldTrays.length === 0 &&
      floorState.angryDepartures < 3 &&
      !victoryRecordedRef.current
    ) {
      victoryRecordedRef.current = true;
      soundFX.playShiftVictory();
      setSelectedSlotIndex(null);
      setIsPhoneMenuOpen(false);
      setShiftStatus('VICTORY');

      const finalScore = scoreRef.current;
      const finalTips = tipsEarnedRef.current;
      const achievedExpert = finalScore >= shiftProfile.expertScore;

      if (!customSession) {
        setProgress((prev) =>
          recordShiftClear(
            prev,
            currentLevel.levelNumber,
            selectedDifficulty,
            [],
            finalScore,
            finalTips,
            achievedExpert
          )
        );
      } else if (finalTips > 0) {
        setProgress((prev) => addBonusTips(prev, finalTips));
      }
    }
  }, [
    screen,
    shiftStatus,
    floorState,
    selectedSlotIndex,
    isPhoneMenuOpen,
    customSession,
    currentLevel.levelNumber,
    selectedDifficulty,
    shiftProfile.expertScore,
  ]);

  useEffect(() => {
    setClozeInput('');
    setSelectedScrambleIndices([]);
    setActiveBlankIdx(0);
    setFilledBlanks([]);
    setPressedChoiceIdx(null);
    setFeedbackBanner(null);
    if (activeTicketQuestion?.inputMode === 'CLOZE' && isMenuOpen && !isTutorialOpen) {
      setTimeout(() => clozeInputRef.current?.focus(), 60);
    }
  }, [
    selectedSlotIndex,
    isPhoneMenuOpen,
    activeTicketQuestion?.inputMode,
    isMenuOpen,
    isTutorialOpen,
  ]);

  // Helper: collect newly encountered words into Almanac
  const captureWordsFromQuestion = useCallback((question: TicketQuestion) => {
    const candidateMap = new Map<string, VocabItem>();
    for (const id of question.featuredWordIds || []) {
      const item = VOCAB_BY_ID[id];
      if (item) candidateMap.set(item.id, item);
    }
    if (candidateMap.size === 0) {
      for (const item of extractVocabItemsFromText(question.spanishPrompt)) {
        candidateMap.set(item.id, item);
      }
    }

    const currentSet = new Set(discoveredIdsRef.current);
    const newlyFound = Array.from(candidateMap.values()).filter((item) => !currentSet.has(item.id));
    if (newlyFound.length === 0) return;

    const newIds = newlyFound.map((i) => i.id);
    soundFX.playWordCapture();
    setProgress((prev) => addDiscoveredWords(prev, newIds));
    setSessionNewWordsCount((prev) => prev + newlyFound.length);
    setCapturedAlmanacItems(newlyFound);

    if (captureTimeoutRef.current) {
      window.clearTimeout(captureTimeoutRef.current);
    }
    captureTimeoutRef.current = window.setTimeout(() => {
      setCapturedAlmanacItems([]);
    }, 2200);
  }, []);

  // Send Party's Answered Order to Chef & Kitchen Pass!
  const finalizePartyOrder = useCallback(
    (question: TicketQuestion, targetSlotIdx: number, party: CustomerParty) => {
      soundFX.playOrderBell(combo);

      const prev = floorStateRef.current;
      const nextChainCount =
        prev.actionChain.type === 'ORDER' ? prev.actionChain.count + 1 : 1;
      const weightBonus = party.weightTier === 5 ? 1.65 : party.weightTier === 1 ? 0.85 : 1.0;
      const orderPoints = Math.floor(
        (110 * combo * weightBonus + (nextChainCount >= 2 ? 25 * nextChainCount : 0)) / 6
      );
      const dishPoints = Math.floor((130 * weightBonus) / 6);
      const baseDishTips = party.weightTier === 5 ? 36 : party.weightTier === 1 ? 18 : 26;

      if (nextChainCount >= 2) {
        soundFX.playActionChain(nextChainCount);
      }

      const nextCombo = Math.min(4, combo + 1);
      setScore((s) => s + orderPoints);
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      captureWordsFromQuestion(question);

      if (party.isCritic && party.criticSourceWrongId && !party.hadWrongAnswer) {
        setProgress((prevProg) => removeWrongQuestion(prevProg, party.criticSourceWrongId!));
      }

      const ticket: CookingTicket = {
        id: `tkt_${party.id}_${Date.now().toString(36)}`,
        slotIndex: targetSlotIdx,
        tableNumber: targetSlotIdx + 1,
        partyId: party.id,
        partyNumber: party.partyNumber,
        dishName: question.dishName,
        colorId: party.colorId,
        archetype: party.archetype,
        dishSeed: party.partyNumber,
        remainingCookSec: upgradeEffects.cookDurationSec,
        totalCookSec: upgradeEffects.cookDurationSec,
        ready: false,
        pointsValue: dishPoints,
        tipsValue: baseDishTips,
      };

      const nextSlots = prev.slots.map((s) => {
        if (s.slotIndex !== targetSlotIdx || !s.party) return s;
        return {
          ...s,
          party: {
            ...s.party,
            orderStatus: 'COOKING' as const,
            secondsUntilHeartLoss: s.party.secondsUntilHeartLoss + SERVICE_BONUS_SECONDS,
          },
        };
      });

      const targetSlot = prev.slots.find((s) => s.slotIndex === targetSlotIdx);
      const badgePt = targetSlot ? getTableBadgeCoords(targetSlot) : { x: 720, y: 360 };
      const orderPopup = createBadgeFloatingPopup(
        badgePt.x,
        badgePt.y,
        'star',
        `+${orderPoints}`,
        'green'
      );

      commitFloorState({
        ...prev,
        slots: nextSlots,
        floatingPopups: [...prev.floatingPopups, orderPopup],
        chef: {
          ...prev.chef,
          orderQueue: [...prev.chef.orderQueue, ticket],
        },
        actionChain: {
          type: 'ORDER',
          count: nextChainCount,
          visibleSec: nextChainCount >= 2 ? 1.85 : 0,
        },
      });

      setSelectedSlotIndex(null);
    },
    [combo, upgradeEffects.cookDurationSec, captureWordsFromQuestion, commitFloorState]
  );

  // Send Phone Takeout Order to Chef & Pass!
  const finalizePhoneOrder = useCallback(
    (question: TicketQuestion, call: ActivePhoneCall) => {
      soundFX.playOrderBell(combo);

      const prev = floorStateRef.current;
      const nextChainCount =
        prev.actionChain.type === 'ORDER' ? prev.actionChain.count + 1 : 1;
      const weightBonus = call.weightTier === 5 ? 1.65 : 1.0;
      const orderPoints = Math.floor(
        (120 * combo * weightBonus + (nextChainCount >= 2 ? 25 * nextChainCount : 0)) / 6
      );
      const dishPoints = Math.floor((150 * weightBonus) / 6);
      const baseDishTips = call.weightTier === 5 ? 40 : 28;

      if (nextChainCount >= 2) {
        soundFX.playActionChain(nextChainCount);
      }

      const nextCombo = Math.min(4, combo + 1);
      setScore((s) => s + orderPoints);
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      captureWordsFromQuestion(question);

      const ticket: CookingTicket = {
        id: `tkt_phone_${call.id}_${Date.now().toString(36)}`,
        slotIndex: -1,
        tableNumber: 0,
        targetType: 'PACKAGING',
        phoneOrderId: call.id,
        partyId: call.id,
        partyNumber: 0,
        dishName: question.dishName,
        colorId: call.colorId,
        archetype: 'REGULAR',
        dishSeed: 7,
        remainingCookSec: upgradeEffects.cookDurationSec,
        totalCookSec: upgradeEffects.cookDurationSec,
        ready: false,
        pointsValue: dishPoints,
        tipsValue: baseDishTips,
      };

      commitFloorState({
        ...prev,
        floatingPopups: [
          ...prev.floatingPopups,
          createBadgeFloatingPopup(
            FLOOR_COORDS.PHONE_X,
            FLOOR_COORDS.PHONE_Y - 50,
            'star',
            `+${orderPoints}`,
            'green'
          ),
        ],
        activePhoneCall:
          prev.activePhoneCall && prev.activePhoneCall.id === call.id
            ? {
                ...prev.activePhoneCall,
                stage: 'COOKING',
                secondsUntilHeartLoss:
                  prev.activePhoneCall.secondsUntilHeartLoss + SERVICE_BONUS_SECONDS,
              }
            : prev.activePhoneCall,
        chef: {
          ...prev.chef,
          orderQueue: [...prev.chef.orderQueue, ticket],
        },
        actionChain: {
          type: 'ORDER',
          count: nextChainCount,
          visibleSec: nextChainCount >= 2 ? 1.85 : 0,
        },
      });

      setIsPhoneMenuOpen(false);
    },
    [combo, upgradeEffects.cookDurationSec, captureWordsFromQuestion, commitFloorState]
  );

  // Reveal Wrong Answer (Free if uncollected Almanac word exists, otherwise $1,000 shift score)
  const handleRevealWrongAnswer = useCallback(() => {
    if (!feedbackBanner || feedbackBanner.type !== 'ERROR' || feedbackBanner.revealed) return;
    if (!feedbackBanner.isFreeReveal) {
      if (scoreRef.current < REVEAL_ANSWER_COST) return;
      scoreRef.current = Math.max(0, scoreRef.current - REVEAL_ANSWER_COST);
      setScore(scoreRef.current);
    }
    soundFX.playRevealAnswer();
    setFeedbackBanner((prev) => (prev ? { ...prev, revealed: true } : prev));
  }, [feedbackBanner]);

  // Submit Answer in Slide-Out Menu Book (Table OR Phone To-Go, with gated answer reveal!)
  const handleAnswerSubmit = useCallback(
    (submittedAnswer: string, choiceIdx?: number) => {
      if (isPenaltyLocked || shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro) return;

      const isTableSource =
        activeMenuSource === 'TABLE' && selectedSlotIndex !== null && activeSlot && activeParty;
      const isPhoneSource =
        activeMenuSource === 'PHONE' && floorState.activePhoneCall?.stage === 'ANSWERED';
      if (!isTableSource && !isPhoneSource) return;

      if (typeof choiceIdx === 'number') {
        setPressedChoiceIdx(choiceIdx);
        setTimeout(() => setPressedChoiceIdx(null), 150);
      }

      const question = isTableSource
        ? activeParty!.question
        : floorState.activePhoneCall!.question;
      const arch = isTableSource ? ARCHETYPE_RULES[activeParty!.archetype] : null;
      const isFreeReveal = checkQuestionHasUncollectedWord(
        question,
        discoveredIdsRef.current
      );

      const applyWrongAnswerPenalty = (
        shortMsg: string,
        revealAnswerText: string,
        rule: string
      ) => {
        soundFX.playWrongPenalty();
        setWrongAnswersCount((c) => c + 1);
        setIsPenaltyLocked(true);
        setCombo(1);
        setProgress((prevProg) => recordWrongQuestion(prevProg, question));

        if (isTableSource && arch?.wrongAnswerCostsHeart) {
          const prev = floorStateRef.current;
          const slot = prev.slots[selectedSlotIndex!];
          if (slot?.state === 'OCCUPIED' && slot.party) {
            const newHearts = slot.party.hearts - 1;
            if (newHearts <= 0) {
              const nextSlots = prev.slots.map((s) =>
                s.slotIndex === selectedSlotIndex
                  ? { ...s, state: 'EMPTY' as const, party: null }
                  : s
              );
              commitFloorState({
                ...prev,
                slots: nextSlots,
                angryDepartures: prev.angryDepartures + 1,
              });
              setIsPenaltyLocked(false);
              setSelectedSlotIndex(null);
              return;
            } else {
              const nextSlots = prev.slots.map((s) =>
                s.slotIndex === selectedSlotIndex && s.party
                  ? {
                      ...s,
                      party: {
                        ...s.party,
                        hearts: newHearts,
                        hadWrongAnswer: true,
                      },
                    }
                  : s
              );
              const badgePt = getTableBadgeCoords(slot);
              commitFloorState({
                ...prev,
                slots: nextSlots,
                floatingPopups: [
                  ...prev.floatingPopups,
                  createBadgeFloatingPopup(badgePt.x, badgePt.y, 'heart', '-1', 'heart'),
                ],
              });
            }
          }
        }

        setFeedbackBanner({
          type: 'ERROR',
          message:
            isTableSource && arch?.wrongAnswerCostsHeart
              ? `${shortMsg} (-1 ♥ ${arch.label})`
              : shortMsg,
          ruleExplanation: rule,
          revealAnswerText,
          revealed: false,
          isFreeReveal,
        });
        setTimeout(() => {
          setIsPenaltyLocked(false);
          if (question.inputMode === 'CLOZE') {
            setTimeout(() => {
              clozeInputRef.current?.focus();
              clozeInputRef.current?.select();
            }, 20);
          }
        }, 1000);
      };

      // Multi-blank MESSAGE_CLOZE sequential handler
      if (question.inputMode === 'MESSAGE_CLOZE' && question.messageBlanks) {
        const currentBlank = question.messageBlanks[activeBlankIdx];
        if (!currentBlank) return;

        const isCorrectBlank =
          submittedAnswer.trim().toLowerCase() === currentBlank.correctAnswer.trim().toLowerCase();

        if (isCorrectBlank) {
          setCorrectAnswersCount((c) => c + 1);
          const nextFilled = [...filledBlanks, currentBlank.correctAnswer];
          setFilledBlanks(nextFilled);
          setFeedbackBanner(null);

          if (activeBlankIdx + 1 < question.messageBlanks.length) {
            soundFX.playTicketSpawn();
            setActiveBlankIdx((prev) => prev + 1);
          } else if (isTableSource) {
            finalizePartyOrder(question, selectedSlotIndex!, activeParty!);
          } else if (floorState.activePhoneCall) {
            finalizePhoneOrder(question, floorState.activePhoneCall);
          }
        } else {
          applyWrongAnswerPenalty(
            `Blank [${activeBlankIdx + 1}] incorrect`,
            `Blank [${activeBlankIdx + 1}]: "${currentBlank.correctAnswer}"`,
            currentBlank.explanation
          );
        }
        return;
      }

      const validation = validateSpanishAnswer(submittedAnswer, question);
      if (validation.isCorrect) {
        setCorrectAnswersCount((c) => c + 1);
        if (isTableSource) {
          finalizePartyOrder(question, selectedSlotIndex!, activeParty!);
        } else if (floorState.activePhoneCall) {
          finalizePhoneOrder(question, floorState.activePhoneCall);
        }
      } else {
        const accentNote = validation.strictAccentError ? 'Watch the accent mark! ' : '';
        applyWrongAnswerPenalty(
          accentNote ? 'Watch the accent mark!' : 'Not quite right!',
          `Answer: "${question.correctAnswer}"`,
          question.explanation
        );
      }
    },
    [
      isPenaltyLocked,
      shiftStatus,
      isTutorialOpen,
      showServerIntro,
      activeMenuSource,
      selectedSlotIndex,
      activeSlot,
      activeParty,
      floorState.activePhoneCall,
      activeBlankIdx,
      filledBlanks,
      finalizePartyOrder,
      finalizePhoneOrder,
      commitFloorState,
    ]
  );

  const handleInsertAccent = (char: string) => {
    if (activeTicketQuestion?.inputMode !== 'CLOZE') {
      setClozeInput((prev) => prev + char);
      clozeInputRef.current?.focus();
      return;
    }
    const inputEl = clozeInputRef.current;
    if (!inputEl) {
      setClozeInput((prev) => prev + char);
      return;
    }
    const start = inputEl.selectionStart ?? clozeInput.length;
    const end = inputEl.selectionEnd ?? clozeInput.length;
    const nextVal = clozeInput.slice(0, start) + char + clozeInput.slice(end);
    setClozeInput(nextVal);
    setTimeout(() => {
      inputEl.focus();
      inputEl.setSelectionRange(start + char.length, start + char.length);
    }, 10);
  };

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
      for (const item of getVocabItemsForShift(shiftNum)) {
        ids.add(item.id);
      }
      if (effectiveLevelConfig.levelNumber !== shiftNum) {
        for (const item of getVocabItemsForShift(effectiveLevelConfig.levelNumber)) {
          ids.add(item.id);
        }
      }
    }
    for (const item of tutorialVocabItems) {
      ids.add(item.id);
    }
    return Array.from(ids);
  }, [customSession, effectiveLevelConfig, tutorialVocabItems]);

  const shiftHasNewMaterial =
    customSession?.kind !== 'ALMANAC' &&
    Boolean(tutorialStep || tutorialTopic || tutorialVocabItems.length > 0);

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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (screen !== 'PLAYING') return;

      if (showServerIntro) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          soundFX.playUiClick();
          setShowServerIntro(false);
          if (shiftHasNewMaterial) {
            setIsPreShiftTutorial(true);
            setIsTutorialOpen(true);
          }
        }
        return;
      }

      if (isTutorialOpen) {
        if (e.key === 'Escape' || (e.key === 'Enter' && isPreShiftTutorial)) {
          e.preventDefault();
          setIsTutorialOpen(false);
        }
        return;
      }

      if (e.key === 'Escape') {
        if (isMenuOpen) {
          e.preventDefault();
          soundFX.playMenuClose();
          setSelectedSlotIndex(null);
          setIsPhoneMenuOpen(false);
          return;
        }
        if (shiftStatus === 'PLAYING' || shiftStatus === 'PAUSED') {
          e.preventDefault();
          setShiftStatus((prev) => (prev === 'PLAYING' ? 'PAUSED' : 'PLAYING'));
          return;
        }
      }

      if (shiftStatus !== 'PLAYING' || !activeTicketQuestion || isPenaltyLocked || !isMenuOpen) {
        return;
      }

      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea') return;

      const keyUpper = e.key.toUpperCase();
      const choiceIdx = ['A', 'B', 'C', 'D'].indexOf(keyUpper) !== -1
        ? ['A', 'B', 'C', 'D'].indexOf(keyUpper)
        : ['1', '2', '3', '4'].indexOf(e.key);

      if (
        activeTicketQuestion.inputMode === 'BINARY_TOGGLE' ||
        activeTicketQuestion.inputMode === 'FOUR_CHOICE'
      ) {
        if (
          choiceIdx !== -1 &&
          activeTicketQuestion.choices &&
          activeTicketQuestion.choices[choiceIdx]
        ) {
          e.preventDefault();
          handleAnswerSubmit(activeTicketQuestion.choices[choiceIdx], choiceIdx);
        }
      } else if (
        activeTicketQuestion.inputMode === 'MESSAGE_CLOZE' &&
        activeTicketQuestion.messageBlanks?.[activeBlankIdx]
      ) {
        const blankChoices = activeTicketQuestion.messageBlanks[activeBlankIdx].choices;
        if (choiceIdx !== -1 && blankChoices[choiceIdx]) {
          e.preventDefault();
          handleAnswerSubmit(blankChoices[choiceIdx], choiceIdx);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    screen,
    shiftStatus,
    showServerIntro,
    shiftHasNewMaterial,
    isTutorialOpen,
    isPreShiftTutorial,
    isMenuOpen,
    activeTicketQuestion,
    activeBlankIdx,
    isPenaltyLocked,
    handleAnswerSubmit,
  ]);

  const toggleMusicMute = () => {
    const next = !isMusicMuted;
    soundFX.setMusicMuted(next);
    setIsMusicMuted(soundFX.isMusicMuted);
    setMusicVolume(soundFX.musicVolume);
  };

  const toggleSfxMute = () => {
    const next = !isSfxMuted;
    soundFX.setSfxMuted(next);
    setIsSfxMuted(soundFX.isSfxMuted);
    setSfxVolume(soundFX.sfxVolume);
  };

  const handleChangeMusicVolume = (volume: number) => {
    soundFX.setMusicVolume(volume);
    setMusicVolume(soundFX.musicVolume);
    setIsMusicMuted(soundFX.isMusicMuted);
  };

  const handleChangeSfxVolume = (volume: number) => {
    soundFX.setSfxVolume(volume);
    setSfxVolume(soundFX.sfxVolume);
    setIsSfxMuted(soundFX.isSfxMuted);
  };

  const handlePurchaseUpgrade = (upgradeId: BistroUpgradeId) => {
    setProgress((prev) => purchaseUpgrade(prev, upgradeId));
  };

  const handleSetActiveUpgradeLevel = (upgradeId: BistroUpgradeId, level: number) => {
    setProgress((prev) => setUpgradeActiveLevel(prev, upgradeId, level));
  };

  const isShiftSimulating =
    screen === 'PLAYING' &&
    shiftStatus === 'PLAYING' &&
    !showServerIntro &&
    !isTutorialOpen;

  useEffect(() => {
    soundFX.setCookingLoopActive(
      isShiftSimulating &&
        floorState.chef.state === 'COOKING' &&
        !floorState.electricityOutage
    );
    soundFX.setElectricOutageLoopActive(
      isShiftSimulating && floorState.electricityOutage
    );
  }, [isShiftSimulating, floorState.chef.state, floorState.electricityOutage]);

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

  // Keep Almanac self-testing spoiler-free; allow new/undiscovered words on shifts since they live in the Shift Guide.
  const isAlmanacDrill = customSession?.kind === 'ALMANAC';
  const disableInlineHints = isAlmanacDrill;

  const isMetaEnglishPrompt = Boolean(
    activeTicketQuestion &&
      /^(?:Build |Choose |What does this |Type the English|Type the Spanish article|About\s+")/i.test(
        activeTicketQuestion.englishPrompt.trim()
      )
  );
  const disableEnglishPromptHints = disableInlineHints || isMetaEnglishPrompt;
  const hideNounGenderHints = Boolean(
    activeTicketQuestion && [1, 2, 17, 33].includes(activeTicketQuestion.stepId)
  );

  const suppressedHintWordIds: string[] = useMemo(() => {
    if (!activeTicketQuestion) return [];
    const ids = new Set<string>();
    for (const item of extractVocabItemsFromText(activeTicketQuestion.correctAnswer)) {
      ids.add(item.id);
    }
    if (activeTicketQuestion.messageBlanks) {
      for (const blank of activeTicketQuestion.messageBlanks) {
        for (const item of extractVocabItemsFromText(blank.correctAnswer)) {
          ids.add(item.id);
        }
      }
    }
    if (activeTicketQuestion.hideHintsOnChoices && activeTicketQuestion.choices) {
      for (const choice of activeTicketQuestion.choices) {
        for (const item of extractVocabItemsFromText(choice)) {
          ids.add(item.id);
        }
      }
    }
    return expandSuppressedVocabIds(ids);
  }, [activeTicketQuestion]);

  const renderSpanishSentence = (sentence: string) => {
    const isWordToSpanishChoice = Boolean(
      activeTicketQuestion?.isWordTranslation &&
        /^Choose the Spanish\b/i.test(activeTicketQuestion.englishPrompt.trim())
    );
    const promptLang =
      activeTicketQuestion?.inputMode === 'SCRAMBLE' || isWordToSpanishChoice ? 'en' : 'es';
    if (!sentence.includes('___')) {
      return (
        <HighlightableSpanishText
          text={sentence}
          language={promptLang}
          discoveredWordIds={progress.discoveredWordIds}
          shiftNewWordIds={currentShiftNewWordIds}
          suppressWordIds={suppressedHintWordIds}
          disableHints={disableInlineHints}
          allowNewWordSpoilers={!isAlmanacDrill}
          hideGenderHint={hideNounGenderHints}
        />
      );
    }
    const parts = sentence.split('___');
    return (
      <>
        <HighlightableSpanishText
          text={parts[0]}
          language={promptLang}
          discoveredWordIds={progress.discoveredWordIds}
          shiftNewWordIds={currentShiftNewWordIds}
          suppressWordIds={suppressedHintWordIds}
          disableHints={disableInlineHints}
          allowNewWordSpoilers={!isAlmanacDrill}
          hideGenderHint={hideNounGenderHints}
        />
        <span className="inline-block min-w-[88px] px-3 py-0.5 mx-1 rounded-xl bg-[#F7BA55]/30 border-b-4 border-[#C97544] text-[#2A1824] font-mono text-center">
          {activeTicketQuestion?.inputMode === 'CLOZE' && clozeInput ? clozeInput : '____'}
        </span>
        <HighlightableSpanishText
          text={parts.slice(1).join('___')}
          language={promptLang}
          discoveredWordIds={progress.discoveredWordIds}
          shiftNewWordIds={currentShiftNewWordIds}
          suppressWordIds={suppressedHintWordIds}
          disableHints={disableInlineHints}
          allowNewWordSpoilers={!isAlmanacDrill}
          hideGenderHint={hideNounGenderHints}
        />
      </>
    );
  };

  const renderMessageClozeNote = (question: TicketQuestion) => {
    if (!question.messageSegments || !question.messageBlanks) return null;
    return (
      <div className="text-left text-lg sm:text-xl font-bold text-[#2A1824] leading-relaxed">
        {question.messageSegments.map((segment, idx) => {
          const blank = question.messageBlanks![idx];
          const isFilled = idx < filledBlanks.length;
          const isCurrent = idx === activeBlankIdx;

          return (
            <React.Fragment key={idx}>
              <HighlightableSpanishText
                text={segment}
                language="es"
                discoveredWordIds={progress.discoveredWordIds}
                shiftNewWordIds={currentShiftNewWordIds}
                suppressWordIds={suppressedHintWordIds}
                disableHints={disableInlineHints}
                allowNewWordSpoilers={!isAlmanacDrill}
                hideGenderHint={hideNounGenderHints}
              />
              {blank && (
                <span
                  className={`inline-block min-w-[78px] px-2.5 py-0.5 mx-1 rounded-xl border-b-4 font-mono text-base sm:text-lg text-center transition-all ${
                    isFilled
                      ? 'bg-[#E2F3EE] border-[#2E856E] text-[#143D33]'
                      : isCurrent
                      ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E] ring-2 ring-[#F7BA55]'
                      : 'bg-[#EFE6D5] border-[#C8B28E] text-[#8C6275]'
                  }`}
                >
                  {isFilled ? filledBlanks[idx] : `[${idx + 1}]`}
                </span>
              )}
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  const currentChoices =
    activeTicketQuestion?.inputMode === 'MESSAGE_CLOZE'
      ? activeTicketQuestion.messageBlanks?.[activeBlankIdx]?.choices || []
      : activeTicketQuestion?.choices || [];

  // ============================================================================
  // SCREEN RENDERING (Main Menu / Service Map / Study & Shop Hub / Café Floor)
  // ============================================================================
  const leadCustomer = activeParty?.customers[0];
  const partyTheme = activeParty ? BISTRO_COLOR_THEMES[activeParty.colorId] : null;
  const activeArchetypeSpec = activeParty ? ARCHETYPE_RULES[activeParty.archetype] : null;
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
    const isNextWorldLocked = !isWorldUnlocked(currentLevel.sector, progress.starsByShift);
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
          navigateWithTransition('SERVICE_MAP', { label: 'Opening Service Map...' })
        }
        onOpenStudyHub={(tab) =>
          navigateWithTransition('STUDY_HUB', {
            studyTab: tab,
            label: tab === 'SHOP' ? 'Opening Bistro Shop...' : 'Opening Study & Shop...',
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
        isMusicMuted={isMusicMuted}
        isSfxMuted={isSfxMuted}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        onToggleMusicMute={toggleMusicMute}
        onToggleSfxMute={toggleSfxMute}
        onChangeMusicVolume={handleChangeMusicVolume}
        onChangeSfxVolume={handleChangeSfxVolume}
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
        onBack={() =>
          navigateWithTransition('MAIN_MENU', { label: 'Returning to Main Menu...' })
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
          const nextSession: CustomPracticeSession = {
            kind: 'TOPIC',
            topic,
            difficulty,
            inputMode,
          };
          setCustomSession(nextSession);
          startNewShift(currentLevel, nextSession, difficulty, {
            showEntryIntro: true,
            withTransition: true,
            transitionLabel: `Opening Topic ${topic.topicNumber}...`,
          });
        }}
        onSelectStepDrill={(step, difficulty, inputMode) => {
          const nextSession: CustomPracticeSession = {
            kind: 'RECIPE',
            step,
            difficulty,
            inputMode,
          };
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
    <div
      className="fixed inset-0 w-full h-[100dvh] overflow-hidden bg-[#3D2432] text-[#2A1824] select-none"
      style={{ WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none' }}
    >
      {/* LEVEL ENTRY SERVER OPENING CHAT BUBBLE (Every Entry, Skipped on Restarts) */}
      {showServerIntro && shiftStatus === 'PLAYING' && (
        <ServerBriefingBubble
          brief={levelIntroBrief}
          onAdvance={() => {
            setShowServerIntro(false);
            if (shiftHasNewMaterial) {
              setIsPreShiftTutorial(true);
              setIsTutorialOpen(true);
            }
          }}
        />
      )}

      {/* PRE-SHIFT OR QUICK-PEEK TUTORIAL RECIPE / TOPIC / ALMANAC MODAL */}
      {isTutorialOpen && (
        <TutorialRecipeModal
          step={tutorialStep}
          topic={tutorialTopic}
          vocabItems={tutorialVocabItems}
          almanacTitle={customSession?.kind === 'ALMANAC' ? customSession.title : null}
          shiftTitle={
            customSession
              ? customSession.kind === 'TOPIC'
                ? `Topic ${customSession.topic.topicNumber}`
                : customSession.kind === 'RECIPE'
                ? `Recipe #${customSession.step.stepNumber}`
                : 'Almanac Practice'
              : `Shift ${currentLevel.levelNumber}`
          }
          isPreShift={isPreShiftTutorial}
          onCloseAndStart={() => setIsTutorialOpen(false)}
        />
      )}

      {/* ELECTRICITY BREAKER WIRING MINIGAME MODAL (Level 5+) */}
      {isWiringModalOpen && floorState.electricityOutage && shiftStatus === 'PLAYING' && (
        <ElectricityWiringModal
          levelNumber={effectiveLevelConfig.levelNumber}
          discoveredWordIds={progress.discoveredWordIds}
          onSolved={() => {
            soundFX.playPowerRestore();
            const prev = floorStateRef.current;
            commitFloorState({
              ...prev,
              electricityOutage: false,
            });
            setScore((s) => s + Math.floor(75 / 6));
            setShiftTipsEarned((t) => t + Math.floor((12 * upgradeEffects.tipMultiplier) / 6));
            setIsWiringModalOpen(false);
          }}
          onClose={() => setIsWiringModalOpen(false)}
        />
      )}

      {/* ANIMATED ALMANAC CAPTURE OVERLAY */}
      <AlmanacCaptureOverlay
        capturedItems={capturedAlmanacItems}
        totalCollected={progress.discoveredWordIds.length}
      />

      {/* FULL-SCREEN PITCH-BLACK OUTAGE + ELECTRIC CURRENT + FLASHLIGHT CURSOR */}
      <PowerOutageOverlay
        active={
          floorState.electricityOutage &&
          shiftStatus === 'PLAYING' &&
          !isTutorialOpen &&
          !showServerIntro
        }
        wiringModalOpen={isWiringModalOpen}
        panelAnchor={panelAnchor}
      />

      {/* FULL-SCREEN RESTAURANT STAGE (Zero Website Navbar!) */}
      <main
        className="w-full h-full flex items-center justify-center relative touch-none select-none"
        style={{
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
      >
        <IsometricCafeFloor
          worldNumber={effectiveLevelConfig.sector}
          levelNumber={effectiveLevelConfig.levelNumber}
          hasMoreCustomers={
            floorState.pendingParties.length > 0 || floorState.pendingPhoneCalls > 0
          }
          slots={floorState.slots}
          waitingQueue={floorState.waitingQueue}
          selectedSlotIndex={selectedSlotIndex}
          selectedTrayId={selectedTrayId}
          isDrinkArmed={isDrinkArmed}
          server={floorState.server}
          chef={floorState.chef}
          passSlots={floorState.passSlots}
          actionChain={floorState.actionChain}
          onSelectReadyTray={handleSelectReadyTray}
          onClickPassSlot={handleClickPassSlot}
          onToggleDrinkArmed={() => {
            soundFX.playUiClick();
            setIsDrinkArmed((prev) => !prev);
          }}
          onClickCoolerStation={handleClickCoolerStation}
          onSeatPartyImmediate={handleSeatPartyImmediate}
          onClickTable={handleClickTable}
          onClickFloor={handleClickFloor}
          onDragServeTray={handleDragServeTray}
          hasDrinkCooler={hasDrinkCooler}
          coolerReady={floorState.coolerReady}
          coolerCooldownProgress={coolerCooldownProgress}
          onGiveDrink={handleGiveDrink}
          hasPodium={hasPodium}
          podiumReady={floorState.podiumReady}
          podiumCooldownProgress={podiumCooldownProgress}
          podiumActiveSec={floorState.podiumActiveSec}
          onUsePodium={handleUsePodium}
          hasDessertStand={hasDessertStand}
          isDessertArmed={isDessertArmed}
          onToggleDessertArmed={() => {
            soundFX.playUiClick();
            setIsDessertArmed((prev) => !prev);
          }}
          onClickDessertStation={handleClickDessertStation}
          onGiveDessert={handleGiveDessert}
          hasElectricityPanel={hasElectricityPanel}
          electricityOutage={floorState.electricityOutage}
          onClickElectricityPanel={handleClickElectricityPanel}
          onPanelAnchorChange={setPanelAnchor}
          hasPhoneOrders={hasPhoneOrders}
          activePhoneCall={floorState.activePhoneCall}
          packagingSlot={floorState.packagingSlot}
          floatingPopups={floorState.floatingPopups}
          floorTapRing={floorState.floorTapRing}
          onClickPhone={handleClickPhone}
          onClickPackagingTable={handleClickPackagingTable}
          onDragServePackaging={handleDragServePackaging}
          startingPeriodSec={floorState.startingPeriodSec}
          floorDiff={currentFloorDiff}
          onSkipStartingPeriod={() => {
            const prev = floorStateRef.current;
            if (prev.startingPeriodSec <= 0) return;
            soundFX.playUiClick();
            commitFloorState({ ...prev, startingPeriodSec: 0.001 });
          }}
          isMobileLayout={isMobileViewport}
        />
      </main>

      {/* MOBILE TOP-LEFT HUD POD: SHRUNKEN OPEN/CLOSED + ANGRY STRIKES */}
      <div className="flex desktop:hidden fixed top-1.5 left-2 z-20 pointer-events-auto">
        <div className="cozy-slab-plum rounded-xl px-1.5 py-0.5 flex flex-col gap-0.5 min-w-[96px]">
          <div className="flex items-center justify-between gap-1.5 w-full">
            <span
              className={`px-1.5 py-0.5 rounded text-[#FFFDF7] font-display font-extrabold text-[9px] tracking-wider leading-none ${
                floorState.pendingParties.length > 0 || floorState.pendingPhoneCalls > 0
                  ? 'bg-gradient-to-b from-[#39A086] to-[#246E5A] shadow-[0_1.5px_0_#154236,inset_0_1px_0_rgba(255,255,255,0.3)]'
                  : 'bg-gradient-to-b from-rose-500 to-rose-700 shadow-[0_1.5px_0_#881337,inset_0_1px_0_rgba(255,255,255,0.3)]'
              }`}
            >
              {floorState.pendingParties.length > 0 || floorState.pendingPhoneCalls > 0
                ? 'OPEN'
                : 'CLOSED'}
            </span>
            <span className="font-mono font-extrabold text-[10px] text-[#FFFDF7] tabular-nums leading-none">
              {customersServed}/{dailyTotalParties}
            </span>
          </div>
          <div className="flex items-center justify-between gap-1 w-full">
            <span className="text-[9px] font-display font-bold uppercase text-[#E8D8C0] leading-none">
              Angry
            </span>
            <div className="flex items-center gap-0.5 font-mono text-[8px] font-extrabold">
              {[0, 1, 2].map((idx) => {
                const isLost = idx < floorState.angryDepartures;
                return (
                  <span
                    key={idx}
                    className={`w-3.5 h-3 flex items-center justify-center rounded ${
                      isLost
                        ? 'bg-gradient-to-b from-rose-500 to-rose-700 text-white shadow-[0_1px_0_#881337]'
                        : 'bg-[#2A1824] text-[#9A687E] shadow-[inset_0_1px_1.5px_rgba(0,0,0,0.45)]'
                    }`}
                  >
                    {isLost ? 'X' : '·'}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE TOP-RIGHT HUD CLUSTER: SHRUNKEN MONEY BANK + SMALL CIRCLE PAUSE */}
      <div className="flex desktop:hidden fixed top-2 right-2 z-20 items-center gap-1.5 pointer-events-auto">
        <div className="cozy-slab-plum rounded-xl px-2 py-1 min-w-[116px]">
          <div className="flex items-center justify-between gap-1.5 text-[8px] font-display font-extrabold uppercase tracking-wide leading-none">
            <span className={isExpertAchieved ? 'text-[#FDE68A]' : 'text-[#F7BA55]'}>
              {isExpertAchieved
                ? 'EXPERT!'
                : `EXP ${shiftProfile.expertScore.toLocaleString()}`}
            </span>
            <span
              className={`inline-flex items-center gap-0.5 font-mono ${
                combo >= 3
                  ? 'text-[#F7BA55]'
                  : combo === 2
                  ? 'text-[#78C8BE]'
                  : 'text-[#E8D8C0]'
              }`}
            >
              <Flame className="w-2.5 h-2.5 fill-current" />
              x{combo}
            </span>
          </div>

          <div className="w-full h-1.5 rounded-full bg-[#24131D] p-[1px] shadow-[inset_0_1px_1.5px_rgba(0,0,0,0.5)] overflow-hidden my-0.5">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isExpertAchieved
                  ? 'bg-gradient-to-r from-[#F7BA55] via-[#FDE68A] to-[#FFFBEB]'
                  : 'bg-gradient-to-r from-[#38A88D] via-[#5CD3C0] to-[#99EBE0]'
              }`}
              style={{ width: `${expertProgressPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-2 bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] shadow-[0_1.5px_0_#C9B696,inset_0_1px_0_rgba(255,255,255,0.9)] rounded-md px-1.5 py-0.5 leading-none">
            <div className="flex items-center gap-0.5 font-mono font-extrabold text-[11px] text-[#2A1824] tabular-nums">
              <span className="text-[#2E856E]">$</span>
              <span>{score.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-0.5 font-mono font-bold text-[10px] text-[#B45309] tabular-nums">
              <Coins className="w-2.5 h-2.5 text-[#D97706]" />
              <span>+{shiftTipsEarned}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setShiftStatus((prev) => (prev === 'PLAYING' ? 'PAUSED' : 'PLAYING'))
          }
          className="w-9 h-9 rounded-full bg-gradient-to-b from-[#FDE68A] via-[#F7BA55] to-[#EA9A35] hover:brightness-105 text-[#2A1824] shadow-[0_3px_0_#9A571A,inset_0_1.5px_0_rgba(255,255,255,0.7)] active:shadow-[0_1px_0_#9A571A] active:translate-y-[2px] transition-all flex items-center justify-center cursor-pointer shrink-0"
          title="Pause & Settings"
          aria-label="Pause and Settings"
        >
          {shiftStatus === 'PLAYING' ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current" />
          )}
        </button>
      </div>

      {/* COZY BISTRO BOTTOM-CENTER IN-GAME HUD CONSOLE (Desktop Only - Unchanged) */}
      <div className="hidden desktop:flex fixed bottom-2.5 left-1/2 -translate-x-1/2 z-20 items-end gap-2 px-2 pointer-events-auto">
        {/* LEFT PLUM POD: OPEN / CLOSED + TABLES SERVED + ANGRY STRIKES */}
        <div className="cozy-slab-plum rounded-2xl px-3 py-1.5 flex flex-col items-center gap-1 min-w-[134px]">
          <div className="flex items-center gap-2 w-full justify-between">
            <span
              className={`px-2 py-0.5 rounded-md text-[#FFFDF7] font-display font-extrabold text-[10px] tracking-wider leading-none ${
                floorState.pendingParties.length > 0 || floorState.pendingPhoneCalls > 0
                  ? 'bg-gradient-to-b from-[#39A086] to-[#246E5A] shadow-[0_2px_0_#154236,inset_0_1px_0_rgba(255,255,255,0.3)]'
                  : 'bg-gradient-to-b from-rose-500 to-rose-700 shadow-[0_2px_0_#881337,inset_0_1px_0_rgba(255,255,255,0.3)]'
              }`}
            >
              {floorState.pendingParties.length > 0 || floorState.pendingPhoneCalls > 0
                ? 'OPEN'
                : 'CLOSED'}
            </span>
            <span className="font-mono font-extrabold text-xs text-[#FFFDF7] tabular-nums leading-none">
              {customersServed}/{dailyTotalParties}
            </span>
          </div>
          <div className="flex items-center gap-1 w-full justify-between">
            <span className="text-[10px] font-display font-bold uppercase text-[#E8D8C0]">
              Angry
            </span>
            <div className="flex items-center gap-1 font-mono text-[10px] font-extrabold">
              {[0, 1, 2].map((idx) => {
                const isLost = idx < floorState.angryDepartures;
                return (
                  <span
                    key={idx}
                    className={`w-4 h-3.5 flex items-center justify-center rounded ${
                      isLost
                        ? 'bg-gradient-to-b from-rose-500 to-rose-700 text-white shadow-[0_1.5px_0_#881337]'
                        : 'bg-[#2A1824] text-[#9A687E] shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)]'
                    }`}
                  >
                    {isLost ? 'X' : '·'}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* CENTER SCORE / EXPERT GOAL / TIPS / COMBO CONSOLE */}
        <div className="cozy-slab-plum rounded-2xl px-3.5 py-1.5 min-w-[234px] sm:min-w-[274px]">
          <div className="flex items-center justify-between gap-3 text-[10px] font-display font-extrabold uppercase tracking-wide leading-tight">
            <span className={isExpertAchieved ? 'text-[#FDE68A]' : 'text-[#F7BA55]'}>
              {isExpertAchieved
                ? 'EXPERT REACHED!'
                : `EXPERT ${shiftProfile.expertScore.toLocaleString()}`}
            </span>
            <span
              className={`inline-flex items-center gap-0.5 font-mono ${
                combo >= 3
                  ? 'text-[#F7BA55]'
                  : combo === 2
                  ? 'text-[#78C8BE]'
                  : 'text-[#E8D8C0]'
              }`}
            >
              <Flame className="w-3 h-3 fill-current" />
              x{combo}
            </span>
          </div>

          <div className="w-full h-2 rounded-full bg-[#24131D] p-[2px] shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)] overflow-hidden my-1">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isExpertAchieved
                  ? 'bg-gradient-to-r from-[#F7BA55] via-[#FDE68A] to-[#FFFBEB]'
                  : 'bg-gradient-to-r from-[#38A88D] via-[#5CD3C0] to-[#99EBE0]'
              }`}
              style={{ width: `${expertProgressPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-2 bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] shadow-[0_2px_0_#C9B696,inset_0_1px_0_rgba(255,255,255,0.9)] rounded-lg px-2.5 py-0.5 leading-tight">
            <div className="flex items-center gap-1 font-mono font-extrabold text-sm text-[#2A1824] tabular-nums">
              <span className="text-[#2E856E]">$</span>
              <span>{score.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-1 font-mono font-bold text-xs text-[#B45309] tabular-nums">
              <Coins className="w-3.5 h-3.5 text-[#D97706]" />
              <span>+{shiftTipsEarned}</span>
            </div>
          </div>
        </div>

        {/* RIGHT PLUM POD: PAUSE BUTTON (WITH SETTINGS) + SHIFT LEVEL BADGE */}
        <div className="cozy-slab-plum rounded-2xl px-3 py-1.5 flex flex-col items-center gap-1 min-w-[104px]">
          <button
            onClick={() =>
              setShiftStatus((prev) => (prev === 'PLAYING' ? 'PAUSED' : 'PLAYING'))
            }
            className="px-3.5 py-1 rounded-full bg-gradient-to-b from-[#FDE68A] via-[#F7BA55] to-[#EA9A35] hover:brightness-105 text-[#2A1824] font-display font-extrabold text-[11px] tracking-wider shadow-[0_3px_0_#9A571A,inset_0_1.5px_0_rgba(255,255,255,0.7)] active:shadow-[0_1px_0_#9A571A] active:translate-y-[2px] transition-all flex items-center gap-1 cursor-pointer"
            title="Pause & Settings"
            aria-label="Pause and Settings"
          >
            {shiftStatus === 'PLAYING' ? (
              <Pause className="w-3 h-3 fill-current" />
            ) : (
              <Play className="w-3 h-3 fill-current" />
            )}
            <span>PAUSE</span>
          </button>

          <div className="font-display font-extrabold text-[10px] uppercase tracking-wider text-[#FDE68A] tabular-nums leading-tight">
            {customSession
              ? customSession.kind === 'TOPIC'
                ? `TOPIC ${customSession.topic.topicNumber} · ${selectedDifficulty}★`
                : customSession.kind === 'RECIPE'
                ? `RECIPE #${customSession.step.stepNumber} · ${selectedDifficulty}★`
                : `ALMANAC · ${selectedDifficulty}★`
              : `SHIFT ${currentLevel.levelNumber} · ${selectedDifficulty}★`}
          </div>
        </div>
      </div>

      {/* SLIDE-OUT MENU BOOK DRAWER (Shrunken on Mobile, Unchanged on Desktop) */}
      <aside
        aria-label="Table Order Menu Book"
        className={`fixed bottom-2 left-2 right-2 top-auto mx-auto w-[calc(100vw-16px)] max-w-[380px] max-h-[68dvh] flex flex-col mobile-landscape:top-2 mobile-landscape:right-2 mobile-landscape:bottom-2 mobile-landscape:left-auto mobile-landscape:mx-0 mobile-landscape:w-[325px] mobile-landscape:max-w-[325px] mobile-landscape:max-h-none desktop:top-3 desktop:right-3 desktop:bottom-3 desktop:left-auto desktop:mx-0 desktop:w-[460px] desktop:max-w-none desktop:max-h-none desktop:block z-30 transition-transform duration-300 ease-out ${
          isMenuOpen
            ? 'translate-y-0 translate-x-0'
            : 'translate-y-[120%] mobile-landscape:translate-y-0 mobile-landscape:translate-x-[120%] desktop:translate-y-0 desktop:translate-x-[120%] pointer-events-none'
        }`}
      >
        <div
          className={`h-full min-h-0 cozy-slab-plum rounded-[20px] desktop:rounded-[30px] p-1.5 desktop:p-3 flex flex-col ${
            isPenaltyLocked ? 'animate-shake-penalty' : ''
          }`}
        >
          <div className="flex-1 min-h-0 cozy-slab-cream rounded-[15px] desktop:rounded-[22px] p-2.5 desktop:p-5 flex flex-col justify-between overflow-y-auto bistro-scroll-transient">
            {activeTicketQuestion &&
              ((activeMenuSource === 'TABLE' &&
                activeParty &&
                selectedSlotIndex !== null &&
                leadCustomer) ||
                (activeMenuSource === 'PHONE' && floorState.activePhoneCall)) && (
              <>
                {/* Menu Header */}
                <div className="flex items-center justify-between gap-2 pb-2 desktop:pb-3 border-b-2 border-dashed border-[#DFCEB2]">
                  {activeMenuSource === 'TABLE' &&
                  activeParty &&
                  selectedSlotIndex !== null &&
                  leadCustomer ? (
                    <div className="flex items-center gap-2 desktop:gap-2.5 min-w-0">
                      <div className="w-10 h-10 desktop:w-14 desktop:h-14 rounded-xl desktop:rounded-2xl bg-[#F4EBD9] shadow-[inset_0_2px_4px_rgba(42,24,36,0.1)] flex items-center justify-center shrink-0 overflow-hidden">
                        <svg viewBox="-22 -36 44 50" className="w-9 h-9 desktop:w-12 desktop:h-12">
                          <VoxelCustomerSVG
                            x={0}
                            y={8}
                            variant={leadCustomer.avatarVariant}
                            archetype={activeParty.archetype}
                            facing="front"
                            served={false}
                            isCurrentTarget={true}
                            seatIndex={0}
                            size="normal"
                            scaleMult={1.08}
                            isAngry={activeParty.hearts <= 1}
                            colorId={activeParty.colorId}
                          />
                        </svg>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display font-bold text-sm desktop:text-lg text-[#2A1824] leading-none">
                            Table {selectedSlotIndex + 1} · {activeParty.size}p
                          </span>
                          {partyTheme && (
                            <svg viewBox="-12 -12 24 24" className="w-4 h-4 desktop:w-5 desktop:h-5 shrink-0">
                              <BistroSuitEmblemSVG colorId={activeParty.colorId} size={0.95} />
                            </svg>
                          )}
                        </div>
                        <div className="font-display font-bold text-[11px] desktop:text-xs text-[#694656] mt-0.5 desktop:mt-1 truncate">
                          {activeArchetypeSpec?.label} · {activeTicketQuestion.dishName}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 desktop:gap-2.5 min-w-0">
                      <div className="w-8 h-8 desktop:w-11 desktop:h-11 rounded-xl desktop:rounded-2xl bg-[#E7F8F3] shadow-[inset_0_2px_4px_rgba(20,61,51,0.14)] flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4 desktop:w-5 desktop:h-5 text-[#143D33]" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display font-bold text-sm desktop:text-lg text-[#2A1824] leading-none">
                            Phone Takeout
                          </span>
                          <span className="px-1.5 py-0.5 rounded-md bg-[#14B8A6] text-white font-mono text-[9px] desktop:text-[10px] font-extrabold">
                            TO-GO
                          </span>
                        </div>
                        <div className="font-display font-bold text-[11px] desktop:text-xs text-[#694656] mt-0.5 desktop:mt-1 truncate">
                          {floorState.activePhoneCall?.callerName} · {activeTicketQuestion.dishName}
                        </div>
                      </div>
                    </div>
                  )}

                  <button
                    onClick={() => {
                      soundFX.playMenuClose();
                      setSelectedSlotIndex(null);
                      setIsPhoneMenuOpen(false);
                    }}
                    className="w-7 h-7 desktop:w-9 desktop:h-9 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] hover:brightness-105 text-[#3D2432] shadow-[0_2px_0_#BEA986] desktop:shadow-[0_3px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.8)] active:translate-y-[2px] flex items-center justify-center cursor-pointer transition-all shrink-0"
                    title="Close Menu Book"
                    aria-label="Close Menu Book"
                  >
                    <X className="w-3.5 h-3.5 desktop:w-4 desktop:h-4" />
                  </button>
                </div>

                {/* Archetype Special Banner for Businessman or Food Critic */}
                {activeMenuSource === 'TABLE' && activeParty?.isCritic ? (
                  <div className="mt-1.5 desktop:mt-2 px-2.5 desktop:px-3 py-1 desktop:py-1.5 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#FEF08A] to-[#FACC15] shadow-[0_2px_0_#A16207] desktop:shadow-[0_3px_0_#A16207] text-[11px] desktop:text-xs font-display font-bold text-[#422006] text-center">
                    Food Critic · 2× Tips · {activeParty.criticSourceWrongId ? 'Past Mistake Review' : 'Review Test'}
                  </div>
                ) : activeMenuSource === 'TABLE' && activeArchetypeSpec?.wrongAnswerCostsHeart ? (
                  <div className="mt-1.5 desktop:mt-2 px-2.5 desktop:px-3 py-1 desktop:py-1.5 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] shadow-[0_2px_0_#D8A656] desktop:shadow-[0_3px_0_#D8A656] text-[11px] desktop:text-xs font-display font-bold text-amber-950 text-center">
                    Businessman: +25% Tips · Wrong answer costs 1 ♥
                  </div>
                ) : null}

                {/* Error / Gated Answer Reveal Feedback Banner */}
                {feedbackBanner && (
                  <div
                    className={`mt-2 desktop:mt-3 rounded-xl desktop:rounded-2xl px-2.5 desktop:px-4 py-1.5 desktop:py-2.5 flex flex-col gap-1 desktop:gap-1.5 text-xs desktop:text-sm ${
                      feedbackBanner.type === 'SUCCESS'
                        ? 'bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] text-[#143D33] shadow-[0_3px_0_#78C8BE]'
                        : feedbackBanner.type === 'SOFT_ACCENT'
                        ? 'bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] text-amber-950 shadow-[0_3px_0_#D8A656]'
                        : 'bg-gradient-to-b from-[#FCE8EC] to-[#F7CCD5] text-rose-950 shadow-[0_3px_0_#CF8A97]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 desktop:gap-2 font-display font-bold">
                        {feedbackBanner.type === 'SUCCESS' ? (
                          <Check className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 text-[#2E856E] shrink-0" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 text-rose-600 shrink-0" />
                        )}
                        <span>{feedbackBanner.message}</span>
                      </div>

                      {feedbackBanner.type === 'ERROR' && !feedbackBanner.revealed && (
                        <button
                          type="button"
                          onClick={handleRevealWrongAnswer}
                          disabled={!feedbackBanner.isFreeReveal && score < REVEAL_ANSWER_COST}
                          className={`px-2 desktop:px-2.5 py-0.5 desktop:py-1 rounded-lg desktop:rounded-xl font-display font-extrabold text-[11px] desktop:text-xs inline-flex items-center gap-1 shrink-0 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:translate-y-[1px] ${
                            feedbackBanner.isFreeReveal
                              ? 'bg-gradient-to-b from-[#39A086] to-[#246E5A] text-white shadow-[0_2px_0_#154236]'
                              : 'bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                          }`}
                        >
                          <Eye className="w-3 h-3 desktop:w-3.5 desktop:h-3.5" />
                          <span>
                            {feedbackBanner.isFreeReveal
                              ? 'Reveal · FREE'
                              : `Reveal · $${REVEAL_ANSWER_COST.toLocaleString()}`}
                          </span>
                        </button>
                      )}
                    </div>

                    {(feedbackBanner.type !== 'ERROR' || feedbackBanner.revealed) && (
                      <div className="pl-5 desktop:pl-6 space-y-0.5">
                        {feedbackBanner.revealAnswerText && (
                          <div className="text-[11px] desktop:text-xs font-display font-extrabold text-[#2A1824]">
                            {feedbackBanner.revealAnswerText}
                          </div>
                        )}
                        {feedbackBanner.ruleExplanation && (
                          <div className="text-[11px] desktop:text-xs font-semibold text-[#4B303D]">
                            {feedbackBanner.ruleExplanation}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Question Prompt & Spanish Target Sentence / Mini-Note */}
                <div className="my-auto py-2 desktop:py-4 space-y-2.5 desktop:space-y-4">
                  <div className="space-y-1.5 desktop:space-y-3 text-center">
                    <p className="text-sm desktop:text-lg font-bold text-[#4B303D] leading-snug">
                      <HighlightableSpanishText
                        text={activeTicketQuestion.englishPrompt}
                        language="en"
                        discoveredWordIds={progress.discoveredWordIds}
                        shiftNewWordIds={currentShiftNewWordIds}
                        suppressWordIds={suppressedHintWordIds}
                        disableHints={disableEnglishPromptHints}
                        allowNewWordSpoilers={!isAlmanacDrill}
                        hideGenderHint={hideNounGenderHints}
                      />
                    </p>

                    <div className="py-2 px-3 desktop:py-4 desktop:px-4 rounded-xl desktop:rounded-2xl bg-[#F4EBD9] shadow-[inset_0_2px_5px_rgba(42,24,36,0.1)] text-lg desktop:text-[26px] font-extrabold text-[#2A1824] tracking-tight leading-snug">
                      {activeTicketQuestion.inputMode === 'MESSAGE_CLOZE'
                        ? renderMessageClozeNote(activeTicketQuestion)
                        : renderSpanishSentence(activeTicketQuestion.spanishPrompt)}
                    </div>
                  </div>

                  {/* Mini-Note Blank Progress Indicator */}
                  {activeTicketQuestion.inputMode === 'MESSAGE_CLOZE' &&
                    activeTicketQuestion.messageBlanks && (
                      <div className="flex items-center justify-center text-[11px] desktop:text-xs font-display font-bold text-[#694656] px-1">
                        <span>
                          Blank [{activeBlankIdx + 1}] of{' '}
                          {activeTicketQuestion.messageBlanks.length}
                        </span>
                      </div>
                    )}

                  {/* Input Controls */}
                  <div className="space-y-2 desktop:space-y-3">
                    {activeTicketQuestion.inputMode === 'CLOZE' &&
                      activeTicketQuestion.answerLanguage !== 'en' && (
                        <div className="flex flex-wrap items-center justify-center gap-1 desktop:gap-1.5 bg-[#F2E7D4] px-2 desktop:px-3 py-1.5 desktop:py-2 rounded-xl desktop:rounded-2xl shadow-[inset_0_2px_4px_rgba(42,24,36,0.08)]">
                          {ACCENT_CHARS.map((ch) => (
                            <button
                              key={ch}
                              type="button"
                              onClick={() => handleInsertAccent(ch)}
                              className="min-w-[28px] desktop:min-w-[34px] h-7 desktop:h-8 px-1.5 desktop:px-2 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] hover:from-[#FDE68A] hover:to-[#F7BA55] text-[#2A1824] font-mono text-xs desktop:text-sm font-bold shadow-[0_2px_0_#BEA986] desktop:shadow-[0_3px_0_#BEA986,inset_0_1px_0_rgba(255,255,255,0.9)] active:translate-y-[2px] active:shadow-[0_1px_0_#BEA986] transition-all cursor-pointer"
                            >
                              {ch}
                            </button>
                          ))}
                        </div>
                      )}

                    {(activeTicketQuestion.inputMode === 'BINARY_TOGGLE' ||
                      activeTicketQuestion.inputMode === 'FOUR_CHOICE' ||
                      activeTicketQuestion.inputMode === 'MESSAGE_CLOZE') &&
                      currentChoices.length > 0 && (
                        <div className="grid grid-cols-2 gap-2 desktop:gap-3">
                          {currentChoices.map((choice, idx) => {
                            const hotkeyLetter = ['A', 'B', 'C', 'D'][idx];
                            const styleSpec =
                              PASTEL_BUTTON_STYLES[idx % PASTEL_BUTTON_STYLES.length];
                            const isDepressed = pressedChoiceIdx === idx;

                            return (
                              <button
                                key={`${choice}-${idx}`}
                                disabled={isPenaltyLocked}
                                onClick={() => handleAnswerSubmit(choice, idx)}
                                className={`w-full group flex items-center justify-between gap-1.5 desktop:gap-2 px-2.5 py-2 desktop:px-4 desktop:py-3.5 rounded-xl desktop:rounded-2xl transition-all duration-75 cursor-pointer disabled:opacity-50 ${
                                  styleSpec.base
                                } ${
                                  isDepressed
                                    ? 'translate-y-[3px] !shadow-none'
                                    : 'active:translate-y-[3px]'
                                }`}
                              >
                                <span className="min-w-0 flex-1 break-words text-xs desktop:text-lg font-display font-bold text-left leading-tight">
                                  {choice}
                                </span>

                                <span
                                  className={`text-[10px] desktop:text-xs font-mono font-extrabold px-1.5 desktop:px-2 py-0.5 rounded-md desktop:rounded-lg shrink-0 ${styleSpec.badge}`}
                                >
                                  {hotkeyLetter}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                    {/* Sentence Scramble Tiles */}
                    {activeTicketQuestion.inputMode === 'SCRAMBLE' &&
                      activeTicketQuestion.scrambleTokens && (
                        <div className="space-y-2 desktop:space-y-3">
                          <div className="min-h-[42px] desktop:min-h-[54px] p-2 desktop:p-3 rounded-xl desktop:rounded-2xl bg-[#F4EBD9] shadow-[inset_0_2px_4px_rgba(42,24,36,0.1)] flex flex-wrap items-center justify-between gap-1.5 desktop:gap-2">
                            <div className="flex flex-wrap items-center gap-1 desktop:gap-1.5">
                              {selectedScrambleIndices.length === 0 ? (
                                <span className="text-[11px] desktop:text-xs font-semibold text-[#694656]">
                                  Tap word tiles below in order...
                                </span>
                              ) : (
                                selectedScrambleIndices.map((tokenIdx, orderPos) => {
                                  const word = activeTicketQuestion.scrambleTokens![tokenIdx];
                                  return (
                                    <button
                                      key={`${tokenIdx}-${orderPos}`}
                                      type="button"
                                      onClick={() =>
                                        setSelectedScrambleIndices((prev) =>
                                          prev.filter((_, i) => i !== orderPos)
                                        )
                                      }
                                      className="px-2.5 py-1 desktop:px-3.5 desktop:py-1.5 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#5A3A4A] to-[#412836] text-[#FDE68A] shadow-[0_2px_0_#24131D] desktop:shadow-[0_3px_0_#24131D] text-xs desktop:text-sm font-display font-bold hover:from-rose-600 hover:to-rose-700 hover:text-white transition-all cursor-pointer"
                                    >
                                      {word}
                                    </button>
                                  );
                                })
                              )}
                            </div>

                            {selectedScrambleIndices.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setSelectedScrambleIndices([])}
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#694656] hover:text-[#2A1824] px-1.5 py-0.5 cursor-pointer"
                              >
                                <Delete className="w-3.5 h-3.5 desktop:w-4 desktop:h-4" />
                              </button>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 desktop:gap-2.5">
                            {activeTicketQuestion.scrambleTokens.map((token, idx) => {
                              const isUsed = selectedScrambleIndices.includes(idx);
                              const styleSpec =
                                PASTEL_BUTTON_STYLES[idx % PASTEL_BUTTON_STYLES.length];
                              return (
                                <button
                                  key={`${token}-${idx}`}
                                  type="button"
                                  disabled={isUsed || isPenaltyLocked}
                                  onClick={() => {
                                    soundFX.playTileTap();
                                    setSelectedScrambleIndices((prev) => [...prev, idx]);
                                  }}
                                  className={`px-2.5 py-1.5 desktop:px-4 desktop:py-2.5 rounded-xl desktop:rounded-2xl text-xs desktop:text-base font-display font-bold transition-all cursor-pointer ${
                                    isUsed
                                      ? 'bg-[#E5DCCB] text-[#B8A88E] shadow-none cursor-not-allowed translate-y-[3px]'
                                      : `${styleSpec.base} active:translate-y-[3px]`
                                  }`}
                                >
                                  {token}
                                </button>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            disabled={selectedScrambleIndices.length === 0 || isPenaltyLocked}
                            onClick={() => {
                              const phrase = selectedScrambleIndices
                                .map((i) => activeTicketQuestion.scrambleTokens![i])
                                .join(' ');
                              handleAnswerSubmit(phrase);
                            }}
                            className="w-full py-2.5 desktop:py-3.5 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 shadow-[0_4px_0_#17473B] desktop:shadow-[0_6px_0_#17473B,inset_0_2px_0_rgba(255,255,255,0.35)] active:translate-y-[4px] active:shadow-[0_2px_0_#17473B] disabled:opacity-40 text-white text-sm desktop:text-base font-display font-bold transition-all cursor-pointer"
                          >
                            Send Order to Chef
                          </button>
                        </div>
                      )}

                    {/* Cloze Typing Input */}
                    {activeTicketQuestion.inputMode === 'CLOZE' && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (clozeInput.trim()) {
                            handleAnswerSubmit(clozeInput);
                          }
                        }}
                        className="flex flex-col gap-2 desktop:gap-2.5"
                      >
                        <input
                          ref={clozeInputRef}
                          type="text"
                          disabled={isPenaltyLocked}
                          value={clozeInput}
                          onChange={(e) => setClozeInput(e.target.value)}
                          placeholder={
                            activeTicketQuestion.answerLanguage === 'en'
                              ? 'Type English translation...'
                              : 'Type Spanish answer...'
                          }
                          className="w-full px-3 py-2 desktop:px-4 desktop:py-3.5 rounded-xl desktop:rounded-2xl bg-[#FDF2D8] shadow-[inset_0_2px_5px_rgba(141,75,40,0.18),0_2px_0_#E4B45E] desktop:shadow-[inset_0_2px_5px_rgba(141,75,40,0.18),0_3px_0_#E4B45E] text-sm desktop:text-lg font-display font-bold text-[#2A1824] focus:outline-none focus:ring-2 focus:ring-[#F7BA55]"
                        />
                        <button
                          type="submit"
                          disabled={!clozeInput.trim() || isPenaltyLocked}
                          className="w-full py-2.5 desktop:py-3.5 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 shadow-[0_4px_0_#17473B] desktop:shadow-[0_6px_0_#17473B,inset_0_2px_0_rgba(255,255,255,0.35)] active:translate-y-[4px] active:shadow-[0_2px_0_#17473B] disabled:opacity-40 text-white text-sm desktop:text-base font-display font-bold transition-all cursor-pointer"
                        >
                          Send Order to Chef
                        </button>
                      </form>
                    )}
                  </div>
                </div>

                {/* Menu Footer */}
                <div className="pt-2 desktop:pt-3 border-t-2 border-dashed border-[#DFCEB2] flex items-center justify-between gap-2 text-[11px] desktop:text-xs font-display font-bold text-[#694656]">
                  <span className="truncate">{activeTicketQuestion.stepTitle}</span>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setIsPreShiftTutorial(false);
                      setIsTutorialOpen(true);
                    }}
                    className={`relative shrink-0 inline-flex items-center gap-1 desktop:gap-1.5 px-2.5 desktop:px-3 py-1 desktop:py-1.5 rounded-lg desktop:rounded-xl font-display font-bold text-[11px] desktop:text-xs transition-all cursor-pointer active:translate-y-[2px] ${
                      shiftHasNewMaterial
                        ? 'bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] hover:brightness-105 text-[#4A2B0A] shadow-[0_2px_0_#C9832B] desktop:shadow-[0_3px_0_#C9832B,inset_0_1.5px_0_rgba(255,255,255,0.85)] active:shadow-[0_1px_0_#C9832B]'
                        : 'bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] hover:brightness-105 text-[#3D2432] shadow-[0_2px_0_#BEA986] desktop:shadow-[0_3px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.85)] active:shadow-[0_1px_0_#BEA986]'
                    }`}
                  >
                    <BookOpen
                      className={`w-3 h-3 desktop:w-3.5 desktop:h-3.5 ${
                        shiftHasNewMaterial ? 'text-[#9A571A]' : 'text-[#5C3A21]'
                      }`}
                    />
                    <span>Shift Guide</span>
                    {shiftHasNewMaterial && (
                      <span
                        className="ml-0.5 inline-flex items-center gap-0.5 px-1 desktop:px-1.5 py-0.5 rounded-md bg-gradient-to-b from-[#39A086] to-[#246E5A] text-white text-[9px] desktop:text-[10px] font-mono font-extrabold tracking-wide shadow-[0_1.5px_0_#154236]"
                        title="New Spanish vocabulary or grammar rule in this shift"
                      >
                        <Sparkles className="w-2.5 h-2.5" />
                        NEW
                      </span>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* PAUSE & SETTINGS OVERLAY (Shrunk to fit mobile screen with zero scroll; Desktop unchanged) */}
      {shiftStatus === 'PAUSED' && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-2 desktop:p-4 z-40">
          <div className="max-w-[320px] mobile-landscape:max-w-[540px] desktop:max-w-md w-full cozy-slab-plum rounded-[20px] desktop:rounded-[32px] p-1.5 desktop:p-3">
            <div className="cozy-slab-cream rounded-[15px] desktop:rounded-[24px] p-2.5 mobile-landscape:p-3 desktop:p-6 text-center space-y-2 mobile-landscape:space-y-0 mobile-landscape:grid mobile-landscape:grid-cols-12 mobile-landscape:gap-2.5 mobile-landscape:items-stretch desktop:block desktop:space-y-4 overflow-hidden desktop:overflow-y-auto">
              {/* Mobile Landscape Left Col / Portrait Top */}
              <div className="mobile-landscape:col-span-7 desktop:contents space-y-1.5 desktop:space-y-4 flex flex-col justify-between">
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

                {/* Audio & Shift Guide Settings */}
                <div className="bg-[#F4EBD9] shadow-[inset_0_2px_4px_rgba(42,24,36,0.08)] rounded-xl desktop:rounded-2xl p-2 desktop:p-3.5 space-y-1 desktop:space-y-2.5 text-left">
                  <div className="hidden desktop:block text-[11px] font-display font-bold uppercase tracking-wider text-[#694656]">
                    Settings &amp; Utilities
                  </div>
                  <div className="space-y-1 desktop:space-y-2">
                    <AudioVolumeControl
                      kind="music"
                      variant="panel"
                      volume={musicVolume}
                      isMuted={isMusicMuted}
                      onToggleMute={toggleMusicMute}
                      onChangeVolume={handleChangeMusicVolume}
                    />
                    <AudioVolumeControl
                      kind="sfx"
                      variant="panel"
                      volume={sfxVolume}
                      isMuted={isSfxMuted}
                      onToggleMute={toggleSfxMute}
                      onChangeVolume={handleChangeSfxVolume}
                    />
                  </div>
                  {currentOst && (
                    <div className="text-[9px] desktop:text-[11px] font-semibold text-[#694656] text-center truncate">
                      Track: {currentOst.title}
                    </div>
                  )}
                  <button
                    onClick={() => {
                      setIsPreShiftTutorial(false);
                      setIsTutorialOpen(true);
                    }}
                    className="w-full mobile-landscape:hidden py-1.5 desktop:py-2.5 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] hover:brightness-105 text-[#4A2B0A] shadow-[0_2px_0_#C9832B] desktop:shadow-[0_4px_0_#C9832B,inset_0_1.5px_0_rgba(255,255,255,0.8)] active:translate-y-[2px] active:shadow-[0_1px_0_#C9832B] font-display font-bold text-[11px] desktop:text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Open Shift Guide &amp; Vocab</span>
                  </button>
                </div>
              </div>

              {/* Mobile Landscape Right Col / Portrait Bottom Actions */}
              <div className="mobile-landscape:col-span-5 desktop:contents flex flex-col justify-between gap-1.5">
                <div className="flex flex-col gap-1.5 desktop:gap-3 my-auto desktop:my-0">
                  <button
                    onClick={() => setShiftStatus('PLAYING')}
                    className="w-full py-2 desktop:py-3.5 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 text-white font-display font-bold text-sm desktop:text-lg shadow-[0_3px_0_#17473B] desktop:shadow-[0_6px_0_#17473B,inset_0_2px_0_rgba(255,255,255,0.35)] active:shadow-[0_1px_0_#17473B] active:translate-y-[2px] desktop:active:translate-y-[4px] transition-all cursor-pointer"
                  >
                    Resume Service
                  </button>
                  <button
                    onClick={() => {
                      setIsPreShiftTutorial(false);
                      setIsTutorialOpen(true);
                    }}
                    className="hidden mobile-landscape:flex desktop:hidden w-full py-1.5 rounded-xl bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] hover:brightness-105 text-[#4A2B0A] shadow-[0_2px_0_#C9832B] active:translate-y-[2px] font-display font-bold text-[11px] items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Shift Guide &amp; Vocab</span>
                  </button>
                  <div className="grid grid-cols-2 gap-1.5 desktop:gap-3">
                    <button
                      onClick={() =>
                        startNewShift(currentLevel, customSession, selectedDifficulty, {
                          showEntryIntro: false,
                          withTransition: false,
                        })
                      }
                      className="py-1.5 desktop:py-2.5 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] hover:brightness-105 text-[#2A1824] font-display font-bold text-[11px] desktop:text-sm shadow-[0_2px_0_#9A571A] desktop:shadow-[0_4px_0_#9A571A,inset_0_1.5px_0_rgba(255,255,255,0.65)] active:shadow-[0_1px_0_#9A571A] active:translate-y-[2px] desktop:active:translate-y-[3px] transition-all cursor-pointer"
                    >
                      Restart Shift
                    </button>
                    <button
                      onClick={() =>
                        customSession
                          ? navigateWithTransition('STUDY_HUB', {
                              studyTab: customReturnTab,
                              label: `Opening ${customReturnLabel}...`,
                            })
                          : navigateWithTransition('MAIN_MENU', {
                              label: 'Returning to Main Menu...',
                            })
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

      {/* VICTORY ANIMATED GUEST CHECK BILL */}
      {shiftStatus === 'VICTORY' && (() => {
        const nextLvl =
          !customSession && currentLevel.levelNumber < CAMPAIGN_LEVELS.length
            ? CAMPAIGN_LEVELS[currentLevel.levelNumber]
            : null;
        const nextWorldMeta = nextLvl
          ? WORLDS.find((w) => w.worldNumber === nextLvl.sector)
          : undefined;
        const nextLevelInfo = nextLvl
          ? {
              levelNumber: nextLvl.levelNumber,
              unlocked: isWorldUnlocked(nextLvl.sector, progress.starsByShift),
              requiredStars: nextWorldMeta?.requiredTotalStars,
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
            goalScore={shiftProfile.goalScore}
            expertScore={shiftProfile.expertScore}
            isCustomSession={Boolean(customSession)}
            customReturnLabel={customReturnLabel}
            nextLevelInfo={nextLevelInfo}
            onNextShift={() => {
              if (!nextLvl) return;
              setCurrentLevel(nextLvl);
              startNewShift(nextLvl, null, selectedDifficulty, {
                showEntryIntro: true,
                withTransition: true,
                transitionLabel: `Opening Shift ${nextLvl.levelNumber}...`,
              });
            }}
            onOpenMap={() =>
              navigateWithTransition('SERVICE_MAP', { label: 'Opening Service Map...' })
            }
            onReplay={() =>
              startNewShift(currentLevel, customSession, selectedDifficulty, {
                showEntryIntro: false,
                withTransition: false,
              })
            }
            onOpenSecondary={() =>
              navigateWithTransition('STUDY_HUB', {
                studyTab: customSession ? customReturnTab : 'ALMANAC',
                label: customSession
                  ? `Opening ${customReturnLabel}...`
                  : 'Opening Almanac...',
              })
            }
            onMainMenu={() =>
              navigateWithTransition('MAIN_MENU', { label: 'Returning to Main Menu...' })
            }
          />
        );
      })()}

      {/* GAME OVER OVERLAY (Zero-scroll compact on mobile; Desktop unchanged) */}
      {shiftStatus === 'GAME_OVER' && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 desktop:p-4 z-40">
          <div className="max-w-[320px] mobile-landscape:max-w-[500px] desktop:max-w-md w-full cozy-slab-plum rounded-[20px] desktop:rounded-[32px] p-1.5 desktop:p-3 animate-customer-pop">
            <div className="cozy-slab-cream rounded-[15px] desktop:rounded-[24px] p-3 desktop:p-7 text-center space-y-2.5 mobile-landscape:space-y-0 mobile-landscape:grid mobile-landscape:grid-cols-12 mobile-landscape:gap-3 mobile-landscape:items-center desktop:block desktop:space-y-5 overflow-hidden desktop:overflow-y-auto">
              <div className="mobile-landscape:col-span-6 desktop:contents space-y-2 desktop:space-y-4">
                <div className="w-10 h-10 desktop:w-16 desktop:h-16 rounded-xl desktop:rounded-3xl bg-gradient-to-b from-[#FCE8EC] to-[#F7CCD5] text-rose-700 shadow-[0_3px_0_#CF8A97] desktop:shadow-[0_4px_0_#CF8A97,inset_0_2px_0_rgba(255,255,255,0.8)] flex items-center justify-center mx-auto">
                  <XCircle className="w-6 h-6 desktop:w-9 desktop:h-9" />
                </div>
                <div>
                  <span className="text-[10px] desktop:text-xs font-display font-bold uppercase tracking-wider text-rose-700">
                    3 Angry Departures
                  </span>
                  <h3 className="text-lg desktop:text-3xl font-display font-bold text-[#2A1824] mt-0.5 desktop:mt-1 leading-tight">
                    3 Customer Sets Left!
                  </h3>
                  <p className="text-[11px] desktop:text-sm font-semibold text-[#5E3E4D] mt-0.5 desktop:mt-1 leading-snug">
                    Seat waiting groups at color-matched tables, or upgrade your bistro with earned Tips!
                  </p>
                </div>
              </div>

              <div className="mobile-landscape:col-span-6 desktop:contents flex flex-col gap-2 desktop:gap-3">
                <button
                  onClick={() =>
                    startNewShift(currentLevel, customSession, selectedDifficulty, {
                      showEntryIntro: false,
                      withTransition: false,
                    })
                  }
                  className="w-full py-2.5 desktop:py-4 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-rose-500 to-rose-700 hover:brightness-105 text-white font-display font-bold text-sm desktop:text-lg shadow-[0_4px_0_#881337] desktop:shadow-[0_6px_0_#881337,inset_0_2px_0_rgba(255,255,255,0.3)] active:shadow-[0_2px_0_#881337] active:translate-y-[3px] desktop:active:translate-y-[4px] transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 desktop:w-5 desktop:h-5" />
                  <span>Try Shift Again</span>
                </button>
                {customSession && (
                  <button
                    onClick={() =>
                      navigateWithTransition('STUDY_HUB', {
                        studyTab: customReturnTab,
                        label: `Opening ${customReturnLabel}...`,
                      })
                    }
                    className="w-full py-2 desktop:py-3 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] hover:brightness-105 text-[#143D33] font-display font-bold text-xs desktop:text-base shadow-[0_2px_0_#469A90] desktop:shadow-[0_4px_0_#469A90,inset_0_1.5px_0_rgba(255,255,255,0.8)] active:shadow-[0_1px_0_#469A90] active:translate-y-[2px] desktop:active:translate-y-[3px] transition-all cursor-pointer"
                  >
                    {customReturnLabel}
                  </button>
                )}
                <button
                  onClick={() =>
                    navigateWithTransition('MAIN_MENU', { label: 'Returning to Main Menu...' })
                  }
                  className="w-full py-2 desktop:py-3 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] hover:brightness-105 text-[#3D2432] font-display font-bold text-xs desktop:text-base shadow-[0_2px_0_#BEA986] desktop:shadow-[0_4px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.8)] active:shadow-[0_1px_0_#BEA986] active:translate-y-[2px] desktop:active:translate-y-[3px] transition-all cursor-pointer"
                >
                  Back to Main Menu
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
    );
  }

  return (
    <>
      {activeScreenView}
      <ScreenTransitionOverlay phase={transitionPhase} label={transitionLabel} />
    </>
  );
}
