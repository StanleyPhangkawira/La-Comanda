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
import {
  buildWaitingPartyEntity,
  PartyFactoryContext,
} from '../../engine/shiftInitialization';
import { createInitialEmptyFloorState } from '../../engine/shiftTicketHelpers';
import { createSeededRng } from '../../engine/tableProgression';
import {
  computeStationCooldownProgress,
  createFloorSimStore,
} from '../floorSimStore';

const testFactoryCtx: PartyFactoryContext = {
  nextPartyNumber: (() => {
    let n = 1;
    return () => n++;
  })(),
  practiceFilter: 'MIXED',
  getDiscoveredWordIds: () => [],
  getWrongQuestions: () => [],
  getShiftTracker: () => null,
};

describe('floorSimStore', () => {
  it('suppresses discrete listeners for 60fps server motion, fractional timers, and particles', () => {
    const base = {
      ...createInitialEmptyFloorState(),
      vinylCooldownSec: 5.5,
      awningCooldownSec: 2.5,
    };
    const store = createFloorSimStore(base);
    const discreteSpy = vi.fn();
    const frameSpy = vi.fn();
    const unsubDiscrete = store.subscribeDiscrete(discreteSpy);
    const unsubFrame = store.subscribeFrame(frameSpy);

    const next = {
      ...base,
      coolerCooldownSec: 8.42,
      podiumCooldownSec: 12.7,
      vinylCooldownSec: 5.1,
      awningCooldownSec: 2.3,
      server: {
        ...base.server,
        x: base.server.x + 14.5,
        y: base.server.y - 6.25,
        facing: 'right' as const,
      },
      smokePuffs: [
        {
          id: 'puff-1',
          x: 420,
          y: 360,
          elapsedSec: 0.12,
          durationSec: 0.8,
          vx: 8,
          vy: -14,
          scale: 1,
        },
      ],
      floatingPopups: [
        {
          id: 'pop-1',
          x: 500,
          y: 300,
          label: '+$12',
          variant: 'CHECKOUT' as const,
          colorId: 'GREEN' as const,
          elapsedSec: 0.15,
          durationSec: 0.9,
        },
      ],
    };

    store.setState(next);

    expect(discreteSpy).not.toHaveBeenCalled();
    expect(frameSpy).toHaveBeenCalledTimes(1);
    expect(store.getState().server.x).toBe(next.server.x);
    expect(store.getDiscreteState()).toBe(base);

    unsubDiscrete();
    unsubFrame();
  });

  it('notifies discrete listeners immediately on table, queue, pass-ready, packaging, and outage transitions', () => {
    const initial = createInitialEmptyFloorState();
    const store = createFloorSimStore(initial);
    const discreteSpy = vi.fn();
    const frameSpy = vi.fn();
    store.subscribeDiscrete(discreteSpy);
    store.subscribeFrame(frameSpy);

    const party = buildWaitingPartyEntity(
      testFactoryCtx,
      { size: 2, weightTier: 3 },
      CAMPAIGN_LEVELS[0],
      null,
      18,
      createSeededRng(42)
    );

    // 1. Table state change
    const withOccupied = {
      ...initial,
      slots: initial.slots.map((s, idx) =>
        idx === 0 ? { ...s, state: 'OCCUPIED' as const } : s
      ),
    };
    store.setState(withOccupied);
    expect(discreteSpy).toHaveBeenCalledTimes(1);

    // 2. Waiting queue change
    const withQueue = {
      ...withOccupied,
      waitingQueue: [party],
    };
    store.setState(withQueue);
    expect(discreteSpy).toHaveBeenCalledTimes(2);

    // 3. Pass slot cook -> ready transition
    const baseTicket = {
      id: 'ticket-1',
      slotIndex: 0,
      tableNumber: 1,
      targetType: 'TABLE' as const,
      partyId: party.id,
      partyNumber: party.partyNumber,
      dishName: 'Paella',
      colorId: 'CORAL' as const,
      archetype: 'REGULAR' as const,
      dishSeed: 1,
      remainingCookSec: 2.0,
      totalCookSec: 3.0,
      ready: false,
      pointsValue: 50,
      tipsValue: 8,
    };
    const withPassCooking = {
      ...withQueue,
      passSlots: [baseTicket, null, null, null],
    };
    store.setState(withPassCooking);
    expect(discreteSpy).toHaveBeenCalledTimes(3);

    // Non-ready cook progress update must NOT trigger discrete listeners
    const withPassProgress = {
      ...withPassCooking,
      passSlots: [{ ...baseTicket, remainingCookSec: 0.8 }, null, null, null],
    };
    store.setState(withPassProgress);
    expect(discreteSpy).toHaveBeenCalledTimes(3);

    // Ready transition MUST trigger discrete listeners
    const withPassReady = {
      ...withPassProgress,
      passSlots: [{ ...baseTicket, remainingCookSec: 0, ready: true }, null, null, null],
    };
    store.setState(withPassReady);
    expect(discreteSpy).toHaveBeenCalledTimes(4);

    // 4. Packaging slot id change
    const withPackaging = {
      ...withPassReady,
      packagingSlot: {
        id: 'pkg-1',
        callerName: 'Lucia',
        dishName: 'Gazpacho',
        colorId: 'GREEN' as const,
        dishSeed: 2,
        timerSec: 1.6,
        totalSec: 1.6,
        payoutAmount: 40,
        tipsAmount: 10,
      },
    };
    store.setState(withPackaging);
    expect(discreteSpy).toHaveBeenCalledTimes(5);

    // 5. Electricity outage toggle
    const withOutage = {
      ...withPackaging,
      electricityOutage: true,
    };
    store.setState(withOutage);
    expect(discreteSpy).toHaveBeenCalledTimes(6);

    // 6. Forced discrete flush
    store.setState(withOutage, true);
    expect(discreteSpy).toHaveBeenCalledTimes(7);
    expect(frameSpy).toHaveBeenCalledTimes(8);
  });

  it('computes station cooldown progress cleanly for edge cases', () => {
    expect(computeStationCooldownProgress(false, false, 5, 18)).toBe(0);
    expect(computeStationCooldownProgress(true, true, 0, 18)).toBe(100);
    expect(computeStationCooldownProgress(true, false, 5, 0)).toBe(100);
    expect(computeStationCooldownProgress(true, false, 9, 18)).toBe(50);
    expect(computeStationCooldownProgress(true, false, 25, 18)).toBe(0);
    expect(computeStationCooldownProgress(true, false, -3, 18)).toBe(100);
  });
});
