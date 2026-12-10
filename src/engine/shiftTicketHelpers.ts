import { getActiveCourseMeta } from '../courses/activeCourse';
import {
  extractCourseVocabItemsFromText,
  getCourseCampaignLevels,
} from '../courses/courseRegistry';
import {
  buildInitialTableSlots,
  getTableLayoutForLevel,
} from './tableProgression';
import {
  FloorSimState,
  createInitialChef,
  createInitialInLevelUpgrades,
  createInitialPassSlots,
  createInitialServer,
} from './floorSimHelpers';
import {
  CustomPracticeSession,
  LevelConfig,
  TableSlot,
  TicketQuestion,
} from '../types/game';
import { getTableVisualDims } from './worldMechanics';
import { getBarGroupCenterX } from './counterBarLogic';

export const ACCENT_CHARS = ['á', 'é', 'í', 'ó', 'ú', 'ñ', '¿', '¡'];

export function getSpecialCharsForActiveCourse(): readonly string[] {
  return getActiveCourseMeta().specialChars;
}

export const PASTEL_BUTTON_STYLES = [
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

export const REVEAL_ANSWER_COST = Math.floor(1000 / 6);

export function checkQuestionHasUncollectedWord(
  question: TicketQuestion,
  discoveredWordIds: string[]
): boolean {
  const discoveredSet = new Set(discoveredWordIds);
  const candidateIds = new Set<string>(question.featuredWordIds || []);
  for (const item of extractCourseVocabItemsFromText(question.spanishPrompt)) {
    candidateIds.add(item.id);
  }
  for (const item of extractCourseVocabItemsFromText(question.correctAnswer)) {
    candidateIds.add(item.id);
  }
  if (question.messageBlanks) {
    for (const blank of question.messageBlanks) {
      for (const item of extractCourseVocabItemsFromText(blank.correctAnswer)) {
        candidateIds.add(item.id);
      }
    }
  }
  if (question.messageSegments) {
    for (const seg of question.messageSegments) {
      for (const item of extractCourseVocabItemsFromText(seg)) {
        candidateIds.add(item.id);
      }
    }
  }
  return Array.from(candidateIds).some((id) => !discoveredSet.has(id));
}

export function getTableBadgeCoords(slot: TableSlot): { x: number; y: number } {
  const { th } = getTableVisualDims(slot);
  return { x: getBarGroupCenterX(slot), y: slot.y - th / 2 - 38 };
}

export function buildEffectiveLevelConfig(
  levelToUse: LevelConfig,
  sessionToUse: CustomPracticeSession | null
): LevelConfig {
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
}

export function pickStepForTicket(levelToUse: LevelConfig, rng: () => number): number {
  const { primaryStep, legacySteps } = levelToUse;
  if (primaryStep && legacySteps.length === 0) return primaryStep;
  if (!primaryStep && legacySteps.length > 0) {
    return legacySteps[Math.floor(rng() * legacySteps.length)];
  }
  if (primaryStep && legacySteps.length > 0) {
    return rng() < 0.7 ? primaryStep : legacySteps[Math.floor(rng() * legacySteps.length)];
  }
  return 1;
}

export function createInitialEmptyFloorState(): FloorSimState {
  return {
    slots: buildInitialTableSlots(getTableLayoutForLevel(getCourseCampaignLevels()[0], null)),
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
    vinylUsesRemaining: 2,
    vinylActiveSec: 0,
    vinylCooldownSec: 0,
    stylistAvailable: false,
    stylistUsedCount: 0,
    stylistMaxPerShift: 0,
    stylistRespawnSec: 0,
    stylistTargetFinishSec: 0,
    elapsedShiftSec: 0,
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
    smokePuffs: [],
    floorTapRing: null,
    passSlots: createInitialPassSlots(),
    server: createInitialServer(),
    chef: createInitialChef(),
    actionChain: { type: null, count: 0, visibleSec: 0 },
    lastSeatColor: null,
    colorChainCount: 0,
    hasIndoorPatio: false,
    patioWeather: 'CLEAR',
    patioWeatherTimerSec: 0,
    awningExtendedSec: 0,
    awningCooldownSec: 0,
    inLevelUpgrades: createInitialInLevelUpgrades(1, false),
    shiftCash: 0,
  };
}
