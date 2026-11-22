export interface ContextualFrame {
  frameId: string;
  mode: 'CLOZE' | 'FOUR_CHOICE' | 'SCRAMBLE';
  englishPrompt: string;
  spanishPrompt: string;
  correctAnswer: string;
  acceptedAlternatives?: string[];
  choices?: string[];
  scrambleTokens?: string[];
  strictAccent?: boolean;
  explanation: string;
}

import { NOUN_FRAMES_DINING_FOOD } from './frames/nounFramesDiningFood';
import { NOUN_FRAMES_PEOPLE_PLACES } from './frames/nounFramesPeoplePlaces';
import { NOUN_FRAMES_OBJECTS_ABSTRACT } from './frames/nounFramesObjectsAbstract';

export const SPECIAL_NOUN_FRAMES: Record<
  string,
  Array<() => Omit<ContextualFrame, 'mode' | 'choices' | 'scrambleTokens'>>
> = {
  ...NOUN_FRAMES_DINING_FOOD,
  ...NOUN_FRAMES_PEOPLE_PLACES,
  ...NOUN_FRAMES_OBJECTS_ABSTRACT,
};
