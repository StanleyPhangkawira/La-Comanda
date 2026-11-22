import {
  CAMPAIGN_LEVELS,
  getDifficultyProfile,
} from '../data/curriculum';
import { getVocabItemsForShift } from '../data/vocabCatalog';
import {
  generateAlmanacTranslationQuestion,
  generateQuestionForLevel,
  generateQuestionForStep,
  generateQuestionForTopic,
} from './questionGenerator';
import {
  ShiftSessionTracker,
  TableGenerationContext,
  buildPracticeWeightDeck,
  buildShiftWeightDeck,
  createShiftSessionTracker,
} from './shiftSession';
import { pickStepForTicket } from './shiftTicketHelpers';
import {
  FloorSimState,
  PendingPartySpec,
  STARTING_PERIOD_SECONDS,
  VINYL_MAX_USES_PER_SHIFT,
  createInitialChef,
  createInitialPassSlots,
  createInitialServer,
} from './floorSimHelpers';
import { REGULAR_STYLE_INDICES } from '../components/characters/characterPalettes';
import {
  CUSTOMER_NAMES,
  buildDailyPartySizeQueue,
  buildInitialTableSlots,
  createSeededRng,
  getBalancedPartyIntervalMs,
  getTableLayoutForCustomSession,
  getTableLayoutForLevel,
  pickArchetypeForParty,
  pickPartyCustomerColors,
} from './tableProgression';
import { estimateShiftDurationSec } from './spawnPacing';
import {
  getCampaignRoomSizeForLevel,
  hasIndoorPatioForLevel,
} from './worldMechanics';
import {
  ActivePhoneCall,
  BistroColor,
  CustomPracticeSession,
  CustomerParty,
  CustomerWeightTier,
  LevelConfig,
  PracticeFilterMode,
  SeatedCustomer,
  StarDifficulty,
  TicketQuestion,
} from '../types/game';
import { ResolvedUpgradeEffects } from '../utils/progressStorage';

export interface PartyFactoryContext {
  nextPartyNumber: () => number;
  practiceFilter: PracticeFilterMode;
  getDiscoveredWordIds: () => string[];
  getWrongQuestions: () => TicketQuestion[];
  getInspectorPriorityWrongIds?: () => string[];
  onConsumeInspectorPriorityWrongId?: (questionId: string) => void;
  getShiftTracker: () => ShiftSessionTracker | null;
}

function ensureTypedClozeQuestion(question: TicketQuestion): TicketQuestion {
  if (question.inputMode === 'CLOZE') return question;
  const updatedPrompt = question.englishPrompt
    .replace(/^Build the Spanish sentence:/i, 'Type the Spanish sentence:')
    .replace(/^Choose /i, 'Type ');
  return {
    ...question,
    englishPrompt: updatedPrompt,
    inputMode: 'CLOZE',
    choices: undefined,
  };
}

