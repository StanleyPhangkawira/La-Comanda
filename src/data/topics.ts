import { TopicDefinition } from '../types/game';
import { TOPICS_01_TO_14 } from './topics/topics01To14';
import { TOPICS_15_TO_28 } from './topics/topics15To28';
import { TOPICS_29_TO_42 } from './topics/topics29To42';
import { TOPICS_43_TO_55 } from './topics/topics43To55';
import { TOPICS_56_TO_70_B2 } from './topics/topics56To70B2';

export const CURRICULUM_TOPICS: TopicDefinition[] = [
  ...TOPICS_01_TO_14,
  ...TOPICS_15_TO_28,
  ...TOPICS_29_TO_42,
  ...TOPICS_43_TO_55,
  ...TOPICS_56_TO_70_B2,
];
