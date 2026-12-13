import React, { useEffect, useRef, useState } from 'react';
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
import { useOptionalShiftContext } from '../state/shift/useShiftSelectors';
import { LevelFloorDiffSummary } from '../engine/tableProgression';
import { LevelIntroBrief } from '../engine/levelIntroBriefs';
import { OstTrackInfo, soundFX } from '../utils/sound';
import { ServerBriefingBubble } from './ServerBriefingBubble';
import { World1Hybrid3DFloor } from './diorama3d/World1Hybrid3DFloor';
import { buildCampaignFloorProps } from './playtest/buildPlaytestFloorProps';
import { ShiftVisualStyle } from '../hooks/usePlaytestShiftSettings';
import { TutorialRecipeModal } from './TutorialRecipeModal';
import { AlmanacCaptureOverlay } from './AlmanacCaptureOverlay';
import { ElectricityWiringModal } from './ElectricityWiringModal';
import { PanelScreenAnchor, PowerOutageOverlay } from './PowerOutageOverlay';
import { ShiftHudConsole } from './ShiftHudConsole';
import { FeedbackBannerState, OrderTicketDrawer } from './OrderTicketDrawer';
import { ShiftOverlays } from './ShiftOverlays';
import { FirstShiftTutorialCoach } from './FirstShiftTutorialCoach';
import { PlaytestShiftToolbar } from './PlaytestShiftToolbar';
import { TipCoinFlightOverlay } from './TipCoinFlightOverlay';
import { ShiftObjectiveHud } from './ShiftObjectiveHud';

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

const SHIFT_START_HYPE_PHRASES = [
  'Order Up!',
  'Doors Open!',
  'Service On!',
  'Bon Appétit!',
  'Fire It Up!',
  '¡A Servir!',
  'Tables Ready!',
  'Rush Hour!',
  "Chef's Ready!",
  'Showtime!',
] as const;

