import React, { useMemo, useState } from 'react';
import { WORLDS } from '../data/curriculum';
import { getWorldTheme } from '../data/worldThemes';
import { buildInitialTableSlots } from '../engine/tableProgression';
import {
  BistroColor,
  CustomerParty,
  SeatedCustomer,
  TableCapacity,
  TableSlot,
  TicketQuestion,
} from '../types/game';
import { IsometricCafeFloor } from './IsometricCafeFloor';
import {
  Diorama2DThemeId,
  EXPERIMENTAL_2D_THEMES,
} from './diorama2d/diorama2dThemes';
import { soundFX } from '../utils/sound';
import { ArrowLeft, ChevronLeft, ChevronRight, Users, Sparkles, Sliders } from 'lucide-react';

interface WorldViewerViewProps {
  onBack: () => void;
}

type WorldViewerSelection =
  | { kind: 'WORLD'; worldNumber: number }
  | { kind: 'EXPERIMENTAL'; themeId: Diorama2DThemeId };

const VIEWER_ENTRIES: WorldViewerSelection[] = [
  ...WORLDS.map((w) => ({ kind: 'WORLD' as const, worldNumber: w.worldNumber })),
  ...EXPERIMENTAL_2D_THEMES.map((t) => ({
    kind: 'EXPERIMENTAL' as const,
    themeId: t.id as Diorama2DThemeId,
  })),
];

const UPGRADE_STAGES = [
  { id: 1, label: 'x1 Base', desc: 'Starting world furniture & floor' },
  { id: 3, label: 'x3 Rugs', desc: 'Waiting carpet upgraded' },
  { id: 4, label: 'x4 Chairs', desc: 'World tables & unique chair silhouettes' },
  { id: 5, label: 'x5 Walls', desc: 'Framed windows & botanical plants' },
  { id: 6, label: 'x6 Seats', desc: 'Pre-colored seating booths' },
  { id: 7, label: 'x7 Floor', desc: 'Custom flooring & centerpiece rug' },
  { id: 10, label: 'x10 Full', desc: 'Full world + all counter stations' },
] as const;

function makeDemoQuestion(id: string): TicketQuestion {
  return {
    id,
    stepId: 1,
    stepTitle: 'Viewer Preview',
    inputMode: 'FOUR_CHOICE',
    tableLabel: 'Table',
    dishName: 'Paella',
    englishPrompt: 'Two coffees with milk',
    spanishPrompt: 'Dos cafés con leche',
    choices: ['Dos cafés con leche'],
    correctAnswer: 'Dos cafés con leche',
    explanation: 'Preview ticket',
  };
}

function makeDemoSeatedCustomers(
  partyId: string,
  count: number,
  colorId: BistroColor,
  seedOffset: number
): SeatedCustomer[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `${partyId}-c-${idx}`,
    name: `Guest ${idx + 1}`,
    avatarVariant: (seedOffset + idx) % 5,
    archetype: idx === 0 && seedOffset % 4 === 1 ? 'COUPLE' : 'REGULAR',
    colorId,
  }));
}

