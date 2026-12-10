export type Gender = 'm' | 'f';
export type GrammaticalNumber = 'sg' | 'pl';

export type VocabDomain =
  | 'greetings'
  | 'food_drink'
  | 'numbers_time'
  | 'family'
  | 'home'
  | 'shopping'
  | 'travel'
  | 'weather'
  | 'health'
  | 'work_school'
  | 'hobbies'
  | 'connectors'
  | 'grammar_words';

export type VocabWordType = 'noun' | 'verb' | 'adjective' | 'phrase';

export type NounSemanticTag =
  | 'physical'
  | 'edible'
  | 'drinkable'
  | 'time_unit'
  | 'calendar'
  | 'currency'
  | 'weather'
  | 'body_part'
  | 'clothing'
  | 'transport'
  | 'abstract'
  | 'place'
  | 'material'
  | 'furniture'
  | 'tech'
  | 'nature'
  | 'study_work';

export interface VocabItem {
  id: string;
  headword: string;
  english: string;
  wordType: VocabWordType;
  domain: VocabDomain;
  world: number;
  unlockShift: number;
  gender?: Gender;
  partOfSpeechLabel: string;
  exampleEs: string;
  exampleEn: string;
  /** Lowercase accent-preserved surface forms (plural, feminine, conjugations) that map to this item */
  forms: string[];
}

export interface NounEntry {
  id: string;
  singular: string;
  plural: string;
  gender: Gender;
  englishSg: string;
  englishPl: string;
  category: 'food' | 'drink' | 'kitchen' | 'person' | 'place' | 'object';
  singularArticle?: 'el' | 'la';
  invariablePlural?: boolean;
  semanticTags?: NounSemanticTag[];
  domain?: VocabDomain;
  world?: number;
  unlockShift?: number;
  exampleEs?: string;
  exampleEn?: string;
}

export interface AdjectiveEntry {
  id: string;
  m_sg: string;
  f_sg: string;
  m_pl: string;
  f_pl: string;
  english: string;
  copula: 'ser' | 'estar' | 'both';
  applicableCategories: Array<NounEntry['category']>;
  invariableGender?: boolean;
  supportsComparative?: boolean;
  domain?: VocabDomain;
  world?: number;
  unlockShift?: number;
  exampleEs?: string;
  exampleEn?: string;
}

export type VerbPerson =
  | 'yo'
  | 'tú'
  | 'él/ella/ud.'
  | 'nosotros'
  | 'vosotros'
  | 'ellos/ellas/uds.';

export interface SubjectPronounSpec {
  key: VerbPerson;
  spanish: string;
  english: string;
  shortLabel: string;
}

export interface VerbEntry {
  id: string;
  infinitive: string;
  englishInf: string;
  englishGerund: string;
  englishPast: string;
  type:
    | 'ar'
    | 'er'
    | 'ir'
    | 'stem_e_ie'
    | 'stem_o_ue'
    | 'stem_e_i'
    | 'stem_u_ue'
    | 'irregular'
    | 'reflexive';
  gerund: string;
  participle: string;
  isIrregularParticiple?: boolean;
  futureStem?: string;
  preteriteRule?: 'car_gar_zar' | 'car' | 'gar' | 'zar' | 'i_to_y' | 'sandal_e_i' | 'sandal_o_u';
  impersonal3sgOnly?: boolean;
  isReflexive?: boolean;
  present: Record<VerbPerson, string>;
  preterite: Record<VerbPerson, string>;
  imperfect: Record<VerbPerson, string>;
  sampleObjects: Array<{ es: string; en: string; dop: 'lo' | 'la' | 'los' | 'las' }>;
  domain?: VocabDomain;
  world?: number;
  unlockShift?: number;
  exampleEs?: string;
  exampleEn?: string;
}

export interface PhraseEntry {
  id: string;
  spanish: string;
  english: string;
  wordType: VocabWordType;
  domain: VocabDomain;
  world: number;
  unlockShift: number;
  partOfSpeechLabel: string;
  exampleEs: string;
  exampleEn: string;
  extraForms?: string[];
}

