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
  /** Target language expected in typing mode ('es' default, 'en' for ES->EN Almanac drills) */
  answerLanguage?: 'es' | 'en';
  /** Stable concept key for deduplicating procedural variants in wrongQuestions */
  conceptKey?: string;
}

export type TableCapacity = 2 | 4 | 6 | 8;

export type PartyPhase =
  | 'WAITING_IN_LINE'
  | 'READING_MENU'
  | 'READY_TO_ORDER'
  | 'EATING'
  | 'WAITING_DESSERT'
  | 'EATING_DESSERT'
  | 'CELEBRATING_PAYMENT'
  | 'LEAVING_ANGRY';

export type TableState = 'EMPTY' | 'OCCUPIED' | 'DIRTY';

export interface SeatedCustomer {
  id: string;
  name: string;
  avatarVariant: number;
  archetype: CustomerArchetype;
  colorId: BistroColor;
  genderHint?: 'man' | 'woman';
}

export interface SeatMatchPopup {
  amount: number;
  streak: number;
  colorId: BistroColor;
  timerSec: number;
}

export interface CustomerParty {
  id: string;
  partyNumber: number;
  size: number;
  archetype: CustomerArchetype;
  colorId: BistroColor;
  weightTier: CustomerWeightTier;
  question: TicketQuestion;
  orderStatus: PartyOrderStatus;
  photoPending: boolean;
  photoCompleted: boolean;
  photoCooldownSec: number;
  hadWrongAnswer: boolean;
  isCritic?: boolean;
  criticSourceWrongId?: string;
  wantsDessert?: boolean;
  dessertServed?: boolean;
  wantsTapas?: boolean;
  tapasServed?: boolean;
  tapasEatTimerSec?: number;
  tapasEatTotalSec?: number;
  calmFreezeSec?: number;
  phase: PartyPhase;
  phaseTimerSec: number;
  phaseTotalSec?: number;
  happyTimerSec?: number;
  annoyedTimerSec?: number;
  hearts: number;
  maxHearts: number;
  secondsUntilHeartLoss: number;
  customers: SeatedCustomer[];
  /** Sparse chair assignment matching table capacity (length 2, 4, or 6; null = empty chair) */
  seatedSlots?: Array<SeatedCustomer | null>;
  /** Per-seat color-match popup & Happy jump timer when seated on a matching chair */
  seatMatchPopups?: Array<SeatMatchPopup | null>;
  /** Meal bill & tips prepared upon serving, paid & displayed during CELEBRATING_PAYMENT */
  pendingCheckoutScore?: number;
  pendingCheckoutTips?: number;
  perCustomerPayment?: number;
}

export type TableVariant = 'STANDARD' | 'COUNTER_BAR' | 'PLUSH_BOOTH';
export type SeatZone = 'INDOOR' | 'PATIO';
export type PatioWeatherState = 'CLEAR' | 'SUNBURST' | 'RAIN';

export interface TableSlot {
  slotIndex: number;
  tableNumber: number;
  capacity: TableCapacity;
  seatColors: Array<BistroColor | null>;
  seatStreaks: number[];
  tableVariant?: TableVariant;
  seatZone?: SeatZone;
  isScenic?: boolean;
  colorLocked?: boolean;
  /** Unique group id for a linked Counter Bar (allows multiple independent bars per room; defaults to 'bar_0') */
  barGroupId?: string;
  /** 0..7 index for unified free-combine Counter Bar stools */
  barSeatIndex?: number;
  /** On a Counter Bar lead stool: how many contiguous stools (1..8) the seated/dirty group occupies */
  barSpan?: number;
  /** On a Counter Bar companion stool: slotIndex of the lead stool that owns this group */
  barLeadSlotIndex?: number | null;
  isDecorated?: boolean;
  decorSetupTimerSec?: number;
  decorFinishTimerSec?: number;
  x: number;
  y: number;
  state: TableState;
  party: CustomerParty | null;
}

export interface CookingTicket {
  id: string;
  slotIndex: number;
  tableNumber: number;
  targetType?: 'TABLE' | 'PACKAGING';
  phoneOrderId?: string;
  partyId: string;
  partyNumber: number;
  dishName: string;
  colorId: BistroColor;
  archetype: CustomerArchetype;
  dishSeed: number;
  remainingCookSec: number;
  totalCookSec: number;
  ready: boolean;
  pointsValue: number;
  tipsValue: number;
}