export function buildWaitingPartyEntity(
  ctx: PartyFactoryContext,
  spec: PendingPartySpec,
  levelToUse: LevelConfig,
  sessionToUse: CustomPracticeSession | null,
  heartIntervalSec: number,
  rng: () => number
): CustomerParty {
  const partyNum = ctx.nextPartyNumber();
  const isCritic = !sessionToUse && Boolean(spec.isCritic);
  const archetype = sessionToUse
    ? 'REGULAR'
    : isCritic
    ? 'CRITIC'
    : pickArchetypeForParty(levelToUse.levelNumber, rng, spec.size);

  const regularPoolStart = Math.floor(rng() * REGULAR_STYLE_INDICES.length);
  const regularBaseVariant = REGULAR_STYLE_INDICES[regularPoolStart] ?? 0;

  const colorPoolLevel = sessionToUse
    ? sessionToUse.difficulty === 3
      ? 25
      : 1
    : levelToUse.levelNumber;
  const customerColors = pickPartyCustomerColors(spec.size, colorPoolLevel, rng);
  const colorId = customerColors[0] ?? 'CORAL';

  const forceTypedWriter = archetype === 'WRITER' && !sessionToUse;
  const effectiveWeightTier: CustomerWeightTier =
    forceTypedWriter && spec.weightTier === 5 ? 3 : spec.weightTier;
  const ticketFilter: PracticeFilterMode = forceTypedWriter
    ? 'FILL_BLANKS'
    : ctx.practiceFilter;

  const tableCtx: TableGenerationContext = {
    seatIndex: 0,
    partySize: spec.size,
    tableModesSoFar: [],
    tableHasMessageNote: effectiveWeightTier === 5,
  };

  const discoveredIds = ctx.getDiscoveredWordIds();
  const wrongQuestions = ctx.getWrongQuestions();
  const tracker = ctx.getShiftTracker() || undefined;

  let question: TicketQuestion;
  let criticSourceWrongId: string | undefined;

  if (sessionToUse) {
    if (sessionToUse.kind === 'TOPIC') {
      question = generateQuestionForTopic(
        sessionToUse.topic,
        sessionToUse.inputMode,
        discoveredIds,
        tracker,
        tableCtx,
        wrongQuestions
      );
    } else if (sessionToUse.kind === 'RECIPE') {
      question = generateQuestionForStep(
        sessionToUse.step.stepNumber,
        sessionToUse.inputMode,
        Math.max(20, sessionToUse.step.stepNumber * 2),
        CAMPAIGN_LEVELS.length,
        tracker,
        tableCtx,
        undefined,
        wrongQuestions,
        discoveredIds
      );
    } else {
      question = generateAlmanacTranslationQuestion(
        sessionToUse.wordIds,
        sessionToUse.inputMode,
        tracker
      );
    }
  } else if (isCritic && wrongQuestions.length > 0) {
    const priorityIds = ctx.getInspectorPriorityWrongIds?.() || [];
    const priorityMatch = priorityIds
      .map((pid) => wrongQuestions.find((q) => q.id === pid))
      .find((q): q is TicketQuestion => Boolean(q));
    const pickedWrong =
      priorityMatch ?? wrongQuestions[Math.floor(rng() * wrongQuestions.length)];
    criticSourceWrongId = pickedWrong.id;
    if (priorityMatch) {
      ctx.onConsumeInspectorPriorityWrongId?.(pickedWrong.id);
    }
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
      ticketFilter,
      discoveredIds,
      undefined,
      tableCtx,
      3,
      wrongQuestions
    );
  } else {
    const stepId = pickStepForTicket(levelToUse, rng);
    question = generateQuestionForLevel(
      levelToUse,
      stepId,
      ticketFilter,
      discoveredIds,
      tracker,
      tableCtx,
      effectiveWeightTier,
      wrongQuestions
    );
  }

  if (forceTypedWriter) {
    question = ensureTypedClozeQuestion(question);
  }

  const wantsDessert = !sessionToUse && levelToUse.levelNumber >= 41 && rng() < 0.22;
  const wantsTapas = !sessionToUse && levelToUse.levelNumber >= 55 && rng() < 0.24;
  const coupleFlipped = rng() < 0.5;

  const customers: SeatedCustomer[] = Array.from({ length: spec.size }, (_, cIdx) => ({
    id: `cust_${partyNum}_${cIdx}_${Math.random().toString(36).slice(2, 6)}`,
    name: CUSTOMER_NAMES[(partyNum + cIdx * 3) % CUSTOMER_NAMES.length],
    avatarVariant:
      archetype === 'REGULAR'
        ? REGULAR_STYLE_INDICES[(regularPoolStart + cIdx) % REGULAR_STYLE_INDICES.length]
        : (regularBaseVariant + cIdx * 2) % 8,
    archetype,
    colorId: customerColors[cIdx] ?? colorId,
    genderHint:
      archetype === 'COUPLE'
        ? (coupleFlipped ? cIdx % 2 === 1 : cIdx % 2 === 0)
          ? 'man'
          : 'woman'
        : undefined,
  }));

  return {
    id: `party_${partyNum}_${Math.random().toString(36).slice(2, 6)}`,
    partyNumber: partyNum,
    size: spec.size,
    archetype,
    colorId,
    weightTier: effectiveWeightTier,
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
    wantsTapas,
    tapasServed: false,
    calmFreezeSec: 0,
    phase: 'WAITING_IN_LINE',
    phaseTimerSec: 0,
    hearts: 5,
    maxHearts: 5,
    secondsUntilHeartLoss: heartIntervalSec,
    customers,
  };
}