export type InputMode =
  | 'BINARY_TOGGLE'
  | 'FOUR_CHOICE'
  | 'SCRAMBLE'
  | 'CLOZE'
  | 'MESSAGE_CLOZE';

export type CustomerWeightTier = 1 | 3 | 5;

export type CustomerArchetype =
  | 'REGULAR'
  | 'WRITER'
  | 'NERD'
  | 'OLD_MAN'
  | 'BUSINESS_WOMAN'
  | 'BUSINESSMAN'
  | 'TOURIST'
  | 'ARTIST'
  | 'COUPLE'
  | 'CRITIC';

export type BistroColor = 'CORAL' | 'TEAL' | 'GOLD' | 'PLUM' | 'GREEN';

export type ChainActionType = 'ORDER' | 'SERVE' | 'BUS';

export type BistroUpgradeId =
  | 'espresso_pass'
  | 'velvet_cushions'
  | 'drink_cooler'
  | 'bus_cart'
  | 'tip_jar';

export type PartyOrderStatus =
  | 'IDLE'
  | 'WAITING_ORDER'
  | 'COOKING'
  | 'READY_ON_PASS'
  | 'SERVED';

export interface MessageBlankSpec {
  id: string;
  choices: string[];
  correctAnswer: string;
  acceptedAlternatives?: string[];
  explanation: string;
}

export interface TicketQuestion {
  id: string;
  stepId: number;
  stepTitle: string;
  inputMode: InputMode;
  tableLabel: string;
  dishName: string;
  englishPrompt: string;
  spanishPrompt: string;
  choices?: string[];
  scrambleTokens?: string[];
  /** Used for MESSAGE_CLOZE connected 2-3 sentence notes with sequential blanks [1], [2], [3] */
  messageSegments?: string[]; // length = blanks.length + 1
  messageBlanks?: MessageBlankSpec[];
  correctAnswer: string;
  acceptedAlternatives?: string[];
  strictGrammaticalAccent?: boolean;
  explanation: string;
  /** True when the question itself asks the player to translate/recognize a new word (so don't leak it inside choices!) */
  hideHintsOnChoices?: boolean;
  /** Optional safe auto-hint shown in the Menu Book when a brand-new word anchors the prompt */
  autoHint?: string;
  /** Explicit lexicon item IDs introduced or featured in this ticket */
  featuredWordIds?: string[];
  /** True when this ticket is a fast 1-word translation (Weight 1) */
  isWordTranslation?: boolean;
  /** Optional sequence of independent sub-questions asked one after another (e.g. 1/2, 2/2) */
  sequentialSteps?: TicketQuestion[];
  /** Target language expected in typing mode ('es' default, 'en' for ES->EN Almanac drills) */
  answerLanguage?: 'es' | 'en';
  /** Stable concept key for deduplicating procedural variants in wrongQuestions */
  conceptKey?: string;
}

export * from './floorEntities';

export interface StepDefinition {
  stepNumber: number;
  sector: number;
  sectorName: string;
  title: string;
  shortTag: string;
  summary: string;
  grammarRule: string;
  examples: Array<{ es: string; en: string }>;
}

export type LevelType = 'Vocab' | 'Grammar' | 'Message' | 'Review' | 'Rush' | 'Boss';
export type StarDifficulty = 1 | 2 | 3;

export interface WorldConfig {
  worldNumber: number;
  title: string;
  subtitle: string;
  domainFocus: string;
  requiredTotalStars: number;
  /** Star threshold to unlock Tour 2 (levels 17–32) of this world early or in sequence. */
  requiredTour2Stars?: number;
}

export interface LevelConfig {
  levelNumber: number;
  sector: number;
  type: LevelType;
  title: string;
  subtitle: string;
  primaryStep: number | null;
  legacySteps: number[];
  vocabFocusShift: number | null;
  targetOrders: number;
  baseSpawnIntervalMs: number;
}

