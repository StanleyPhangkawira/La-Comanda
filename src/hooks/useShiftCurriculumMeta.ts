import { useMemo } from 'react';
import { getActiveCourseId, useActiveCourse } from '../courses/activeCourse';
import {
  extractCourseVocabItemsFromText,
  getCourseCurriculumSteps,
  getCourseVocabById,
  getCourseVocabItemsForShift,
  useCourseBundleVersion,
} from '../courses/courseRegistry';
import { getDifficultyProfile } from '../data/curriculum';
import { CURRICULUM_TOPICS } from '../data/topics';
import { expandSuppressedVocabIds } from '../data/vocabCatalog';
import { computeLevelFloorDiff } from '../engine/tableProgression';
import { getStationUnlocksForLevel } from '../engine/worldMechanics';
import { PODIUM_RECHARGE_SEC } from '../engine/floorSimHelpers';
import { buildEffectiveLevelConfig } from '../engine/shiftTicketHelpers';
import { getGrammarShiftFeaturedVerbs } from '../engine/verbShiftCards';
import { buildLevelIntroBrief } from '../engine/levelIntroBriefs';
import {
  computeShiftHasNewMaterial,
  shouldShowShiftGuideNewBadge,
} from '../engine/shiftGuideHelpers';
import { getUpgradeEffects } from '../utils/progressStorage';
import {
  CustomPracticeSession,
  LevelConfig,
  PlayerProgressState,
  StarDifficulty,
  StepDefinition,
  StudyHubTab,
  TicketQuestion,
  TopicDefinition,
  VocabItem,
} from '../types/game';

export interface UseShiftCurriculumMetaParams {
  progress: PlayerProgressState;
  currentLevel: LevelConfig;
  customSession: CustomPracticeSession | null;
  selectedDifficulty: StarDifficulty;
  hasViewedShiftGuide: boolean;
  score: number;
}

/**
 * Derives shift-level curriculum, unlock flags, tutorial guide metadata, and expert progress.
 */
export function useShiftCurriculumMeta({
  progress,
  currentLevel,
  customSession,
  selectedDifficulty,
  hasViewedShiftGuide,
  score,
}: UseShiftCurriculumMetaParams) {
  const [activeCourse] = useActiveCourse();
  const bundleVersion = useCourseBundleVersion();
  const courseSteps = useMemo(
    () => getCourseCurriculumSteps(activeCourse),
    [activeCourse, bundleVersion]
  );
  const courseVocabById = useMemo(
    () => getCourseVocabById(activeCourse),
    [activeCourse, bundleVersion]
  );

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
      expertScore: Math.floor(Math.round(customOrders * 260) / 6) * 3,
    };
  }, [effectiveLevelConfig, selectedDifficulty, customSession]);

  const currentFloorDiff = useMemo(
    () => (customSession ? null : computeLevelFloorDiff(currentLevel.levelNumber)),
    [customSession, currentLevel.levelNumber]
  );

  const {
    hasDrinkCooler,
    hasElectricityPanel,
    hasPhoneOrders,
    hasPodium,
    hasVinylPlayer,
    hasDessertStand,
    hasTapasStand,
  } = useMemo(
    () =>
      getStationUnlocksForLevel(
        currentLevel.levelNumber,
        Boolean(customSession),
        upgradeEffects.coolerUnlockedFromStart
      ),
    [currentLevel.levelNumber, customSession, upgradeEffects.coolerUnlockedFromStart]
  );

  const tutorialStep: StepDefinition | null = useMemo(
    () =>
      customSession
        ? customSession.kind === 'RECIPE'
          ? customSession.step
          : null
        : currentLevel.primaryStep
        ? courseSteps.find((s) => s.stepNumber === currentLevel.primaryStep) || null
        : null,
    [customSession, currentLevel.primaryStep, courseSteps]
  );

  const tutorialTopic: TopicDefinition | null =
    customSession?.kind === 'TOPIC' ? customSession.topic : null;

  const tutorialVocabItems: VocabItem[] = useMemo(() => {
    if (customSession?.kind === 'TOPIC') {
      return customSession.topic.vocabIds
        .map((id) => courseVocabById[id])
        .filter((v): v is VocabItem => Boolean(v));
    }
    if (customSession?.kind === 'ALMANAC') {
      return customSession.wordIds
        .slice(0, 24)
        .map((id) => courseVocabById[id])
        .filter((v): v is VocabItem => Boolean(v));
    }
    const baseItems =
      !customSession && currentLevel.vocabFocusShift
        ? getCourseVocabItemsForShift(currentLevel.vocabFocusShift)
        : [];
    const featuredVerbs = tutorialStep ? getGrammarShiftFeaturedVerbs(tutorialStep) : [];
    if (featuredVerbs.length === 0) return baseItems;
    const seen = new Set(baseItems.map((item) => item.id));
    return [...baseItems, ...featuredVerbs.filter((v) => !seen.has(v.id))];
  }, [customSession, currentLevel.vocabFocusShift, tutorialStep, activeCourse, courseVocabById, bundleVersion]);

  const currentShiftNewWordIds: string[] = useMemo(() => {
    if (customSession?.kind === 'ALMANAC') return [];
    const ids = new Set<string>();
    if (!customSession) {
      const shiftNum = effectiveLevelConfig.vocabFocusShift ?? effectiveLevelConfig.levelNumber;
      for (const item of getCourseVocabItemsForShift(shiftNum)) ids.add(item.id);
      if (effectiveLevelConfig.levelNumber !== shiftNum) {
        for (const item of getCourseVocabItemsForShift(effectiveLevelConfig.levelNumber)) {
          ids.add(item.id);
        }
      }
    }
    for (const item of tutorialVocabItems) ids.add(item.id);
    return Array.from(ids);
  }, [customSession, effectiveLevelConfig, tutorialVocabItems, activeCourse, bundleVersion]);

  const shiftHasNewMaterial = useMemo(
    () =>
      computeShiftHasNewMaterial({
        customSession,
        tutorialStep,
        tutorialTopic,
        tutorialVocabItems,
      }),
    [customSession, tutorialStep, tutorialTopic, tutorialVocabItems]
  );
  const showShiftGuideNewBadge = shouldShowShiftGuideNewBadge({
    shiftHasNewMaterial,
    hasViewedShiftGuide,
  });

  const levelIntroBrief = useMemo(
    () =>
      buildLevelIntroBrief({
        level: effectiveLevelConfig,
        customSession,
        shiftVocabItems: tutorialVocabItems,
        hasTutorialGuide: shiftHasNewMaterial,
      }),
    [effectiveLevelConfig, customSession, tutorialVocabItems, shiftHasNewMaterial, activeCourse, bundleVersion]
  );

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

  return {
    upgradeEffects,
    effectiveLevelConfig,
    shiftProfile,
    currentFloorDiff,
    hasDrinkCooler,
    hasElectricityPanel,
    hasPhoneOrders,
    hasPodium,
    hasVinylPlayer,
    hasDessertStand,
    hasTapasStand,
    tutorialStep,
    tutorialTopic,
    tutorialVocabItems,
    currentShiftNewWordIds,
    shiftHasNewMaterial,
    showShiftGuideNewBadge,
    levelIntroBrief,
    isExpertAchieved,
    expertProgressPct,
    customReturnTab,
    customReturnLabel,
  };
}

