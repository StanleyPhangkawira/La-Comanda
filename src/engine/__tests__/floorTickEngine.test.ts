import { describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/sound', () => ({
  soundFX: new Proxy(
    {},
    {
      get: () => () => {},
    }
  ),
}));

import { CAMPAIGN_LEVELS } from '../../data/curriculum';
import { getUpgradeEffects, DEFAULT_UPGRADES } from '../../utils/progressStorage';
import { createInitialEmptyFloorState } from '../shiftTicketHelpers';
import { stepFloorTick, FloorTickInput } from '../floorTickEngine';
import { createSeededRng } from '../tableProgression';
import {
  buildIncomingPhoneCallEntity,
  buildWaitingPartyEntity,
  PartyFactoryContext,
} from '../shiftInitialization';
import { PendingPartySpec, STARTING_PERIOD_SECONDS } from '../floorSimHelpers';
import { CustomPracticeSession, LevelConfig } from '../../types/game';

const factoryCtx: PartyFactoryContext = {
  nextPartyNumber: (() => {
    let n = 1;
    return () => n++;
  })(),
  practiceFilter: 'MIXED',
  getDiscoveredWordIds: () => [],
  getWrongQuestions: () => [],
  getShiftTracker: () => null,
};

function makeBaseInput(overrides: Partial<FloorTickInput> = {}): FloorTickInput {
  const rng = createSeededRng(101);
  const level = CAMPAIGN_LEVELS[0];
  const upgradeEffects = getUpgradeEffects(DEFAULT_UPGRADES);
  const prev = createInitialEmptyFloorState();
  return {
    roomSize: 'STANDARD',
    prev,
    dt: 0.016,
    menuOpenNow: false,
    isPhoneMenuOpenNow: false,
    selectedSlotIndexNow: null,
    wiringModalNow: false,
    isMobileViewportNow: false,
    compactTableFront: true,
    infinitePatience: false,
    activeHeartIntervalSec: 18,
    hasDrinkCooler: false,
    hasPodium: false,
    hasDessertStand: false,
    hasTapasStand: false,
    hasVinylPlayer: false,
    hasElectricityPanel: false,
    hasPhoneOrders: false,
    upgradeEffects,
    effectiveLevelConfig: level,
    customSession: null,
    selectedDifficulty: 1,
    spawnIntervalMs: 5200,
    rng,
    createWaitingParty: (
      spec: PendingPartySpec,
      lvl: LevelConfig,
      sess: CustomPracticeSession | null,
      heartSec: number,
      r: () => number
    ) => buildWaitingPartyEntity(factoryCtx, spec, lvl, sess, heartSec, r),
    createIncomingPhoneCall: (lvl: LevelConfig, heartSec: number, r: () => number) =>
      buildIncomingPhoneCallEntity(factoryCtx, lvl, heartSec, r),
    ...overrides,
  };
}

