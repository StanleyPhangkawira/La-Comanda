import { useMemo } from 'react';
import { useActiveCourse } from '../../courses/activeCourse';
import { useCourseBundleVersion } from '../../courses/courseBundles';
import { getVisualGuideForShift, ShiftVisualGuide } from '../../data/shiftGuides';
import { buildSituationalVerbCard, SituationalVerbCardData } from '../../engine/verbShiftCards';
import { LevelConfig, StepDefinition, TopicDefinition, VocabItem } from '../../types/game';

export interface TutorialRecipeDataResult {
  visualGuide: ShiftVisualGuide;
  verbCards: SituationalVerbCardData[];
  nonVerbItems: VocabItem[];
}

/**
 * Derives course-aware Shift Briefing visual guide and categorized vocab/verb cards.
 * Subscribes to activeCourse + courseBundleVersion so switching languages immediately
 * refreshes the recipe book without requiring an app restart.
 */
export function useTutorialRecipeData(params: {
  step: StepDefinition | null;
  topic: TopicDefinition | null;
  level: LevelConfig | null;
  vocabItems: VocabItem[];
  almanacTitle: string | null;
}): TutorialRecipeDataResult {
  const { step, topic, level, vocabItems, almanacTitle } = params;
  const [activeCourse] = useActiveCourse();
  const bundleVersion = useCourseBundleVersion();

  const visualGuide = useMemo(
    () =>
      getVisualGuideForShift({
        step,
        topic,
        level,
        vocabItems,
        almanacTitle,
      }),
    [step, topic, level, vocabItems, almanacTitle, activeCourse, bundleVersion]
  );

  const { verbCards, nonVerbItems } = useMemo(() => {
    const verbs = vocabItems.filter((item) => item.wordType === 'verb');
    const others = vocabItems.filter((item) => item.wordType !== 'verb');
    return {
      verbCards: verbs.map((item) => buildSituationalVerbCard(item, step)),
      nonVerbItems: others,
    };
  }, [vocabItems, step, activeCourse, bundleVersion]);

  return { visualGuide, verbCards, nonVerbItems };
}
