import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Box,
  ChevronLeft,
  ChevronRight,
  Eye,
  Layers,
  LayoutGrid,
  Lock,
  Play,
  RotateCcw,
  Users,
} from 'lucide-react';
import { CAMPAIGN_LEVELS, getDifficultyProfile } from '../data/curriculum';
import { createSeededRng } from '../engine/tableProgression';
import {
  PartyFactoryContext,
  buildIncomingPhoneCallEntity,
  buildShiftSetup,
  buildWaitingPartyEntity,
} from '../engine/shiftInitialization';
import { PendingPartySpec } from '../engine/floorSimHelpers';
import { ShiftSessionTracker } from '../engine/shiftSession';
import { getUpgradeEffects, loadProgressState } from '../utils/progressStorage';
import { useShiftFloorController } from '../hooks/useShiftFloorController';
import { useOrderTicketController } from '../hooks/useOrderTicketController';
import { useIsMobileViewport } from '../utils/mobileViewport';
import {
  CustomerParty,
  CustomPracticeSession,
  LevelConfig,
  StarDifficulty,
  TicketQuestion,
} from '../types/game';
import { DioramaCafeFloor } from './DioramaCafeFloor';
import { ShiftHudConsole } from './ShiftHudConsole';
import { OrderTicketDrawer } from './OrderTicketDrawer';
import { ElectricityWiringModal } from './ElectricityWiringModal';
import { PowerOutageOverlay } from './PowerOutageOverlay';
import { World1Hybrid3DFloor } from './diorama3d/World1Hybrid3DFloor';
import { soundFX } from '../utils/sound';

interface Diorama3DSandboxViewProps {
  onBack: () => void;
}

const INTRA_WORLD_SHIFTS = [1, 4, 6, 10] as const;