describe('floorTickEngine', () => {
  it('counts down startingPeriodSec and spawns the first waiting party when it ends', () => {
    const initial = createInitialEmptyFloorState();
    initial.startingPeriodSec = STARTING_PERIOD_SECONDS;
    initial.pendingParties = [{ size: 2, weightTier: 3 }];

    let state = initial;
    for (let i = 0; i < 95; i++) {
      const out = stepFloorTick(makeBaseInput({ prev: state, dt: 1 / 30 }));
      state = out.nextFloor;
    }

    expect(state.startingPeriodSec).toBe(0);
    expect(state.waitingQueue).toHaveLength(1);
    expect(state.pendingParties).toHaveLength(0);
  });

  it('moves the server along waypoints and drains waiting patience until angry departure', () => {
    const rng = createSeededRng(55);
    const party = buildWaitingPartyEntity(
      factoryCtx,
      { size: 2, weightTier: 3 },
      CAMPAIGN_LEVELS[0],
      null,
      1.0,
      rng
    );
    party.hearts = 1;
    party.secondsUntilHeartLoss = 0.25;

    const initial = createInitialEmptyFloorState();
    initial.waitingQueue = [party];
    initial.server = {
      ...initial.server,
      x: 400,
      y: 400,
      waypoints: [{ x: 600, y: 400 }],
      activeTask: { type: 'MOVE_TO', x: 600, y: 400 },
    };

    let state = initial;
    for (let i = 0; i < 20; i++) {
      const out = stepFloorTick(
        makeBaseInput({ prev: state, dt: 0.02, activeHeartIntervalSec: 1.0 })
      );
      state = out.nextFloor;
    }

    expect(state.server.x).toBeGreaterThan(400);
    expect(state.waitingQueue).toHaveLength(0);
    expect(state.angryDepartures).toBe(1);
  });

  it('cooks chef activeOrder and delivers it to passSlots', () => {
    const initial = createInitialEmptyFloorState();
    initial.chef = {
      ...initial.chef,
      state: 'COOKING',
      activeOrder: {
        id: 'ticket-1',
        slotIndex: 0,
        tableNumber: 1,
        partyId: 'party-1',
        partyNumber: 1,
        dishName: 'Paella',
        colorId: 'CORAL',
        archetype: 'REGULAR',
        dishSeed: 1,
        totalCookSec: 1.0,
        remainingCookSec: 0.2,
        ready: false,
        pointsValue: 50,
        tipsValue: 10,
      },
    };

    let state = initial;
    for (let i = 0; i < 60; i++) {
      const out = stepFloorTick(makeBaseInput({ prev: state, dt: 0.03 }));
      state = out.nextFloor;
    }

    expect(state.passSlots.some((t) => t?.id === 'ticket-1')).toBe(true);
  });

  it('triggers electricity outage when party threshold and delay expire and freezes device timers', () => {
    const initial = createInitialEmptyFloorState();
    initial.totalTableParties = 4;
    initial.pendingParties = [{ size: 2, weightTier: 3 }];
    initial.electricityTriggerParty = 1;
    initial.electricityTriggerDelaySec = 0.1;
    initial.coolerReady = false;
    initial.coolerCooldownSec = 10;

    const out1 = stepFloorTick(
      makeBaseInput({
        prev: initial,
        dt: 0.2,
        hasElectricityPanel: true,
      })
    );
    expect(out1.outageJustStarted).toBe(true);
    expect(out1.nextFloor.electricityOutage).toBe(true);

    const out2 = stepFloorTick(
      makeBaseInput({
        prev: out1.nextFloor,
        dt: 1.0,
        hasElectricityPanel: true,
        hasDrinkCooler: true,
      })
    );
    // Outage freezes active device cooldowns and shift elapsed timer
    expect(out2.nextFloor.coolerCooldownSec).toBe(10);
    expect(out2.nextFloor.elapsedShiftSec).toBe(out1.nextFloor.elapsedShiftSec);
  });

  it('produces identical state snapshots across deterministic 10-second sub-stepped replays', () => {
    const runReplay = () => {
      const rng = createSeededRng(999);
      let state = createInitialEmptyFloorState();
      state.startingPeriodSec = 1.0;
      state.pendingParties = [
        { size: 2, weightTier: 3 },
        { size: 4, weightTier: 3 },
      ];
      for (let i = 0; i < 300; i++) {
        const out = stepFloorTick(
          makeBaseInput({
            prev: state,
            dt: 1 / 30,
            rng,
            hasDrinkCooler: true,
            hasPodium: true,
          })
        );
        state = out.nextFloor;
      }
      return state;
    };

    const a = runReplay();
    const b = runReplay();
    expect(a.elapsedShiftSec).toBeCloseTo(b.elapsedShiftSec);
    expect(a.waitingQueue.length).toBe(b.waitingQueue.length);
    expect(a.server).toEqual(b.server);
    expect(a.angryDepartures).toBe(b.angryDepartures);
  });
});