/**
 * Derives live station cooldown percentages and active-ticket inline vocabulary hint suppression.
 */
export function useShiftLiveMeta(params: {
  customSession: CustomPracticeSession | null;
  hasDrinkCooler: boolean;
  drinkCooldownSec: number;
  coolerReady: boolean;
  coolerCooldownSec: number;
  hasPodium: boolean;
  podiumReady: boolean;
  podiumCooldownSec: number;
  activeTicketQuestion: TicketQuestion | null;
}) {
  const {
    customSession,
    hasDrinkCooler,
    drinkCooldownSec,
    coolerReady,
    coolerCooldownSec,
    hasPodium,
    podiumReady,
    podiumCooldownSec,
    activeTicketQuestion,
  } = params;

  const coolerCooldownProgress = hasDrinkCooler
    ? coolerReady
      ? 100
      : Math.max(0, Math.min(100, ((drinkCooldownSec - coolerCooldownSec) / drinkCooldownSec) * 100))
    : 0;

  const podiumCooldownProgress = hasPodium
    ? podiumReady
      ? 100
      : Math.max(0, Math.min(100, ((PODIUM_RECHARGE_SEC - podiumCooldownSec) / PODIUM_RECHARGE_SEC) * 100))
    : 0;

  const isAlmanacDrill = customSession?.kind === 'ALMANAC';
  const disableInlineHints = isAlmanacDrill;
  const isMetaEnglishPrompt = Boolean(
    activeTicketQuestion &&
      /^(?:Build |Choose |What does this |Type the English|Type the (?:Spanish|German|Japanese) article|About\s+")/i.test(
        activeTicketQuestion.englishPrompt.trim()
      )
  );
  const disableEnglishPromptHints = disableInlineHints || isMetaEnglishPrompt;
  const hideNounGenderHints = Boolean(
    activeTicketQuestion && [1, 2, 17, 33].includes(activeTicketQuestion.stepId)
  );

  const [liveActiveCourse] = useActiveCourse();
  const liveBundleVersion = useCourseBundleVersion();

  const suppressedHintWordIds: string[] = useMemo(() => {
    const q = activeTicketQuestion;
    if (!q) return [];
    const activeCourse = liveActiveCourse || getActiveCourseId();
    const ids = new Set<string>();
    for (const item of extractCourseVocabItemsFromText(q.correctAnswer, activeCourse)) ids.add(item.id);
    if (q.messageBlanks) {
      for (const blank of q.messageBlanks) {
        for (const item of extractCourseVocabItemsFromText(blank.correctAnswer, activeCourse)) ids.add(item.id);
      }
    }
    if (q.hideHintsOnChoices && q.choices) {
      for (const choice of q.choices) {
        for (const item of extractCourseVocabItemsFromText(choice, activeCourse)) ids.add(item.id);
      }
    }
    return activeCourse === 'es' ? expandSuppressedVocabIds(ids) : Array.from(ids);
  }, [activeTicketQuestion, liveActiveCourse, liveBundleVersion]);

  return {
    coolerCooldownProgress,
    podiumCooldownProgress,
    isAlmanacDrill,
    disableInlineHints,
    disableEnglishPromptHints,
    hideNounGenderHints,
    suppressedHintWordIds,
  };
}