export const PlayingShiftStage: React.FC<PlayingShiftStageProps> = (props) => {
  const [tutorialReplayNonce, setTutorialReplayNonce] = useState(0);
  const [startHypeText, setStartHypeText] = useState<string | null>(null);
  const [startHypeKey, setStartHypeKey] = useState(0);
  const prevStartingRef = useRef(props.floorState.startingPeriodSec > 0);
  const shiftCtx = useOptionalShiftContext();
  const {
    shiftStatus,
    showServerIntro,
    isTutorialOpen,
    isPreShiftTutorial,
    isWiringModalOpen,
    panelAnchor,
    levelIntroBrief,
    tutorialStep,
    tutorialTopic,
    tutorialVocabItems,
    shiftHasNewMaterial,
    customSession,
    currentLevel,
    effectiveLevelConfig,
    selectedDifficulty,
    progress,
    floorState,
    currentFloorDiff,
    isMobileViewport,
    visualStyle,
    onToggleVisualStyle,
    playtestMode,
  } = props;

  useEffect(() => {
    const isStartingNow = floorState.startingPeriodSec > 0;
    const wasStarting = prevStartingRef.current;
    prevStartingRef.current = isStartingNow;
    if (
      wasStarting &&
      !isStartingNow &&
      shiftStatus === 'PLAYING' &&
      !showServerIntro &&
      !isTutorialOpen
    ) {
      const phrase =
        SHIFT_START_HYPE_PHRASES[
          Math.floor(Math.random() * SHIFT_START_HYPE_PHRASES.length)
        ];
      setStartHypeText(phrase);
      setStartHypeKey((k) => k + 1);
      const timer = window.setTimeout(() => setStartHypeText(null), 1380);
      return () => window.clearTimeout(timer);
    }
  }, [floorState.startingPeriodSec, shiftStatus, showServerIntro, isTutorialOpen]);

  const activeSlotIndex = props.selectedSlotIndex ?? shiftCtx?.selection.selectedSlotIndex ?? null;
  const commonFloorProps = buildCampaignFloorProps(
    props,
    effectiveLevelConfig,
    floorState,
    currentFloorDiff,
    shiftCtx
  );

  return (
    <div
      className="fixed inset-0 w-full h-[100dvh] overflow-hidden bg-[#3D2432] text-[#2A1824] select-none"
      style={{ WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none' }}
    >
      {showServerIntro && shiftStatus === 'PLAYING' && (
        <ServerBriefingBubble brief={levelIntroBrief} onAdvance={props.onAdvanceServerIntro} />
      )}

      {isTutorialOpen && (
        <TutorialRecipeModal
          step={tutorialStep}
          topic={tutorialTopic}
          level={customSession ? null : effectiveLevelConfig}
          vocabItems={tutorialVocabItems}
          almanacTitle={customSession?.kind === 'ALMANAC' ? customSession.title : null}
          shiftTitle={
            customSession
              ? customSession.kind === 'TOPIC'
                ? `Topic ${customSession.topic.topicNumber}`
                : customSession.kind === 'RECIPE'
                ? `Recipe #${customSession.step.stepNumber}`
                : 'Almanac Practice'
              : `Shift ${currentLevel.levelNumber}`
          }
          isPreShift={isPreShiftTutorial}
          onCloseAndStart={props.onCloseTutorial}
        />
      )}

      {isWiringModalOpen && floorState.electricityOutage && shiftStatus === 'PLAYING' && (
        <ElectricityWiringModal
          levelNumber={effectiveLevelConfig.levelNumber}
          discoveredWordIds={progress.discoveredWordIds}
          onSolved={props.onSolvedWiring}
          onClose={props.onCloseWiring}
        />
      )}

      <AlmanacCaptureOverlay
        capturedItems={props.capturedAlmanacItems}
        totalCollected={progress.discoveredWordIds.length}
      />

      <PowerOutageOverlay
        active={
          floorState.electricityOutage &&
          shiftStatus === 'PLAYING' &&
          !isTutorialOpen &&
          !showServerIntro
        }
        wiringModalOpen={isWiringModalOpen}
        panelAnchor={panelAnchor}
      />

      <main
        className="w-full h-full flex items-center justify-center relative touch-none select-none"
        style={{
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
      >
        <World1Hybrid3DFloor {...commonFloorProps} />
      </main>

      <FirstShiftTutorialCoach
        enabled={
          shiftStatus === 'PLAYING' &&
          !showServerIntro &&
          !isTutorialOpen &&
          !isWiringModalOpen &&
          (tutorialReplayNonce > 0 ||
            (!customSession && !playtestMode && currentLevel.levelNumber === 1))
        }
        floorState={floorState}
        isMenuOpen={props.isMenuOpen}
        replayNonce={tutorialReplayNonce}
      />

      <ShiftHudConsole
        hasIncomingCustomers={
          floorState.pendingParties.length > 0 || floorState.pendingPhoneCalls > 0
        }
        customersServed={props.customersServed}
        dailyTotalParties={props.dailyTotalParties}
        angryDepartures={floorState.angryDepartures}
        score={props.score}
        shiftCash={floorState.shiftCash}
        shiftTipsEarned={props.shiftTipsEarned}
        combo={props.combo}
        expertScore={props.expertScore}
        isExpertAchieved={props.isExpertAchieved}
        expertProgressPct={props.expertProgressPct}
        shiftStatus={shiftStatus}
        customSession={customSession}
        currentLevelNumber={currentLevel.levelNumber}
        selectedDifficulty={selectedDifficulty}
        visualStyle={visualStyle}
        onToggleVisualStyle={onToggleVisualStyle}
        onCycleVisualMode={props.onCycleVisualMode}
        worldNumber={effectiveLevelConfig.sector}
        experimentalWorldMode={props.experimentalWorldMode}
        onToggleExperimentalWorldMode={props.onToggleExperimentalWorldMode}
        tipJarSkinId={progress.cosmetics?.equippedTipJarSkin ?? 'classic_glass'}
        calmBellCount={props.calmBellCount ?? 0}
        calmBellUsedThisShift={props.calmBellUsedThisShift ?? false}
        onUseCalmBell={props.onUseCalmBell}
        onTogglePause={props.onTogglePause}
      />

      {props.shiftObjective &&
        shiftStatus === 'PLAYING' &&
        !showServerIntro &&
        !isTutorialOpen && (
          <ShiftObjectiveHud
            objective={props.shiftObjective}
            isIntroActive={floorState.startingPeriodSec > 0}
          />
        )}

      {startHypeText && shiftStatus === 'PLAYING' && (
        <div
          key={startHypeKey}
          className="fixed inset-0 z-[36] flex items-center justify-center pointer-events-none select-none px-4"
        >
          <div className="animate-shift-hype-pop text-center">
            <span
              className="inline-block font-display font-black text-5xl sm:text-7xl desktop:text-8xl tracking-tight text-[#FFF8EB] uppercase"
              style={{
                WebkitTextStroke: '3px #2A1824',
                textShadow:
                  '0 6px 0 #2A1824, 0 12px 24px rgba(18, 8, 16, 0.55), 0 0 28px rgba(250, 204, 21, 0.5)',
              }}
            >
              {startHypeText}
            </span>
          </div>
        </div>
      )}

      <TipCoinFlightOverlay />

      {playtestMode && shiftStatus === 'PLAYING' && (
        <PlaytestShiftToolbar
          playtestBarOpen={props.playtestBarOpen}
          onToggleBarOpen={props.onTogglePlaytestBarOpen}
          playtestInfPatience={props.playtestInfPatience}
          onToggleInfPatience={props.onTogglePlaytestInfPatience}
          playtestAutoFill={props.playtestAutoFill}
          onToggleAutoFill={props.onTogglePlaytestAutoFill}
          playtestSpeed={props.playtestSpeed}
          onToggleSpeed={props.onTogglePlaytestSpeed}
          playtestAllUpgrades={props.playtestAllUpgrades}
          onToggleAllUpgrades={props.onTogglePlaytestAllUpgrades}
          electricityOutage={floorState.electricityOutage}
          onSpawnGuest={props.onPlaytestSpawnGuest}
          onFastCook={props.onPlaytestFastCook}
          onBusAll={props.onPlaytestBusAll}
          onToggleOutage={props.onPlaytestToggleOutage}
          onWinShift={props.onPlaytestWinShift}
        />
      )}

      <OrderTicketDrawer
        isMenuOpen={props.isMenuOpen}
        isPenaltyLocked={props.isPenaltyLocked}
        activeTicketQuestion={props.activeTicketQuestion}
        activeMenuSource={props.activeMenuSource}
        activeParty={props.activeParty}
        selectedSlotIndex={activeSlotIndex}
        activePhoneCall={floorState.activePhoneCall}
        feedbackBanner={props.feedbackBanner}
        score={props.score}
        tipsBalance={progress.tips}
        revealTokens={progress.revealTokens || 0}
        showCluelessConfirm={props.showCluelessConfirm}
        setShowCluelessConfirm={props.setShowCluelessConfirm}
        discoveredWordIds={progress.discoveredWordIds}
        currentShiftNewWordIds={props.currentShiftNewWordIds}
        suppressedHintWordIds={props.suppressedHintWordIds}
        disableInlineHints={props.disableInlineHints}
        disableEnglishPromptHints={props.disableEnglishPromptHints}
        isAlmanacDrill={props.isAlmanacDrill}
        hideNounGenderHints={props.hideNounGenderHints}
        shiftHasNewMaterial={props.showShiftGuideNewBadge}
        clozeInput={props.clozeInput}
        setClozeInput={props.setClozeInput}
        clozeInputRef={props.clozeInputRef}
        selectedScrambleIndices={props.selectedScrambleIndices}
        setSelectedScrambleIndices={props.setSelectedScrambleIndices}
        activeBlankIdx={props.activeBlankIdx}
        filledBlanks={props.filledBlanks}
        pressedChoiceIdx={props.pressedChoiceIdx}
        onCloseMenu={props.onCloseMenu}
        onRevealWrongAnswer={props.onRevealWrongAnswer}
        onConfirmCluelessReveal={props.onConfirmCluelessReveal}
        onAnswerSubmit={props.onAnswerSubmit}
        onInsertAccent={props.onInsertAccent}
        onPlayTileTap={() => soundFX.playUiClick()}
        onOpenShiftGuide={props.onOpenShiftGuide}
      />

      <ShiftOverlays
        shiftStatus={shiftStatus}
        customSession={customSession}
        currentLevel={currentLevel}
        selectedDifficulty={selectedDifficulty}
        progress={progress}
        musicVolume={props.musicVolume}
        sfxVolume={props.sfxVolume}
        isMusicMuted={props.isMusicMuted}
        isSfxMuted={props.isSfxMuted}
        currentOst={props.currentOst}
        score={props.score}
        shiftTipsEarned={props.shiftTipsEarned}
        maxCombo={props.maxCombo}
        sessionNewWordsCount={props.sessionNewWordsCount}
        correctAnswersCount={props.correctAnswersCount}
        wrongAnswersCount={props.wrongAnswersCount}
        shiftMistakes={props.shiftMistakes}
        goalScore={props.goalScore}
        expertScore={props.expertScore}
        isExpertAchieved={props.isExpertAchieved}
        customReturnTab={props.customReturnTab}
        customReturnLabel={props.customReturnLabel}
        onToggleMusicMute={props.onToggleMusicMute}
        onToggleSfxMute={props.onToggleSfxMute}
        onChangeMusicVolume={props.onChangeMusicVolume}
        onChangeSfxVolume={props.onChangeSfxVolume}
        onOpenShiftGuide={props.onOpenShiftGuide}
        onReplayInteractiveTutorial={() => setTutorialReplayNonce((n) => n + 1)}
        onResumeService={props.onResumeService}
        onRestartShift={props.onRestartShift}
        onStartNextLevel={props.onStartNextLevel}
        onNavigateToServiceMap={props.onNavigateToServiceMap}
        onNavigateToStudyHub={props.onNavigateToStudyHub}
        onNavigateToMainMenu={props.onNavigateToMainMenu}
        onUpdateProgress={props.onUpdateProgress}
        shiftObjective={props.shiftObjective}
        gameOverReason={props.gameOverReason}
        visualStyle={visualStyle}
        worldNumber={effectiveLevelConfig.sector}
        experimentalWorldMode={props.experimentalWorldMode}
        onCycleVisualMode={props.onCycleVisualMode ?? onToggleVisualStyle}
      />
    </div>
  );
};