export type PhoneCallStage = 'RINGING' | 'ANSWERED' | 'COOKING' | 'READY_ON_PASS';

export interface ActivePhoneCall {
  id: string;
  callerName: string;
  colorId: BistroColor;
  weightTier: CustomerWeightTier;
  question: TicketQuestion;
  stage: PhoneCallStage;
  hearts: number;
  maxHearts: number;
  secondsUntilHeartLoss: number;
  unansweredRingTimerSec: number;
  ringSoundCooldownSec: number;
  hadWrongAnswer: boolean;
}

export interface PackagingOrderState {
  id: string;
  callerName: string;
  dishName: string;
  colorId: BistroColor;
  dishSeed: number;
  timerSec: number;
  totalSec: number;
  payoutAmount: number;
  tipsAmount: number;
}

export interface PhonePayoutPopup {
  id: string;
  amount: number;
  tips: number;
  timerSec: number;
  isAngry?: boolean;
}

export interface FloorTapRing {
  id: string;
  x: number;
  y: number;
  elapsedSec: number;
  durationSec: number;
}

export type StationWalkKind =
  | 'TABLE'
  | 'PASS'
  | 'PODIUM'
  | 'COOLER'
  | 'DESSERT'
  | 'TAPAS'
  | 'VINYL'
  | 'PHONE'
  | 'PACKAGING'
  | 'PANEL'
  | 'AWNING';

export type ServerTask =
  | { type: 'ORDER'; slotIndex: number }
  | { type: 'PHOTO'; slotIndex: number }
  | { type: 'PICKUP_TRAY'; ticketId: string; passSlotIndex: number }
  | { type: 'SERVE_TRAY'; slotIndex: number }
  | { type: 'BUS'; slotIndex: number }
  | { type: 'DRINK_WAITING'; partyId: string }
  | { type: 'DRINK_TABLE'; slotIndex: number }
  | { type: 'USE_PODIUM' }
  | { type: 'USE_VINYL' }
  | { type: 'USE_AWNING' }
  | { type: 'SERVE_DESSERT'; slotIndex: number }
  | { type: 'SERVE_TAPAS'; slotIndex: number }
  | { type: 'FIX_ELECTRICITY' }
  | { type: 'ANSWER_PHONE'; phoneOrderId: string }
  | { type: 'SERVE_PACKAGING' }
  | { type: 'MOVE_TO'; x: number; y: number }
  | {
      type: 'WALK_STATION';
      stationKind: StationWalkKind;
      slotIndex?: number;
      passSlotIndex?: number;
    };

export interface ServerWaypoint {
  x: number;
  y: number;
}

export type ServerDirection = 'up' | 'down' | 'left' | 'right';

export interface ServerWorkerState {
  x: number;
  y: number;
  facing: 'left' | 'right';
  direction: ServerDirection;
  heldTrays: CookingTicket[];
  carryingDrink: boolean;
  carryingDessert: boolean;
  carryingTapas: boolean;
  activeTask: ServerTask | null;
  waypoints: ServerWaypoint[];
  taskWaitSec: number;
  taskQueue: ServerTask[];
  cameraFlashSec: number;
}

export interface ChefWorkerState {
  state: 'IDLE' | 'COOKING' | 'WALKING_TO_PASS' | 'WALKING_TO_STOVE';
  x: number;
  y: number;
  direction: ServerDirection;
  dishName: string | null;
  bellGlowSec: number;
  activeOrder: CookingTicket | null;
  carryingOrder: CookingTicket | null;
  targetPassSlot: number | null;
  orderQueue: CookingTicket[];
}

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

export type LevelType = 'Vocab' | 'Grammar' | 'Message' | 'Rush' | 'Boss';
export type StarDifficulty = 1 | 2 | 3;

export interface WorldConfig {
  worldNumber: number;
  title: string;
  subtitle: string;
  domainFocus: string;
  requiredTotalStars: number;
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
  | 'PLAYTEST_STUDIO';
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