export const Diorama3DSandboxView: React.FC<Diorama3DSandboxViewProps> = ({ onBack }) => {
  const isMobileViewport = useIsMobileViewport();
  const isMobileViewportRef = useRef<boolean>(isMobileViewport);
  isMobileViewportRef.current = isMobileViewport;

  const [renderMode, setRenderMode] = useState<'THREE_D' | 'SVG'>('THREE_D');
  const [worldNumber, setWorldNumber] = useState<number>(1);
  const [intraShift, setIntraShift] = useState<number>(1);
  const levelNumber = (worldNumber - 1) * 10 + intraShift;
  const selectedDifficulty: StarDifficulty = 1;
  const [allowOrbitInspect, setAllowOrbitInspect] = useState<boolean>(false);
  const [resetCamSignal, setResetCamSignal] = useState<number>(0);
  const [showAllStations, setShowAllStations] = useState<boolean>(false);
  const [peopleMode, setPeopleMode] = useState<'2D' | '3D'>('2D');

  // Real shift state metrics mirrored to ShiftHudConsole
  const [score, setScore] = useState<number>(0);
  const [shiftTipsEarned, setShiftTipsEarned] = useState<number>(0);
  const [customersServed, setCustomersServed] = useState<number>(0);
  const [dailyTotalParties, setDailyTotalParties] = useState<number>(6);
  const [combo, setCombo] = useState<number>(1);
  const [, setMaxCombo] = useState<number>(1);
  const [, setCorrect] = useState<number>(0);
  const [, setWrong] = useState<number>(0);
  const [shiftStatus, setShiftStatus] = useState<'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER'>(
    'PLAYING'
  );
  const [showServerIntro, setShowServerIntro] = useState<boolean>(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState<boolean>(false);
  const [isPreShiftTutorial, setIsPreShiftTutorial] = useState<boolean>(false);

  const progressSnapshot = useMemo(() => loadProgressState(), []);
  const upgradeEffects = useMemo(
    () => getUpgradeEffects(progressSnapshot.activeUpgrades),
    [progressSnapshot.activeUpgrades]
  );

  const levelConfig: LevelConfig = useMemo(() => {
    const idx = Math.min(CAMPAIGN_LEVELS.length - 1, Math.max(0, levelNumber - 1));
    return CAMPAIGN_LEVELS[idx] ?? CAMPAIGN_LEVELS[0];
  }, [levelNumber]);

  const difficultyProfile = useMemo(
    () => getDifficultyProfile(levelConfig, selectedDifficulty),
    [levelConfig, selectedDifficulty]
  );
  const activeHeartIntervalSec = useMemo(
    () => Math.max(5, difficultyProfile.heartLossSeconds + upgradeEffects.extraHeartIntervalSec),
    [difficultyProfile.heartLossSeconds, upgradeEffects.extraHeartIntervalSec]
  );

  const scoreRef = useRef<number>(0);
  scoreRef.current = score;
  const partyCounterRef = useRef<number>(1);
  const rngRef = useRef<() => number>(createSeededRng(101));
  const discoveredIdsRef = useRef<string[]>(progressSnapshot.discoveredWordIds);
  const wrongQuestionsRef = useRef<TicketQuestion[]>(progressSnapshot.wrongQuestions);
  const shiftTrackerRef = useRef<ShiftSessionTracker | null>(null);

  const partyFactoryCtx = useMemo<PartyFactoryContext>(
    () => ({
      nextPartyNumber: () => {
        const n = partyCounterRef.current;
        partyCounterRef.current += 1;
        return n;
      },
      practiceFilter: 'MIXED',
      getDiscoveredWordIds: () => discoveredIdsRef.current,
      getWrongQuestions: () => wrongQuestionsRef.current,
      getShiftTracker: () => shiftTrackerRef.current,
    }),
    []
  );

  const createWaitingParty = useCallback(
    (
      spec: PendingPartySpec,
      levelToUse: LevelConfig,
      sessionToUse: CustomPracticeSession | null,
      heartIntervalSec: number,
      rng: () => number
    ): CustomerParty =>
      buildWaitingPartyEntity(
        partyFactoryCtx,
        spec,
        levelToUse,
        sessionToUse,
        heartIntervalSec,
        rng
      ),
    [partyFactoryCtx]
  );

  const createIncomingPhoneCall = useCallback(
    (levelToUse: LevelConfig, heartIntervalSec: number, rng: () => number) =>
      buildIncomingPhoneCallEntity(partyFactoryCtx, levelToUse, heartIntervalSec, rng),
    [partyFactoryCtx]
  );

  const handleAddScore = useCallback((d: number) => setScore((s) => Math.max(0, s + d)), []);
  const handleAddTips = useCallback((d: number) => setShiftTipsEarned((t) => Math.max(0, t + d)), []);
  const handleAddServed = useCallback((d: number) => setCustomersServed((c) => c + d), []);
  const handleSubtractDaily = useCallback(
    (d: number) => setDailyTotalParties((n) => Math.max(1, n - d)),
    []
  );

  const hasElectricityPanel = levelNumber >= 5;
  const hasPhoneOrders = levelNumber >= 7;
  const hasDrinkCooler = upgradeEffects.coolerUnlockedFromStart || levelNumber >= 11;
  const hasPodium = levelNumber >= 26;
  const hasVinylPlayer = levelNumber >= 34;
  const hasDessertStand = levelNumber >= 41;
  const hasTapasStand = levelNumber >= 55;

  const floorCtrl = useShiftFloorController({
    roomSize: 'STANDARD',
    screen: 'PLAYING',
    shiftStatus,
    isTutorialOpen,
    showServerIntro,
    isMobileViewportRef,
    activeHeartIntervalSec,
    hasDrinkCooler: showAllStations || hasDrinkCooler,
    hasPodium: showAllStations || hasPodium,
    hasDessertStand: showAllStations || hasDessertStand,
    hasTapasStand: showAllStations || hasTapasStand,
    hasVinylPlayer: showAllStations || hasVinylPlayer,
    hasElectricityPanel,
    hasPhoneOrders: showAllStations || hasPhoneOrders,
    upgradeEffects,
    effectiveLevelConfig: levelConfig,
    customSession: null,
    selectedDifficulty,
    spawnIntervalMs: difficultyProfile.spawnIntervalMs,
    rngRef,
    createWaitingParty,
    createIncomingPhoneCall,
    onAddScore: handleAddScore,
    onAddTips: handleAddTips,
    onAddServed: handleAddServed,
    onSubtractDailyParties: handleSubtractDaily,
    compactTableFront: renderMode === 'THREE_D',
  });

  const { floorState, floorStateRef, commitFloorState } = floorCtrl;

  const ticketCtrl = useOrderTicketController({
    roomSize: 'STANDARD',
    screen: 'PLAYING',
    shiftStatus,
    setShiftStatus,
    showServerIntro,
    setShowServerIntro,
    isTutorialOpen,
    setIsTutorialOpen,
    isPreShiftTutorial,
    setIsPreShiftTutorial,
    shiftHasNewMaterial: false,
    combo,
    setCombo,
    setMaxCombo,
    setScore,
    scoreRef,
    setCorrectAnswersCount: setCorrect,
    setWrongAnswersCount: setWrong,
    cookDurationSec: upgradeEffects.cookDurationSec,
    floorStateRef,
    commitFloorState,
    activeMenuSource: floorCtrl.activeMenuSource,
    selectedSlotIndex: floorCtrl.selectedSlotIndex,
    setSelectedSlotIndex: floorCtrl.setSelectedSlotIndex,
    isPhoneMenuOpen: floorCtrl.isPhoneMenuOpen,
    setIsPhoneMenuOpen: floorCtrl.setIsPhoneMenuOpen,
    activeSlot: floorCtrl.activeSlot,
    activeParty: floorCtrl.activeParty,
    activePhoneCall: floorState.activePhoneCall,
    activeTicketQuestion: floorCtrl.activeTicketQuestion,
    isMenuOpen: floorCtrl.isMenuOpen,
    discoveredIdsRef,
    onAddDiscoveredWords: () => {},
    onRecordWrongQuestion: () => {},
    onRemoveWrongQuestion: () => {},
  });

  const startRealWorld1Shift = useCallback(() => {
    partyCounterRef.current = 1;
    const setup = buildShiftSetup({
      levelToRun: levelConfig,
      effConfig: levelConfig,
      sessionToRun: null,
      difficulty: selectedDifficulty,
      effects: upgradeEffects,
      partyFactoryCtx,
      onAssignTracker: (tracker) => {
        shiftTrackerRef.current = tracker;
      },
    });
    rngRef.current = setup.rng;
    floorCtrl.resetFloorSelectionForNewShift();
    ticketCtrl.resetTicketInputState();
    commitFloorState(setup.initialFloorState);
    setDailyTotalParties(setup.totalDailyParties);
    setScore(0);
    setShiftTipsEarned(0);
    setCustomersServed(0);
    setCombo(1);
    setMaxCombo(1);
    setCorrect(0);
    setWrong(0);
    setShiftStatus('PLAYING');
  }, [
    levelConfig,
    selectedDifficulty,
    upgradeEffects,
    partyFactoryCtx,
    floorCtrl.resetFloorSelectionForNewShift,
    ticketCtrl.resetTicketInputState,
    commitFloorState,
  ]);

  useEffect(() => {
    startRealWorld1Shift();
  }, [startRealWorld1Shift]);

  const handleSolvedWiring = useCallback(() => {
    soundFX.playPowerRestore();
    const prev = floorStateRef.current;
    commitFloorState({ ...prev, electricityOutage: false });
    setScore((s) => s + Math.floor(75 / 6));
    setShiftTipsEarned((t) => t + Math.floor((12 * upgradeEffects.tipMultiplier) / 6));
    floorCtrl.setIsWiringModalOpen(false);
  }, [floorCtrl, floorStateRef, commitFloorState, upgradeEffects.tipMultiplier]);

  const expertScore = difficultyProfile.expertScore;
  const isExpertAchieved = score >= expertScore;
  const expertProgressPct = Math.min(100, Math.round((score / Math.max(1, expertScore)) * 100));
  const hasIncomingCustomers =
    floorState.pendingParties.length > 0 || floorState.pendingPhoneCalls > 0;

  const commonFloorProps = {
    worldNumber,
    levelNumber,
    hasMoreCustomers: hasIncomingCustomers,
    slots: floorState.slots,
    waitingQueue: floorState.waitingQueue,
    selectedSlotIndex: floorCtrl.selectedSlotIndex,
    selectedTrayId: floorCtrl.selectedTrayId,
    isDrinkArmed: floorCtrl.isDrinkArmed,
    server: floorState.server,
    chef: floorState.chef,
    passSlots: floorState.passSlots,
    actionChain: floorState.actionChain,
    onSelectReadyTray: floorCtrl.handleSelectReadyTray,
    onClickPassSlot: floorCtrl.handleClickPassSlot,
    onToggleDrinkArmed: () => floorCtrl.setIsDrinkArmed((v) => !v),
    onClickCoolerStation: floorCtrl.handleClickCoolerStation,
    onSeatPartyImmediate: floorCtrl.handleSeatPartyImmediate,
    onClickTable: floorCtrl.handleClickTable,
    onClickFloor: floorCtrl.handleClickFloor,
    onDragServeTray: floorCtrl.handleDragServeTray,
    hasDrinkCooler,
    coolerReady: floorState.coolerReady,
    coolerCooldownProgress: Math.round(
      Math.min(1, Math.max(0, 1 - floorState.coolerCooldownSec / 12)) * 100
    ),
    onGiveDrink: floorCtrl.handleGiveDrink,
    hasPodium,
    podiumReady: floorState.podiumReady,
    podiumCooldownProgress: Math.round(
      Math.min(1, Math.max(0, 1 - floorState.podiumCooldownSec / 25)) * 100
    ),
    podiumActiveSec: floorState.podiumActiveSec,
    onUsePodium: floorCtrl.handleUsePodium,
    hasDessertStand,
    isDessertArmed: floorCtrl.isDessertArmed,
    onToggleDessertArmed: () => floorCtrl.setIsDessertArmed((v) => !v),
    onClickDessertStation: floorCtrl.handleClickDessertStation,
    onGiveDessert: floorCtrl.handleGiveDessert,
    hasTapasStand,
    isTapasArmed: floorCtrl.isTapasArmed,
    onToggleTapasArmed: () => floorCtrl.setIsTapasArmed((v) => !v),
    onClickTapasStation: floorCtrl.handleClickTapasStation,
    onGiveTapas: floorCtrl.handleGiveTapas,
    hasVinylPlayer,
    vinylUsesRemaining: floorState.vinylUsesRemaining,
    vinylActiveSec: floorState.vinylActiveSec,
    vinylCooldownSec: floorState.vinylCooldownSec,
    onUseVinyl: floorCtrl.handleUseVinyl,
    stylistAvailable: floorState.stylistAvailable || showAllStations,
    isStylistArmed: floorCtrl.isStylistArmed,
    onToggleStylistArmed: () => floorCtrl.setIsStylistArmed((v) => !v),
    onAssignStylist: floorCtrl.handleAssignStylist,
    hasElectricityPanel,
    electricityOutage: floorState.electricityOutage,
    onClickElectricityPanel: floorCtrl.handleClickElectricityPanel,
    onPanelAnchorChange: floorCtrl.setPanelAnchor,
    hasPhoneOrders,
    activePhoneCall: floorState.activePhoneCall,
    packagingSlot: floorState.packagingSlot,
    floatingPopups: floorState.floatingPopups,
    smokePuffs: floorState.smokePuffs,
    floorTapRing: floorState.floorTapRing,
    onClickPhone: floorCtrl.handleClickPhone,
    onClickPackagingTable: floorCtrl.handleClickPackagingTable,
    onDragServePackaging: floorCtrl.handleDragServePackaging,
    isMobileLayout: isMobileViewport,
  };

  return (
    <div className="fixed inset-0 w-full h-[100dvh] overflow-hidden bg-[#2b1525] text-[#f5e6d8] select-none">
      {/* Power Outage Overlay & Breaker Wiring Modal (Shifts 5+) */}
      {floorCtrl.isWiringModalOpen && floorState.electricityOutage && shiftStatus === 'PLAYING' && (
        <ElectricityWiringModal
          levelNumber={levelNumber}
          discoveredWordIds={progressSnapshot.discoveredWordIds}
          onSolved={handleSolvedWiring}
          onClose={() => floorCtrl.setIsWiringModalOpen(false)}
        />
      )}

      <PowerOutageOverlay
        active={floorState.electricityOutage && shiftStatus === 'PLAYING'}
        wiringModalOpen={floorCtrl.isWiringModalOpen}
        panelAnchor={floorCtrl.panelAnchor}
      />

      {/* Worlds 1-12 Stage: Hybrid Three.js 3D Room or Pure SVG Diorama Reference */}
      <main className="w-full h-full relative">
        {renderMode === 'THREE_D' ? (
          <World1Hybrid3DFloor
            {...commonFloorProps}
            allowOrbitInspect={allowOrbitInspect}
            resetCameraSignal={resetCamSignal}
            showAllStations={showAllStations}
            peopleMode={peopleMode}
          />
        ) : (
          <DioramaCafeFloor {...commonFloorProps} roomSize="STANDARD" />
        )}
      </main>

      {/* Top-Left (Desktop) / Bottom-Left (Mobile) Sandbox Controls */}
      <div className="fixed bottom-2.5 left-2.5 desktop:top-3 desktop:bottom-auto desktop:left-3 z-20 flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => {
            soundFX.playUiBack();
            onBack();
          }}
          className="px-3 py-1.5 rounded-xl bg-[#3b1c32] hover:bg-[#4e2642] border border-[#6b2d4a] text-[#f5e6d8] font-display font-bold text-xs shadow-[0_3px_0_#1e0c18] active:translate-y-[2px] transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#f7ba55]" />
          <span>Menu</span>
        </button>

        {/* World 1-12 Stepper */}
        <div className="flex items-center gap-0.5 bg-[#2a1223] border border-[#572d4b] rounded-xl p-1">
          <button
            type="button"
            aria-label="Previous World"
            onClick={() => {
              soundFX.playUiClick();
              setWorldNumber((w) => (w <= 1 ? 12 : w - 1));
            }}
            className="p-0.5 rounded-lg text-[#e8d8c0] hover:bg-[#3b1c32] cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="px-1.5 text-[11px] font-display font-extrabold text-[#fde68a] min-w-[30px] text-center">
            W{worldNumber}
          </span>
          <button
            type="button"
            aria-label="Next World"
            onClick={() => {
              soundFX.playUiClick();
              setWorldNumber((w) => (w >= 12 ? 1 : w + 1));
            }}
            className="p-0.5 rounded-lg text-[#e8d8c0] hover:bg-[#3b1c32] cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Intra-World Shift Picker (S1 / S4 / S6 / S10) */}
        <div className="flex items-center gap-1 bg-[#2a1223] border border-[#572d4b] rounded-xl p-1">
          {INTRA_WORLD_SHIFTS.map((offset) => {
            const actualNum = (worldNumber - 1) * 10 + offset;
            return (
              <button
                key={offset}
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setIntraShift(offset);
                }}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-display font-bold cursor-pointer ${
                  intraShift === offset
                    ? 'bg-[#f7ba55] text-[#2a1824]'
                    : 'text-[#e8d8c0] hover:bg-[#3b1c32]'
                }`}
              >
                S{actualNum}
              </button>
            );
          })}
        </div>

        {renderMode === 'THREE_D' && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setAllowOrbitInspect((v) => !v);
              }}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-display font-bold flex items-center gap-1 cursor-pointer ${
                allowOrbitInspect
                  ? 'bg-[#f7ba55] border-[#fde68a] text-[#2a1824]'
                  : 'bg-[#3b1c32] border-[#6b2d4a] text-[#f5e6d8]'
              }`}
            >
              {allowOrbitInspect ? <Eye className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
              <span>{allowOrbitInspect ? 'Orbit' : '1:1'}</span>
            </button>
            {allowOrbitInspect && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setResetCamSignal((n) => n + 1);
                }}
                aria-label="Reset camera"
                className="px-2 py-1.5 rounded-xl bg-[#3b1c32] border border-[#6b2d4a] text-[11px] font-display font-bold text-[#f5e6d8] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setPeopleMode((m) => (m === '2D' ? '3D' : '2D'));
              }}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-display font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                peopleMode === '3D'
                  ? 'bg-[#f472b6] border-[#fbcfe8] text-[#2a1223]'
                  : 'bg-[#3b1c32] border-[#6b2d4a] text-[#f5e6d8]'
              }`}
            >
              <Users className="w-3 h-3" />
              <span>People: {peopleMode}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setShowAllStations((v) => !v);
              }}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-display font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                showAllStations
                  ? 'bg-[#38bdf8] border-[#bae6fd] text-[#0f172a]'
                  : 'bg-[#3b1c32] border-[#6b2d4a] text-[#f5e6d8]'
              }`}
            >
              <LayoutGrid className="w-3 h-3" />
              <span>All Stations</span>
            </button>
          </div>
        )}
      </div>

      {/* Top-Right (Desktop) / Bottom-Right (Mobile) Render Mode A/B Toggle: 3D / SVG */}
      <div className="fixed bottom-2.5 right-2.5 desktop:top-3 desktop:bottom-auto desktop:right-3 z-20">
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            setRenderMode((prev) => (prev === 'THREE_D' ? 'SVG' : 'THREE_D'));
          }}
          className="px-3.5 py-1.5 rounded-xl bg-[#6b2d4a] hover:bg-[#7d3657] border border-[#a14f75] text-[#fffdf7] font-display font-extrabold text-xs shadow-[0_3px_0_#2a1223] active:translate-y-[2px] transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          {renderMode === 'THREE_D' ? (
            <Box className="w-3.5 h-3.5 text-[#fde68a]" />
          ) : (
            <Layers className="w-3.5 h-3.5 text-[#83d6cb]" />
          )}
          <span>Render Mode: {renderMode === 'THREE_D' ? '3D' : 'SVG'}</span>
        </button>
      </div>

      {/* Exact Existing Live Shift HUD */}
      <ShiftHudConsole
        hasIncomingCustomers={hasIncomingCustomers}
        customersServed={customersServed}
        dailyTotalParties={dailyTotalParties}
        angryDepartures={floorState.angryDepartures}
        score={score}
        shiftTipsEarned={shiftTipsEarned}
        combo={combo}
        expertScore={expertScore}
        isExpertAchieved={isExpertAchieved}
        expertProgressPct={expertProgressPct}
        shiftStatus={shiftStatus}
        customSession={null}
        currentLevelNumber={levelNumber}
        selectedDifficulty={selectedDifficulty}
        visualStyle="DIORAMA"
        onToggleVisualStyle={() => {
          soundFX.playUiClick();
          setRenderMode((prev) => (prev === 'THREE_D' ? 'SVG' : 'THREE_D'));
        }}
        onTogglePause={() => {
          soundFX.playUiClick();
          setShiftStatus((s) => (s === 'PLAYING' ? 'PAUSED' : 'PLAYING'));
        }}
      />

      {/* Pause Overlay */}
      {shiftStatus === 'PAUSED' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/55">
          <div className="cozy-slab-plum rounded-3xl p-6 w-[300px] flex flex-col gap-3 items-center text-center">
            <h2 className="font-display font-extrabold text-xl text-[#FFFDF7]">
              Shift {levelNumber} Paused
            </h2>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setShiftStatus('PLAYING');
              }}
              className="w-full py-2.5 rounded-xl bg-gradient-to-b from-[#39A086] to-[#246E5A] text-white font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Resume</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                startRealWorld1Shift();
              }}
              className="w-full py-2.5 rounded-xl bg-[#4e2642] hover:bg-[#5e2f50] text-[#FFFDF7] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restart Shift</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiBack();
                onBack();
              }}
              className="w-full py-2 rounded-xl bg-[#2a1223] hover:bg-[#3b1c32] text-[#e8d8c0] font-display font-bold text-xs cursor-pointer"
            >
              Back to Main Menu
            </button>
          </div>
        </div>
      )}

      {/* Live Order Ticket Drawer */}
      <OrderTicketDrawer
        isMenuOpen={floorCtrl.isMenuOpen}
        isPenaltyLocked={ticketCtrl.isPenaltyLocked}
        activeTicketQuestion={floorCtrl.activeTicketQuestion}
        activeMenuSource={floorCtrl.activeMenuSource}
        activeParty={floorCtrl.activeParty}
        selectedSlotIndex={floorCtrl.selectedSlotIndex}
        activePhoneCall={floorState.activePhoneCall}
        feedbackBanner={ticketCtrl.feedbackBanner}
        score={score}
        tipsBalance={progressSnapshot.tips}
        showCluelessConfirm={ticketCtrl.showCluelessConfirm}
        setShowCluelessConfirm={ticketCtrl.setShowCluelessConfirm}
        discoveredWordIds={progressSnapshot.discoveredWordIds}
        currentShiftNewWordIds={[]}
        suppressedHintWordIds={[]}
        disableInlineHints={false}
        disableEnglishPromptHints={false}
        isAlmanacDrill={false}
        hideNounGenderHints={false}
        shiftHasNewMaterial={false}
        clozeInput={ticketCtrl.clozeInput}
        setClozeInput={ticketCtrl.setClozeInput}
        clozeInputRef={ticketCtrl.clozeInputRef}
        selectedScrambleIndices={ticketCtrl.selectedScrambleIndices}
        setSelectedScrambleIndices={ticketCtrl.setSelectedScrambleIndices}
        activeBlankIdx={ticketCtrl.activeBlankIdx}
        filledBlanks={ticketCtrl.filledBlanks}
        pressedChoiceIdx={ticketCtrl.pressedChoiceIdx}
        onCloseMenu={() => {
          soundFX.playMenuClose();
          floorCtrl.setSelectedSlotIndex(null);
          floorCtrl.setIsPhoneMenuOpen(false);
        }}
        onRevealWrongAnswer={ticketCtrl.handleRevealWrongAnswer}
        onConfirmCluelessReveal={ticketCtrl.handleCluelessReveal}
        onAnswerSubmit={ticketCtrl.handleAnswerSubmit}
        onInsertAccent={ticketCtrl.handleInsertAccent}
        onPlayTileTap={() => soundFX.playUiClick()}
        onOpenShiftGuide={() => {}}
      />
    </div>
  );
};
