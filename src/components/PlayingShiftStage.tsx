import React from 'react';
import {
  CustomPracticeSession,
  CustomerParty,
  LevelConfig,
  PlayerProgressState,
  QuizComboBurst,
  SeatedCustomer,
  ShiftMistakeRecord,
  StarDifficulty,
  StepDefinition,
  StudyHubTab,
  TicketQuestion,
  TopicDefinition,
  VocabItem,
} from '../types/game';
import { DrinkTarget, FloorRoomSize } from './floor/floorCoords';
import { FloorSimState } from '../engine/floorSimHelpers';
import { LevelFloorDiffSummary } from '../engine/tableProgression';
import { LevelIntroBrief } from '../engine/levelIntroBriefs';
import { OstTrackInfo, soundFX } from '../utils/sound';
import { ServerBriefingBubble } from './ServerBriefingBubble';
import { IsometricCafeFloor } from './IsometricCafeFloor';
import { DioramaCafeFloor } from './DioramaCafeFloor';
import { World1Hybrid3DFloor } from './diorama3d/World1Hybrid3DFloor';
import { ShiftVisualStyle } from '../hooks/usePlaytestShiftSettings';
import { TutorialRecipeModal } from './TutorialRecipeModal';
import { AlmanacCaptureOverlay } from './AlmanacCaptureOverlay';
import { ElectricityWiringModal } from './ElectricityWiringModal';
import { PanelScreenAnchor, PowerOutageOverlay } from './PowerOutageOverlay';
import { ShiftHudConsole } from './ShiftHudConsole';
import { FeedbackBannerState, OrderTicketDrawer } from './OrderTicketDrawer';
import { ShiftOverlays } from './ShiftOverlays';
import { PlaytestShiftToolbar } from './PlaytestShiftToolbar';

export interface PlayingShiftStageProps {
  shiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  showServerIntro: boolean;
  isTutorialOpen: boolean;
  isPreShiftTutorial: boolean;
  isWiringModalOpen: boolean;
  panelAnchor: PanelScreenAnchor | null;
  setPanelAnchor: (anchor: PanelScreenAnchor | null) => void;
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
  currentFloorDiff: LevelFloorDiffSummary | null;
  isMobileViewport: boolean;
  roomSize: FloorRoomSize;
  visualStyle: ShiftVisualStyle;
  onToggleVisualStyle: () => void;
  // Floor selections & armed states
  selectedSlotIndex: number | null;
  selectedTrayId: string | null;
  isDrinkArmed: boolean;
  isDessertArmed: boolean;
  isTapasArmed: boolean;
  isStylistArmed: boolean;
  hasDrinkCooler: boolean;
  coolerCooldownProgress: number;
  hasPodium: boolean;
  podiumCooldownProgress: number;
  hasDessertStand: boolean;
  hasTapasStand: boolean;
  hasVinylPlayer: boolean;
  hasElectricityPanel: boolean;
  hasPhoneOrders: boolean;
  // Floor handlers
  onSelectReadyTray: (ticketId: string | null) => void;
  onClickPassSlot: (passSlotIndex: number) => void;
  onToggleDrinkArmed: () => void;
  onClickCoolerStation: () => void;
  onSeatPartyImmediate: (
    partyId: string,
    slotIndex: number,
    overrideSlots?: Array<SeatedCustomer | null>
  ) => void;
  onClickTable: (slotIndex: number) => void;
  onClickFloor: (svgX: number, svgY: number) => void;
  onDragServeTray: (ticketId: string, slotIndex: number) => void;
  onGiveDrink: (target: DrinkTarget) => void;
  onUsePodium: () => void;
  onToggleDessertArmed: () => void;
  onClickDessertStation: () => void;
  onGiveDessert: (slotIndex: number) => void;
  onToggleTapasArmed: () => void;
  onClickTapasStation: () => void;
  onGiveTapas: (slotIndex: number) => void;
  onUseVinyl: () => void;
  onToggleStylistArmed: () => void;
  onAssignStylist: (slotIndex: number) => void;
  onClickElectricityPanel: () => void;
  onClickPhone: () => void;
  onClickPackagingTable: () => void;
  onDragServePackaging: (ticketId: string) => void;
  onUseAwning: () => void;
  onSkipStartingPeriod: () => void;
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
  onRevealWrongAnswer: () => void;
  onConfirmCluelessReveal: () => void;
  onAnswerSubmit: (answer: string, choiceIdx?: number) => void;
  onInsertAccent: (ch: string) => void;
  onOpenShiftGuide: () => void;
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
  playtestBlackoutBg: boolean;
  onTogglePlaytestBlackoutBg: () => void;
  playtestCustomBgUrl: string | null;
  onUploadPlaytestBg: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClearPlaytestBg: () => void;
  onPlaytestSpawnGuest: () => void;
  onPlaytestFastCook: () => void;
  onPlaytestBusAll: () => void;
  onPlaytestToggleOutage: () => void;
  onPlaytestWinShift: () => void;
}

