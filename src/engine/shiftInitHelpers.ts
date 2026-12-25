import { getCourseCampaignLevels } from '../courses/courseRegistry';
import { getShiftNumber } from '../data/curriculum/worldScale';
import {
  generateAlmanacTranslationQuestion,
  generateQuestionForLevel,
  generateQuestionForStep,
  generateQuestionForTopic,
} from './questionGenerator';
import { ShiftSessionTracker, TableGenerationContext } from './shiftSession';
import { pickStepForTicket } from './shiftTicketHelpers';
import { convertQuestionToTypedBlank } from './practiceModeTransforms';
import { PendingPartySpec } from './floorSimHelpers';
import { REGULAR_STYLE_INDICES } from '../components/characters/characterPalettes';
import {
  CUSTOMER_NAMES,
  pickArchetypeForParty,
  pickPartyCustomerColors,
} from './tableProgression';
import { getStationUnlocksForLevel } from './worldMechanics';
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
  // For single-word translations (including ES -> EN), keep the exact answerLanguage and prompt cleanly
  if (question.isWordTranslation) {
    const isEnglishAnswer = question.answerLanguage === 'en';
    return {
      ...question,
      inputMode: 'CLOZE',
      englishPrompt: isEnglishAnswer
        ? 'Type the English meaning:'
        : question.englishPrompt.replace(/^Choose /i, 'Type '),
      choices: undefined,
    };
  }
  return convertQuestionToTypedBlank(question);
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
      ? getShiftNumber(3, 1)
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
        getCourseCampaignLevels().length,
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
    question = { ...pickedWrong, tableLabel: 'Counter' };
  } else if (isCritic && levelToUse.levelNumber > 1) {
    const earlierIdx = Math.floor(rng() * Math.max(1, levelToUse.levelNumber - 1));
    const reviewLevel = getCourseCampaignLevels()[earlierIdx] ?? levelToUse;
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

  let questionQueue: TicketQuestion[] | undefined;
  let questionStepIndex: number | undefined;
  let questionStepTotal: number | undefined;

  if (question.sequentialSteps && question.sequentialSteps.length > 1) {
    const normalizedSteps = question.sequentialSteps.map((step) => {
      const cleanStep: TicketQuestion = { ...step, sequentialSteps: undefined };
      return forceTypedWriter ? ensureTypedClozeQuestion(cleanStep) : cleanStep;
    });
    question = normalizedSteps[0];
    questionQueue = normalizedSteps.slice(1);
    questionStepIndex = 0;
    questionStepTotal = normalizedSteps.length;
  } else if (forceTypedWriter) {
    question = ensureTypedClozeQuestion(question);
  }

  const stationUnlocks = getStationUnlocksForLevel(
    levelToUse.levelNumber,
    Boolean(sessionToUse)
  );
  const wantsDessert = stationUnlocks.hasDessertStand && rng() < 0.22;
  const wantsTapas = stationUnlocks.hasTapasStand && rng() < 0.24;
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
    questionQueue,
    questionStepIndex,
    questionStepTotal,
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
    question: { ...question, tableLabel: 'Phone To-Go' },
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
