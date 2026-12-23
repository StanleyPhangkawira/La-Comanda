import React from 'react';
import {
  CustomPracticeSession,
  CustomerParty,
  InLevelUpgradeAction,
  LevelConfig,
  PlayerProgressState,
  QuizComboBurst,
  SeatedCustomer,
  ShiftMistakeRecord,
  ShiftObjectiveState,
  StarDifficulty,
  StepDefinition,
  StudyHubTab,
  TicketQuestion,
  TopicDefinition,
  VocabItem,
} from '../types/game';
import { DrinkTarget, FloorRoomSize } from './floor/floorCoords';
import type { CustomRoomLayout } from '../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../utils/roomCustomizationTypes';
import { FloorSimState } from '../engine/floorSimHelpers';
import type { FloorSimStore } from '../state/floorSimStore';
import { LevelFloorDiffSummary } from '../engine/tableProgression';
import { LevelIntroBrief } from '../engine/levelIntroBriefs';
import { OstTrackInfo } from '../utils/sound';
import { ShiftVisualStyle } from '../hooks/usePlaytestShiftSettings';
import { PanelScreenAnchor } from './PowerOutageOverlay';
import type { FeedbackBannerState } from './OrderTicketDrawer';

export interface PlayingShiftStageProps {
  shiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  showServerIntro: boolean;
  isTutorialOpen: boolean;
  isPreShiftTutorial: boolean;
  isWiringModalOpen: boolean;
  panelAnchor: PanelScreenAnchor | null;
  setPanelAnchor?: (anchor: PanelScreenAnchor | null) => void;
  levelIntroBrief: LevelIntroBrief;
  tutorialStep: StepDefinition | null;
  tutorialTopic: TopicDefinition | null;
  tutorialVocabItems: VocabItem[];
  shiftHasNewMaterial: boolean;
  showShiftGuideNewBadge: boolean;
  quizComboBurst: QuizComboBurst | null;
  shiftMistakes: ShiftMistakeRecord[];
  customSession: CustomPracticeSession | null;
  currentLevel: LevelConfig;
  effectiveLevelConfig: LevelConfig;
  selectedDifficulty: StarDifficulty;
  progress: PlayerProgressState;
  floorState: FloorSimState;
  floorSimStore?: FloorSimStore;
  drinkCooldownSec?: number;
  currentFloorDiff: LevelFloorDiffSummary | null;
  isMobileViewport: boolean;
  roomSize: FloorRoomSize;
  /** Optional player-customized bistro layout & extra decor/decks for Campaign reuse. */
  customRoomLayout?: CustomRoomLayout | null;
  roomLayoutRev?: number;
  customizationExtra?: RoomCustomizationExtra | null;
  customizationRev?: number;
  visualStyle: ShiftVisualStyle;
  onToggleVisualStyle: () => void;
  onCycleVisualMode?: () => void;
  experimentalWorldMode?: boolean;
  onToggleExperimentalWorldMode?: () => void;
  // Floor selections & armed states (supplied via ShiftContext or optional props)
  selectedSlotIndex?: number | null;
  selectedTrayId?: string | null;
  isDrinkArmed?: boolean;
  isDessertArmed?: boolean;
  isTapasArmed?: boolean;
  isStylistArmed?: boolean;
  hasDrinkCooler: boolean;
  coolerCooldownProgress: number;
  hasPodium: boolean;
  podiumCooldownProgress: number;
  hasDessertStand: boolean;
  hasTapasStand: boolean;
  hasVinylPlayer: boolean;
  hasElectricityPanel: boolean;
  hasPhoneOrders: boolean;
  // Optional floor handlers (default from ShiftContext when wrapped in ShiftProvider)
  onSelectReadyTray?: (ticketId: string | null) => void;
  onClickPassSlot?: (passSlotIndex: number) => void;
  onToggleDrinkArmed?: () => void;
  onClickCoolerStation?: () => void;
  onSeatPartyImmediate?: (
    partyId: string,
    slotIndex: number,
    overrideSlots?: Array<SeatedCustomer | null>
  ) => void;
  onClickTable?: (slotIndex: number) => void;
  onClickFloor?: (svgX: number, svgY: number, targetElevationY?: number) => void;
  onDragServeTray?: (ticketId: string, slotIndex: number) => void;
  onGiveDrink?: (target: DrinkTarget) => void;
  onUsePodium?: () => void;
  onToggleDessertArmed?: () => void;
  onClickDessertStation?: () => void;
  onGiveDessert?: (slotIndex: number) => void;
  onToggleTapasArmed?: () => void;
  onClickTapasStation?: () => void;
  onGiveTapas?: (slotIndex: number) => void;
  onUseVinyl?: () => void;
  onToggleStylistArmed?: () => void;
  onAssignStylist?: (slotIndex: number) => void;
  onClickElectricityPanel?: () => void;
  onClickPhone?: () => void;
  onClickPackagingTable?: () => void;
  onDragServePackaging?: (ticketId: string) => void;
  onUseAwning?: () => void;
  onSkipStartingPeriod?: () => void;
  onPurchaseInLevelUpgrade?: (action: InLevelUpgradeAction) => void;
  forceAllInLevelUpgrades?: boolean;
  // Intro / Tutorial / Outage callbacks
  onAdvanceServerIntro: () => void;
  onCloseTutorial: () => void;
  onSolvedWiring: () => void;
  onCloseWiring: () => void;
  // Almanac & Metrics
  capturedAlmanacItems: VocabItem[];
  customersServed: number;
  dailyTotalParties: number;
  score: number;
  shiftTipsEarned: number;
  combo: number;
  maxCombo: number;
  sessionNewWordsCount: number;
  correctAnswersCount: number;
  wrongAnswersCount: number;
  goalScore: number;
  expertScore: number;
  isExpertAchieved: boolean;
  expertProgressPct: number;
  customReturnTab: StudyHubTab;
  customReturnLabel: string;
  // Audio
  musicVolume: number;
  sfxVolume: number;
  isMusicMuted: boolean;
  isSfxMuted: boolean;
  currentOst: OstTrackInfo | null;
  onToggleMusicMute: () => void;
  onToggleSfxMute: () => void;
  onChangeMusicVolume: (volume: number) => void;
  onChangeSfxVolume: (volume: number) => void;
  // Order Ticket Drawer
  isMenuOpen: boolean;
  isPenaltyLocked: boolean;
  activeTicketQuestion: TicketQuestion | null;
  activeMenuSource: 'TABLE' | 'PHONE' | null;
  activeParty: CustomerParty | null;
  feedbackBanner: FeedbackBannerState | null;
  currentShiftNewWordIds: string[];
  suppressedHintWordIds: string[];
  disableInlineHints: boolean;
  disableEnglishPromptHints: boolean;
  isAlmanacDrill: boolean;
  hideNounGenderHints: boolean;
  clozeInput: string;
  setClozeInput: React.Dispatch<React.SetStateAction<string>>;
  clozeInputRef: React.RefObject<HTMLInputElement | null>;
  selectedScrambleIndices: number[];
  setSelectedScrambleIndices: React.Dispatch<React.SetStateAction<number[]>>;
  activeBlankIdx: number;
  filledBlanks: string[];
  pressedChoiceIdx: number | null;
  showCluelessConfirm: boolean;
  setShowCluelessConfirm: React.Dispatch<React.SetStateAction<boolean>>;
  onCloseMenu: () => void;
  onRevealWrongAnswer: (mode?: 'CASH' | 'TOKEN') => void;
  onConfirmCluelessReveal: (mode?: 'CASH' | 'TOKEN') => void;
  onAnswerSubmit: (answer: string, choiceIdx?: number) => void;
  onInsertAccent: (ch: string) => void;
  onOpenShiftGuide: () => void;
  onUpdateProgress?: React.Dispatch<React.SetStateAction<PlayerProgressState>>;
  shiftObjective?: ShiftObjectiveState | null;
  gameOverReason?: 'ANGRY_GUESTS' | 'OBJECTIVE_FAILED';
  calmBellCount?: number;
  calmBellUsedThisShift?: boolean;
  onUseCalmBell?: () => void;
  // Practice Mode
  isPracticeMode?: boolean;
  onEnablePracticeMode?: () => void;
  // Pause / Navigation / Restart
  onTogglePause: () => void;
  onResumeService: () => void;
  onRestartShift: () => void;
  onStartNextLevel: (nextLvl: LevelConfig) => void;
  onNavigateToServiceMap: () => void;
  onNavigateToStudyHub: (tab: StudyHubTab, label: string) => void;
  onNavigateToMainMenu: () => void;
  // Playtest Toolbar
  playtestMode: boolean;
  playtestBarOpen: boolean;
  onTogglePlaytestBarOpen: () => void;
  playtestInfPatience: boolean;
  onTogglePlaytestInfPatience: () => void;
  playtestAutoFill: boolean;
  onTogglePlaytestAutoFill: () => void;
  playtestSpeed: 1 | 2;
  onTogglePlaytestSpeed: () => void;
  playtestAllUpgrades?: boolean;
  onTogglePlaytestAllUpgrades?: () => void;
  onPlaytestSpawnGuest: () => void;
  onPlaytestFastCook: () => void;
  onPlaytestBusAll: () => void;
  onPlaytestToggleOutage: () => void;
  onPlaytestWinShift: () => void;
}