export type StudyHubTab = 'SHOP' | 'ALMANAC' | 'STEPS' | 'CODEX';
export type GameScreen =
  | 'MAIN_MENU'
  | 'SERVICE_MAP'
  | 'STUDY_HUB'
  | 'PLAYING'
  | 'PLAYTEST_STUDIO'
  | 'ROOM_LOOK_LAB';
export type PracticeFilterMode =
  | 'MIXED'
  | 'CHOICE_ONLY'
  | 'WRITING_CLOZE'
  | 'WORD_BANK'
  | 'FILL_BLANKS';
export type AlmanacDrillInputMode = PracticeFilterMode;

export interface TopicDefinition {
  topicNumber: number;
  sector: number;
  sectorName: string;
  title: string;
  shortTag: string;
  situation: string;
  domains: VocabDomain[];
  matchSemanticTags?: NounSemanticTag[];
  vocabIds: string[];
  sampleDialogues: Array<{ es: string; en: string }>;
}

export type CustomPracticeSession =
  | {
      kind: 'TOPIC';
      topic: TopicDefinition;
      difficulty: StarDifficulty;
      inputMode: PracticeFilterMode;
    }
  | {
      kind: 'RECIPE';
      step: StepDefinition;
      difficulty: StarDifficulty;
      inputMode: PracticeFilterMode;
    }
  | {
      kind: 'ALMANAC';
      title: string;
      subtitle: string;
      wordIds: string[];
      inputMode: AlmanacDrillInputMode;
      difficulty: StarDifficulty;
    };

export interface WordSrsRecord {
  wordId: string;
  seenCount: number;
  correctStreak: number;
  mistakeCount: number;
  lastSeenShift: number;
  nextDueShift: number;
}

import type {
  BoosterId,
  CosmeticsProgressState,
  DailyStreakState,
  QolUnlockId,
  QuestCategory,
  QuestInstance,
  QuestMetricKind,
  QuestsProgressState,
  ShiftObjectiveDef,
  ShiftObjectiveKind,
  ShiftObjectiveState,
  ShiftQuestEventDelta,
  ShiftVictoryQuestInfo,
  TipJarSkinId,
  WorkerOutfitId,
} from './metaProgression';

export type {
  BoosterId,
  CosmeticsProgressState,
  DailyStreakState,
  QolUnlockId,
  QuestCategory,
  QuestInstance,
  QuestMetricKind,
  QuestsProgressState,
  ShiftObjectiveDef,
  ShiftObjectiveKind,
  ShiftObjectiveState,
  ShiftQuestEventDelta,
  ShiftVictoryQuestInfo,
  TipJarSkinId,
  WorkerOutfitId,
};

export interface PlayerProgressState {
  version: number;
  starsByShift: Record<number, StarDifficulty>;
  discoveredWordIds: string[];
  lastShiftNumber: number;
  preferredDifficulty: StarDifficulty;
  tips: number;
  bestScoresByShift: Record<number, number>;
  expertShifts: number[];
  upgrades: Record<BistroUpgradeId, number>;
  activeUpgrades: Record<BistroUpgradeId, number>;
  wrongQuestions: TicketQuestion[];
  inspectorPriorityWrongIds?: string[];
  wordSrsById?: Record<string, WordSrsRecord>;
  diamonds: number;
  revealTokens: number;
  boosters: Record<BoosterId, number>;
  activeOpeningCapital: boolean;
  qolUnlocks: Record<QolUnlockId, boolean>;
  cosmetics: CosmeticsProgressState;
  quests: QuestsProgressState;
}

export interface ShiftMistakeRecord {
  id: string;
  spanishPrompt: string;
  englishPrompt: string;
  submittedAnswer: string;
  correctAnswer: string;
  explanation: string;
  stepTitle: string;
  wasRevealed?: boolean;
}

export interface QuizComboBurst {
  id: number;
  count: number;
  active: boolean;
}