export function buildIncomingPhoneCallEntity(
  ctx: PartyFactoryContext,
  levelToUse: LevelConfig,
  heartIntervalSec: number,
  rng: () => number
): ActivePhoneCall {
  const stepId = pickStepForTicket(levelToUse, rng);
  const weightTier: CustomerWeightTier = rng() < 0.35 ? 5 : 3;
  const question = generateQuestionForLevel(
    levelToUse,
    stepId,
    ctx.practiceFilter,
    ctx.getDiscoveredWordIds(),
    ctx.getShiftTracker() || undefined,
    {
      seatIndex: 0,
      partySize: 1,
      tableModesSoFar: [],
      tableHasMessageNote: weightTier === 5,
    },
    weightTier,
    ctx.getWrongQuestions()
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
}

export function computeShiftSeed(
  levelToRun: LevelConfig,
  sessionToRun: CustomPracticeSession | null,
  difficulty: StarDifficulty
): number {
  const base = sessionToRun
    ? sessionToRun.kind === 'TOPIC'
      ? sessionToRun.topic.topicNumber * 1009 + difficulty * 31
      : sessionToRun.kind === 'RECIPE'
      ? sessionToRun.step.stepNumber * 997 + difficulty * 31
      : sessionToRun.wordIds.length * 433 + difficulty * 31
    : levelToRun.levelNumber * 1337 + difficulty * 31;
  const dynamicEntropy =
    ((Date.now() & 0x7fffffff) ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
  return ((base ^ dynamicEntropy) >>> 0) || 1;
}

export interface ShiftSetupResult {
  rng: () => number;
  heartInterval: number;
  shiftTracker: ShiftSessionTracker;
  initialFloorState: FloorSimState;
  totalDailyParties: number;
  hasNewConcept: boolean;
}

export function buildShiftSetup(params: {
  levelToRun: LevelConfig;
  effConfig: LevelConfig;
  sessionToRun: CustomPracticeSession | null;
  difficulty: StarDifficulty;
  effects: ResolvedUpgradeEffects;
  partyFactoryCtx: PartyFactoryContext;
  onAssignTracker: (tracker: ShiftSessionTracker) => void;
}): ShiftSetupResult {
  const {
    levelToRun,
    effConfig,
    sessionToRun,
    difficulty,
    effects,
    partyFactoryCtx,
    onAssignTracker,
  } = params;

  const profile = getDifficultyProfile(effConfig, difficulty);
  const heartInterval = Math.max(5, profile.heartLossSeconds + effects.extraHeartIntervalSec);
  const seed = computeShiftSeed(levelToRun, sessionToRun, difficulty);
  const rng = createSeededRng(seed);

  const campaignRoomSize = getCampaignRoomSizeForLevel(
    effConfig.levelNumber,
    Boolean(sessionToRun)
  );
  const shiftHasIndoorPatio = hasIndoorPatioForLevel(
    effConfig.levelNumber,
    Boolean(sessionToRun)
  );
  const layout = sessionToRun
    ? getTableLayoutForCustomSession(difficulty)
    : getTableLayoutForLevel(levelToRun, null);
  const initialSlots = buildInitialTableSlots(layout, {
    levelNumber: sessionToRun ? 1 : effConfig.levelNumber,
    rng,
    roomSize: campaignRoomSize,
  });
  const weightDeck = sessionToRun
    ? buildPracticeWeightDeck(effConfig.targetOrders)
    : buildShiftWeightDeck(effConfig, profile.targetWeight, rng);

  const shiftTracker = createShiftSessionTracker(
    effConfig,
    weightDeck.length,
    sessionToRun?.kind === 'RECIPE' ? sessionToRun.step : null,
    sessionToRun ? weightDeck.length * 3 : profile.targetWeight,
    sessionToRun
  );
  onAssignTracker(shiftTracker);

  const partySizes = buildDailyPartySizeQueue(weightDeck.length, layout, rng);
  const allPending: PendingPartySpec[] = partySizes.map((size, idx) => ({
    size,
    weightTier: weightDeck[idx] ?? 3,
  }));

  const hasInspectorPriorityWord =
    (partyFactoryCtx.getInspectorPriorityWrongIds?.().length ?? 0) > 0;
  if (
    !sessionToRun &&
    (effConfig.levelNumber >= 16 || hasInspectorPriorityWord) &&
    allPending.length > 0
  ) {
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
    allPending[criticIdx] = { size: 1, weightTier: 3, isCritic: true };
  }

  const isWorldOpener = (effConfig.levelNumber - 1) % 10 === 0;
  const useStartingPeriod = !sessionToRun && !isWorldOpener;
  const firstQueue: CustomerParty[] = [];
  let remaining = allPending;
  if (!useStartingPeriod && allPending.length > 0) {
    firstQueue.push(
      buildWaitingPartyEntity(
        partyFactoryCtx,
        allPending[0],
        effConfig,
        sessionToRun,
        heartInterval,
        rng
      )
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
          hasTapasStand: !sessionToRun && effConfig.levelNumber >= 55,
        }) / 1000
      : 0;

  const totalTableParties = Math.max(1, allPending.length);
  const avgIntervalSec = profile.spawnIntervalMs / 1000;
  const elecParty = Math.floor(Math.random() * totalTableParties) + 1;
  const elecDelaySec =
    (elecParty === 1 ? 0.9 : 0.15) + Math.random() * Math.max(2.5, avgIntervalSec * 0.9);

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
      (afterParty === 1 ? 0.9 : 0.15) + Math.random() * Math.max(2.0, avgIntervalSec * 0.85),
  }));

  const shiftVocabPack =
    !sessionToRun && levelToRun.vocabFocusShift
      ? getVocabItemsForShift(levelToRun.vocabFocusShift)
      : [];
  const hasNewConcept = sessionToRun
    ? sessionToRun.kind !== 'ALMANAC'
    : Boolean(levelToRun.primaryStep !== null || shiftVocabPack.length > 0);

  const estimatedShiftSec = estimateShiftDurationSec(
    effConfig,
    difficulty,
    layout,
    weightDeck.length,
    weightDeck
  );
  const stylistTargetFinishSec = Math.max(45, estimatedShiftSec - 30);

  return {
    rng,
    heartInterval,
    shiftTracker,
    totalDailyParties: weightDeck.length + phoneCallCount,
    hasNewConcept,
    initialFloorState: {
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
      smokePuffs: [],
      floorTapRing: null,
      passSlots: createInitialPassSlots(),
      server: createInitialServer(campaignRoomSize),
      chef: createInitialChef(campaignRoomSize),
      actionChain: { type: null, count: 0, visibleSec: 0 },
      lastSeatColor: null,
      colorChainCount: 0,
      hasIndoorPatio: shiftHasIndoorPatio,
      patioWeather: 'CLEAR',
      patioWeatherTimerSec: shiftHasIndoorPatio ? 10.5 : 0,
      awningExtendedSec: 0,
      awningCooldownSec: 0,
      vinylUsesRemaining: VINYL_MAX_USES_PER_SHIFT,
      vinylActiveSec: 0,
      vinylCooldownSec: 0,
      stylistAvailable: !sessionToRun && effConfig.levelNumber >= 47,
      stylistUsedCount: 0,
      stylistMaxPerShift: !sessionToRun && effConfig.levelNumber >= 47 ? layout.length : 0,
      stylistRespawnSec: 0,
      stylistTargetFinishSec,
      elapsedShiftSec: 0,
    },
  };
}