export const WorldViewerView: React.FC<WorldViewerViewProps> = ({ onBack }) => {
  const [selectionIdx, setSelectionIdx] = useState<number>(0);
  const [stageInWorld, setStageInWorld] = useState<number>(7);
  const [stylistDecorated, setStylistDecorated] = useState<boolean>(false);
  const [showDemoGuests, setShowDemoGuests] = useState<boolean>(true);
  const [showAllStations, setShowAllStations] = useState<boolean>(true);
  const [controlsCollapsed, setControlsCollapsed] = useState<boolean>(false);

  const selection = VIEWER_ENTRIES[selectionIdx] || VIEWER_ENTRIES[0];
  const isExperimental = selection.kind === 'EXPERIMENTAL';
  const activeExpTheme = isExperimental
    ? EXPERIMENTAL_2D_THEMES.find((t) => t.id === selection.themeId) || EXPERIMENTAL_2D_THEMES[0]
    : null;
  const worldNumber = selection.kind === 'WORLD' ? selection.worldNumber : 0;
  const levelNumber =
    selection.kind === 'WORLD'
      ? (selection.worldNumber - 1) * 10 + stageInWorld
      : 60 + stageInWorld;
  const worldMeta =
    selection.kind === 'WORLD'
      ? WORLDS.find((w) => w.worldNumber === selection.worldNumber) || WORLDS[0]
      : null;
  const worldTheme = activeExpTheme ? activeExpTheme.worldTheme : getWorldTheme(worldNumber);

  const { slots, waitingQueue } = useMemo(() => {
    const capacities: TableCapacity[] =
      stageInWorld >= 7 || worldNumber >= 6 || isExperimental
        ? [2, 4, 2, 6, 4, 6]
        : stageInWorld >= 4
        ? [2, 4, 2, 4, 2, 4]
        : [2, 2, 4, 4];
    const baseSlots = buildInitialTableSlots(capacities, { levelNumber });

    const demoParties: Array<{ colorId: BistroColor; size: number; eating: boolean }> = [
      { colorId: 'CORAL', size: 2, eating: false },
      { colorId: 'TEAL', size: 4, eating: true },
      { colorId: 'GOLD', size: 2, eating: false },
      { colorId: 'GREEN', size: 4, eating: true },
      { colorId: 'PLUM', size: 4, eating: false },
      { colorId: 'TEAL', size: 6, eating: true },
    ];

    const populatedSlots: TableSlot[] = baseSlots.map((slot, idx) => {
      const cap = slot.capacity;
      if (!showDemoGuests) {
        return {
          ...slot,
          isDecorated: stylistDecorated,
        };
      }
      const demo = demoParties[idx % demoParties.length];
      const count = Math.min(cap, demo.size);
      const partyId = `viewer-party-${idx}`;
      const customers = makeDemoSeatedCustomers(partyId, count, demo.colorId, idx * 2);
      const seatedSlots: Array<SeatedCustomer | null> = Array.from(
        { length: cap },
        (_, sIdx) => (sIdx < customers.length ? customers[sIdx] : null)
      );

      const party: CustomerParty = {
        id: partyId,
        partyNumber: idx + 1,
        size: count,
        archetype: 'REGULAR',
        colorId: demo.colorId,
        weightTier: 1,
        question: makeDemoQuestion(`v-q-${idx}`),
        orderStatus: demo.eating ? 'SERVED' : 'WAITING_ORDER',
        photoPending: false,
        photoCompleted: false,
        photoCooldownSec: 0,
        hadWrongAnswer: false,
        wantsDessert: idx === 1,
        dessertServed: false,
        wantsTapas: idx === 3,
        tapasServed: false,
        phase: demo.eating ? 'EATING' : 'READY_TO_ORDER',
        phaseTimerSec: demo.eating ? 4.2 : 0,
        phaseTotalSec: 7,
        hearts: 4,
        maxHearts: 4,
        secondsUntilHeartLoss: 99,
        customers,
        seatedSlots,
      };
      return {
        ...slot,
        state: 'OCCUPIED',
        party,
        isDecorated: stylistDecorated,
      };
    });

    const demoQueue: CustomerParty[] = showDemoGuests
      ? [
          {
            id: 'viewer-q-1',
            partyNumber: 91,
            size: 2,
            archetype: 'REGULAR',
            colorId: 'GOLD',
            weightTier: 1,
            question: makeDemoQuestion('v-q-wait-1'),
            orderStatus: 'WAITING_ORDER',
            photoPending: false,
            photoCompleted: false,
            photoCooldownSec: 0,
            hadWrongAnswer: false,
            phase: 'WAITING_IN_LINE',
            phaseTimerSec: 0,
            hearts: 4,
            maxHearts: 4,
            secondsUntilHeartLoss: 99,
            customers: makeDemoSeatedCustomers('viewer-q-1', 2, 'GOLD', 1),
          },
          {
            id: 'viewer-q-2',
            partyNumber: 92,
            size: 4,
            archetype: 'REGULAR',
            colorId: 'GREEN',
            weightTier: 3,
            question: makeDemoQuestion('v-q-wait-2'),
            orderStatus: 'WAITING_ORDER',
            photoPending: false,
            photoCompleted: false,
            photoCooldownSec: 0,
            hadWrongAnswer: false,
            phase: 'WAITING_IN_LINE',
            phaseTimerSec: 0,
            hearts: 3,
            maxHearts: 4,
            secondsUntilHeartLoss: 99,
            customers: makeDemoSeatedCustomers('viewer-q-2', 4, 'GREEN', 3),
          },
        ]
      : [];

    return { slots: populatedSlots, waitingQueue: demoQueue };
  }, [stageInWorld, stylistDecorated, showDemoGuests, worldNumber, isExperimental, levelNumber]);

  const noop = () => {};

  return (
    <div
      className="fixed inset-0 w-full h-[100dvh] overflow-hidden flex flex-col select-none"
      style={{ backgroundColor: worldTheme.stageBg }}
    >
      {/* Top Floating Inspection Header */}
      <header className="relative z-20 px-3 py-2 sm:px-5 sm:py-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiBack();
              onBack();
            }}
            className="px-3 py-2 rounded-xl bg-[#2A1824] text-[#FDE68A] border border-[#5E3E4D] font-display font-bold text-xs shadow-lg hover:bg-[#3A2232] active:translate-y-[1px] flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Menu</span>
          </button>

          <div className="px-3 py-1.5 rounded-xl bg-[#2A1824]/95 border border-[#5E3E4D] shadow-lg flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full border border-white/40 shrink-0"
              style={{ backgroundColor: worldTheme.floorBase }}
            />
            <div className="leading-tight">
              <div className="text-[11px] font-mono font-bold text-[#F7BA55]">
                {activeExpTheme
                  ? `2D WORLD VIEWER · EXP / Stage ${stageInWorld}`
                  : `2D WORLD VIEWER · W${worldNumber} / Lv.${levelNumber}`}
              </div>
              <div className="text-xs font-display font-bold text-[#FFFDF7] truncate max-w-[180px] sm:max-w-none">
                {activeExpTheme
                  ? `${activeExpTheme.name} · ${activeExpTheme.tag}`
                  : worldMeta?.title}
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            setControlsCollapsed((v) => !v);
          }}
          className="pointer-events-auto px-3 py-2 rounded-xl bg-[#2A1824] text-[#FFFDF7] border border-[#5E3E4D] font-display font-bold text-xs shadow-lg hover:bg-[#3A2232] flex items-center gap-1.5 cursor-pointer"
        >
          <Sliders className="w-3.5 h-3.5 text-[#F7BA55]" />
          <span>{controlsCollapsed ? 'Controls' : 'Hide Controls'}</span>
        </button>
      </header>

      {/* Live IsometricCafeFloor Stage */}
      <main className="flex-1 min-h-0 relative flex items-center justify-center overflow-hidden">
        <IsometricCafeFloor
          worldNumber={worldNumber}
          overrideWorldTheme={activeExpTheme?.worldTheme}
          levelNumber={levelNumber}
          hasMoreCustomers={showDemoGuests}
          slots={slots}
          waitingQueue={waitingQueue}
          selectedSlotIndex={null}
          selectedTrayId={null}
          isDrinkArmed={false}
          server={{
            x: 615,
            y: 445,
            facing: 'right',
            direction: 'down',
            heldTrays: [],
            carryingDrink: false,
            carryingDessert: false,
            carryingTapas: false,
            activeTask: null,
            waypoints: [],
            taskWaitSec: 0,
            taskQueue: [],
            cameraFlashSec: 0,
          }}
          chef={{
            state: 'IDLE',
            x: 1270,
            y: 205,
            direction: 'left',
            dishName: null,
            bellGlowSec: 0,
            activeOrder: null,
            carryingOrder: null,
            targetPassSlot: null,
            orderQueue: [],
          }}
          passSlots={[null, null, null, null]}
          actionChain={{ type: null, count: 0, visibleSec: 0 }}
          onSelectReadyTray={noop}
          onToggleDrinkArmed={noop}
          onSeatPartyImmediate={noop}
          onClickTable={noop}
          onDragServeTray={noop}
          hasDrinkCooler={showAllStations}
          coolerReady={true}
          coolerCooldownProgress={100}
          onGiveDrink={noop}
          hasPodium={showAllStations}
          podiumReady={true}
          podiumCooldownProgress={100}
          hasDessertStand={showAllStations}
          hasTapasStand={showAllStations}
          hasVinylPlayer={showAllStations}
          vinylUsesRemaining={2}
          stylistAvailable={showAllStations}
          hasElectricityPanel={showAllStations}
          electricityOutage={false}
          hasPhoneOrders={showAllStations}
          activePhoneCall={null}
          packagingSlot={null}
          floatingPopups={[]}
          smokePuffs={[]}
          floorTapRing={null}
        />
      </main>

      {/* Bottom Floating Inspector Dock */}
      {!controlsCollapsed && (
        <footer className="relative z-20 px-3 pb-3 sm:px-5 sm:pb-4 flex justify-center pointer-events-none">
          <div className="pointer-events-auto max-w-[980px] w-full rounded-2xl bg-[#22121D]/95 border border-[#5E3E4D] shadow-2xl p-2.5 sm:p-3 space-y-2 text-[#FFFDF7]">
            {/* World + Experimental Theme Selector Strip */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setSelectionIdx((idx) => (idx <= 0 ? VIEWER_ENTRIES.length - 1 : idx - 1));
                }}
                aria-label="Previous theme"
                className="w-8 h-8 rounded-lg bg-[#3A2232] hover:bg-[#4B2C40] text-[#FDE68A] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex-1 flex items-center gap-1 overflow-x-auto bistro-scroll-none">
                {WORLDS.map((w, idx) => {
                  const theme = getWorldTheme(w.worldNumber);
                  const active = selectionIdx === idx;
                  return (
                    <button
                      key={w.worldNumber}
                      type="button"
                      onClick={() => {
                        soundFX.playUiNode();
                        setSelectionIdx(idx);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg font-mono font-bold text-xs shrink-0 flex items-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? 'bg-[#F7BA55] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                          : 'bg-[#361E2D] text-[#E8D8C0] hover:bg-[#48293D]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                        style={{ backgroundColor: theme.floorBase }}
                      />
                      <span>W{w.worldNumber}</span>
                    </button>
                  );
                })}

                <div className="w-px h-5 bg-[#5E3E4D] mx-1 shrink-0" />

                {EXPERIMENTAL_2D_THEMES.map((exp, expIdx) => {
                  const targetIdx = WORLDS.length + expIdx;
                  const active = selectionIdx === targetIdx;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => {
                        soundFX.playUiNode();
                        setSelectionIdx(targetIdx);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg font-display font-bold text-xs shrink-0 flex items-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? 'bg-[#38BDF8] text-[#0F172A] shadow-[0_2px_0_#0284C7]'
                          : 'bg-[#2C1A33] text-[#E0F2FE] hover:bg-[#3F254A]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                        style={{ backgroundColor: exp.worldTheme.floorBase }}
                      />
                      <span>{exp.name}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setSelectionIdx((idx) => (idx >= VIEWER_ENTRIES.length - 1 ? 0 : idx + 1));
                }}
                aria-label="Next theme"
                className="w-8 h-8 rounded-lg bg-[#3A2232] hover:bg-[#4B2C40] text-[#FDE68A] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Upgrade Tier & Toggle Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 overflow-x-auto bistro-scroll-none">
                {UPGRADE_STAGES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    title={st.desc}
                    onClick={() => {
                      soundFX.playUiClick();
                      setStageInWorld(st.id);
                    }}
                    className={`px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 transition-all cursor-pointer ${
                      stageInWorld === st.id
                        ? 'bg-[#2E856E] text-white'
                        : 'bg-[#361E2D] text-[#D7C4AB] hover:bg-[#48293D]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setStylistDecorated((v) => !v);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-display font-bold text-[11px] flex items-center gap-1 cursor-pointer ${
                    stylistDecorated
                      ? 'bg-[#D946EF] text-white'
                      : 'bg-[#361E2D] text-[#D7C4AB] hover:bg-[#48293D]'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Stylist</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setShowDemoGuests((v) => !v);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-display font-bold text-[11px] flex items-center gap-1 cursor-pointer ${
                    showDemoGuests
                      ? 'bg-[#38BDF8] text-[#0F172A]'
                      : 'bg-[#361E2D] text-[#D7C4AB] hover:bg-[#48293D]'
                  }`}
                >
                  <Users className="w-3 h-3" />
                  <span>Guests</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setShowAllStations((v) => !v);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-display font-bold text-[11px] cursor-pointer ${
                    showAllStations
                      ? 'bg-[#F7BA55] text-[#2A1824]'
                      : 'bg-[#361E2D] text-[#D7C4AB] hover:bg-[#48293D]'
                  }`}
                >
                  Stations
                </button>
              </div>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};
