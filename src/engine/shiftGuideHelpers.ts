import {
  CustomPracticeSession,
  StepDefinition,
  TopicDefinition,
  VocabItem,
} from '../types/game';

/**
 * Determines whether a shift genuinely introduces NEW learning material
 * (a new primary grammar step, a new topic, or new vocabulary words)
 * rather than purely reviewing legacy steps already covered in earlier shifts.
 */
export function computeShiftHasNewMaterial(params: {
  customSession: CustomPracticeSession | null;
  tutorialStep: StepDefinition | null;
  tutorialTopic: TopicDefinition | null;
  tutorialVocabItems: VocabItem[];
}): boolean {
  const { customSession, tutorialStep, tutorialTopic, tutorialVocabItems } = params;
  if (customSession?.kind === 'ALMANAC') return false;
  return Boolean(tutorialStep || tutorialTopic || tutorialVocabItems.length > 0);
}

/**
 * Determines whether the "NEW" indicator on the Shift Guide button should be shown.
 * Only displays when the shift has genuinely new material AND the player hasn't opened
 * the Shift Guide yet during this shift.
 */
export function shouldShowShiftGuideNewBadge(params: {
  shiftHasNewMaterial: boolean;
  hasViewedShiftGuide: boolean;
}): boolean {
  return params.shiftHasNewMaterial && !params.hasViewedShiftGuide;
}