export const PlayingShiftStage: React.FC<PlayingShiftStageProps> = (props) => {
  const {
    shiftStatus,
    showServerIntro,
    isTutorialOpen,
    isPreShiftTutorial,
    isWiringModalOpen,
    panelAnchor,
    setPanelAnchor,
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
    playtestBlackoutBg,
    playtestCustomBgUrl,
  } = props;

  const commonFloorProps = {
    worldNumber: effectiveLevelConfig.sector,
    levelNumber: effectiveLevelConfig.levelNumber,
    hasMoreCustomers:
      floorState.pendingParties.length > 0 || floorState.pendingPhoneCalls > 0,
    slots: floorState.slots,
    waitingQueue: floorState.waitingQueue,
    selectedSlotIndex: props.selectedSlotIndex,
    selectedTrayId: props.selectedTrayId,
    isDrinkArmed: props.isDrinkArmed,
    server: floorState.server,
    chef: floorState.chef,
    passSlots: floorState.passSlots,
    actionChain: floorState.actionChain,
    quizComboBurst: props.quizComboBurst,
    onSelectReadyTray: props.onSelectReadyTray,
    onClickPassSlot: props.onClickPassSlot,
    onToggleDrinkArmed: props.onToggleDrinkArmed,
    onClickCoolerStation: props.onClickCoolerStation,
    onSeatPartyImmediate: props.onSeatPartyImmediate,
    onClickTable: props.onClickTable,
    onClickFloor: props.onClickFloor,
    onDragServeTray: props.onDragServeTray,
    hasDrinkCooler: props.hasDrinkCooler,
    coolerReady: floorState.coolerReady,
    coolerCooldownProgress: props.coolerCooldownProgress,
    onGiveDrink: props.onGiveDrink,
    hasPodium: props.hasPodium,
    podiumReady: floorState.podiumReady,
    podiumCooldownProgress: props.podiumCooldownProgress,
    podiumActiveSec: floorState.podiumActiveSec,
    onUsePodium: props.onUsePodium,
    hasDessertStand: props.hasDessertStand,
    isDessertArmed: props.isDessertArmed,
    onToggleDessertArmed: props.onToggleDessertArmed,
    onClickDessertStation: props.onClickDessertStation,
    onGiveDessert: props.onGiveDessert,
    hasTapasStand: props.hasTapasStand,
    isTapasArmed: props.isTapasArmed,
    onToggleTapasArmed: props.onToggleTapasArmed,
    onClickTapasStation: props.onClickTapasStation,
    onGiveTapas: props.onGiveTapas,
    hasVinylPlayer: props.hasVinylPlayer,
    vinylUsesRemaining: floorState.vinylUsesRemaining,
    vinylActiveSec: floorState.vinylActiveSec,
    vinylCooldownSec: floorState.vinylCooldownSec,
    onUseVinyl: props.onUseVinyl,
    stylistAvailable: floorState.stylistAvailable,
    isStylistArmed: props.isStylistArmed,
    onToggleStylistArmed: props.onToggleStylistArmed,
    onAssignStylist: props.onAssignStylist,
    hasElectricityPanel: props.hasElectricityPanel,
    electricityOutage: floorState.electricityOutage,
    onClickElectricityPanel: props.onClickElectricityPanel,
    onPanelAnchorChange: setPanelAnchor,
    hasPhoneOrders: props.hasPhoneOrders,
    activePhoneCall: floorState.activePhoneCall,
    packagingSlot: floorState.packagingSlot,
    floatingPopups: floorState.floatingPopups,
    smokePuffs: floorState.smokePuffs,
    floorTapRing: floorState.floorTapRing,
    onClickPhone: props.onClickPhone,
    onClickPackagingTable: props.onClickPackagingTable,
    onDragServePackaging: props.onDragServePackaging,
    hasIndoorPatio: floorState.hasIndoorPatio,
    patioWeather: floorState.patioWeather,
    awningExtendedSec: floorState.awningExtendedSec,
    awningCooldownSec: floorState.awningCooldownSec,
    onUseAwning: props.onUseAwning,
    startingPeriodSec: floorState.startingPeriodSec,
    floorDiff: currentFloorDiff,
    onSkipStartingPeriod: props.onSkipStartingPeriod,
    isMobileLayout: isMobileViewport,
  };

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
        {visualStyle === 'THREE_D' ? (
          <World1Hybrid3DFloor {...commonFloorProps} roomSize={props.roomSize} />
        ) : visualStyle === 'DIORAMA' ? (
          <DioramaCafeFloor
            {...commonFloorProps}
            roomSize={props.roomSize}
            blackoutBg={playtestMode ? playtestBlackoutBg : false}
            customBgUrl={playtestMode ? playtestCustomBgUrl : null}
          />
        ) : (
          <IsometricCafeFloor {...commonFloorProps} />
        )}
      </main>

      <ShiftHudConsole
        hasIncomingCustomers={
          floorState.pendingParties.length > 0 || floorState.pendingPhoneCalls > 0
        }
        customersServed={props.customersServed}
        dailyTotalParties={props.dailyTotalParties}
        angryDepartures={floorState.angryDepartures}
        score={props.score}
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
        onTogglePause={props.onTogglePause}
      />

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
          electricityOutage={floorState.electricityOutage}
          visualStyle={visualStyle}
          playtestBlackoutBg={playtestBlackoutBg}
          onToggleBlackoutBg={props.onTogglePlaytestBlackoutBg}
          playtestCustomBgUrl={playtestCustomBgUrl}
          onUploadCustomBg={props.onUploadPlaytestBg}
          onClearCustomBg={props.onClearPlaytestBg}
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
        selectedSlotIndex={props.selectedSlotIndex}
        activePhoneCall={floorState.activePhoneCall}
        feedbackBanner={props.feedbackBanner}
        score={props.score}
        tipsBalance={progress.tips}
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
        onResumeService={props.onResumeService}
        onRestartShift={props.onRestartShift}
        onStartNextLevel={props.onStartNextLevel}
        onNavigateToServiceMap={props.onNavigateToServiceMap}
        onNavigateToStudyHub={props.onNavigateToStudyHub}
        onNavigateToMainMenu={props.onNavigateToMainMenu}
      />
    </div>
  );
};
