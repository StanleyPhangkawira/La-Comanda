import { describe, expect, it } from 'vitest';
import { getShiftNumber } from '../../data/curriculum/worldScale';
import { createSeededRng } from '../tableProgression';
import {
  buildWorldExclusiveTableSlots,
  computeWorldSeatingDrainMultiplier,
  computeWorldSeatingTipMultiplier,
  evaluateWorldSeatingArrivalBonus,
  getCampaignRoomSizeForLevel,
  getSeatOffsetsForTableSlot,
  getStationUnlocksForLevel,
  getTableVisualDims,
  getWorldPatioDividerObstacles,
  hasCounterBarForLevel,
  hasCriticForLevel,
  hasIndoorPatioForLevel,
  hasPlushBoothsForLevel,
  hasScenicSeatsForLevel,
  hasStylistForLevel,
  stepPatioWeatherAndAwning,
  WORLD11_AWNING_COOLDOWN_SEC,
} from '../worldMechanics';
import { CustomerParty, TableSlot, TicketQuestion } from '../../types/game';

const dummyQuestion: TicketQuestion = {
  id: 'q-dummy',
  stepId: 1,
  stepTitle: 'Test',
  inputMode: 'FOUR_CHOICE',
  tableLabel: 'MESA 01',
  dishName: 'Café',
  englishPrompt: 'the coffee',
  spanishPrompt: 'Quiero ____ café.',
  choices: ['el', 'la', 'los', 'las'],
  correctAnswer: 'el',
  explanation: 'Masculine noun.',
};

function makeParty(overrides: Partial<CustomerParty> = {}): CustomerParty {
  return {
    id: 'p-1',
    partyNumber: 1,
    size: 2,
    archetype: 'REGULAR',
    colorId: 'CORAL',
    weightTier: 3,
    orderStatus: 'WAITING_ORDER',
    photoPending: false,
    photoCompleted: false,
    photoCooldownSec: 0,
    hadWrongAnswer: false,
    phaseTimerSec: 0,
    customers: [
      { id: 'c-1', name: 'Ana', avatarVariant: 1, archetype: 'REGULAR', genderHint: 'woman', colorId: 'CORAL' },
      { id: 'c-2', name: 'Luis', avatarVariant: 2, archetype: 'REGULAR', genderHint: 'man', colorId: 'CORAL' },
    ],
    hearts: 5,
    maxHearts: 5,
    secondsUntilHeartLoss: 18,
    phase: 'READY_TO_ORDER',
    question: dummyQuestion,
    ...overrides,
  };
}

function makeSlot(overrides: Partial<TableSlot> = {}): TableSlot {
  return {
    slotIndex: 0,
    tableNumber: 1,
    capacity: 4,
    seatColors: [null, null, null, null],
    seatStreaks: [0, 0, 0, 0],
    x: 400,
    y: 350,
    state: 'EMPTY',
    party: null,
    ...overrides,
  };
}

describe('worldMechanics', () => {
  it('activates world-exclusive features strictly on their 32-level world shift ranges', () => {
    expect(hasCounterBarForLevel(getShiftNumber(9, 1))).toBe(false);
    expect(hasCounterBarForLevel(getShiftNumber(9, 2))).toBe(true);
    expect(hasCounterBarForLevel(getShiftNumber(9, 32))).toBe(true);
    expect(hasCounterBarForLevel(getShiftNumber(10, 1))).toBe(false);
    expect(hasCounterBarForLevel(getShiftNumber(9, 12), true)).toBe(false);

    expect(hasScenicSeatsForLevel(getShiftNumber(11, 1))).toBe(false);
    expect(hasScenicSeatsForLevel(getShiftNumber(11, 2))).toBe(true);
    expect(hasScenicSeatsForLevel(getShiftNumber(11, 32))).toBe(true);
    expect(hasIndoorPatioForLevel(getShiftNumber(11, 2))).toBe(false);
    expect(hasIndoorPatioForLevel(getShiftNumber(11, 3))).toBe(true);
    expect(hasIndoorPatioForLevel(getShiftNumber(11, 32))).toBe(true);
    expect(hasIndoorPatioForLevel(getShiftNumber(12, 1))).toBe(false);

    expect(hasPlushBoothsForLevel(getShiftNumber(12, 1))).toBe(false);
    expect(hasPlushBoothsForLevel(getShiftNumber(12, 2))).toBe(true);
    expect(hasPlushBoothsForLevel(getShiftNumber(12, 32))).toBe(true);
  });

  it('unlocks stations, Critic, and Stylist on their 32-level world milestones', () => {
    expect(getStationUnlocksForLevel(getShiftNumber(2, 4)).hasElectricityPanel).toBe(false);
    expect(getStationUnlocksForLevel(getShiftNumber(2, 5)).hasElectricityPanel).toBe(true);

    expect(getStationUnlocksForLevel(getShiftNumber(2, 8)).hasPhoneOrders).toBe(false);
    expect(getStationUnlocksForLevel(getShiftNumber(2, 9)).hasPhoneOrders).toBe(true);

    expect(getStationUnlocksForLevel(getShiftNumber(1, 16)).hasDrinkCooler).toBe(false);
    expect(getStationUnlocksForLevel(getShiftNumber(1, 1), false, true).hasDrinkCooler).toBe(true);
    expect(getStationUnlocksForLevel(getShiftNumber(2, 1)).hasDrinkCooler).toBe(true);

    expect(getStationUnlocksForLevel(getShiftNumber(3, 5)).hasPodium).toBe(false);
    expect(getStationUnlocksForLevel(getShiftNumber(3, 6)).hasPodium).toBe(true);

    expect(getStationUnlocksForLevel(getShiftNumber(4, 8)).hasVinylPlayer).toBe(false);
    expect(getStationUnlocksForLevel(getShiftNumber(4, 9)).hasVinylPlayer).toBe(true);

    expect(getStationUnlocksForLevel(getShiftNumber(4, 16)).hasDessertStand).toBe(false);
    expect(getStationUnlocksForLevel(getShiftNumber(5, 1)).hasDessertStand).toBe(true);

    expect(getStationUnlocksForLevel(getShiftNumber(6, 12)).hasTapasStand).toBe(false);
    expect(getStationUnlocksForLevel(getShiftNumber(6, 13)).hasTapasStand).toBe(true);

    expect(getStationUnlocksForLevel(getShiftNumber(12, 32), true).hasTapasStand).toBe(false);

    expect(hasCriticForLevel(getShiftNumber(2, 5))).toBe(false);
    expect(hasCriticForLevel(getShiftNumber(2, 6))).toBe(true);
    expect(hasCriticForLevel(getShiftNumber(2, 6), true)).toBe(false);

    expect(hasStylistForLevel(getShiftNumber(6, 16))).toBe(false);
    expect(hasStylistForLevel(getShiftNumber(7, 1))).toBe(true);
    expect(hasStylistForLevel(getShiftNumber(7, 1), true)).toBe(false);
  });

  it('selects EXPANDED room size for Counter Bar, Indoor Patio, and Plush Booth shifts', () => {
    expect(getCampaignRoomSizeForLevel(1)).toBe('STANDARD');
    expect(getCampaignRoomSizeForLevel(getShiftNumber(9, 2))).toBe('EXPANDED');
    expect(getCampaignRoomSizeForLevel(getShiftNumber(11, 2))).toBe('STANDARD');
    expect(getCampaignRoomSizeForLevel(getShiftNumber(11, 3))).toBe('EXPANDED');
    expect(getCampaignRoomSizeForLevel(getShiftNumber(12, 2))).toBe('EXPANDED');
    expect(getCampaignRoomSizeForLevel(getShiftNumber(12, 2), true)).toBe('STANDARD');
  });

  it('returns patio divider obstacles only when indoor patio is active', () => {
    expect(getWorldPatioDividerObstacles(false)).toHaveLength(0);
    const dividers = getWorldPatioDividerObstacles(true);
    expect(dividers.length).toBeGreaterThanOrEqual(4);
    expect(dividers[0].top).toBeLessThan(dividers[0].bottom);
  });

  it('computes accurate visual dims and seat offsets across table variants', () => {
    expect(getTableVisualDims({ capacity: 2 })).toEqual({ tw: 130, th: 76 });
    expect(getTableVisualDims({ capacity: 4 })).toEqual({ tw: 148, th: 116 });
    expect(getTableVisualDims({ capacity: 6 })).toEqual({ tw: 152, th: 136 });
    expect(getTableVisualDims({ capacity: 6, tableVariant: 'COUNTER_BAR' }).th).toBe(52);

    expect(getSeatOffsetsForTableSlot({ capacity: 4, tableVariant: 'STANDARD', party: null })).toHaveLength(4);
    expect(getSeatOffsetsForTableSlot({ capacity: 6, tableVariant: 'PLUSH_BOOTH', party: null })).toHaveLength(6);
    expect(
      getSeatOffsetsForTableSlot({ capacity: 6, tableVariant: 'COUNTER_BAR', barSpan: 3, party: null })
    ).toHaveLength(3);
  });

  it('applies seating patience, tip, and arrival bonuses for Booth, Scenic, and Patio weather', () => {
    const boothSlot = makeSlot({ tableVariant: 'PLUSH_BOOTH', seatZone: 'INDOOR' });
    const patioSlot = makeSlot({ seatZone: 'PATIO', isScenic: true });
    const tourist = makeParty({ archetype: 'TOURIST' });
    const nerd = makeParty({ archetype: 'NERD' });

    expect(
      computeWorldSeatingDrainMultiplier(boothSlot, tourist, 'CLEAR', 0)
    ).toBeCloseTo(0.7);
    expect(
      computeWorldSeatingDrainMultiplier(patioSlot, tourist, 'RAIN', 0)
    ).toBeCloseTo(1.45);
    expect(
      computeWorldSeatingDrainMultiplier(patioSlot, tourist, 'RAIN', 5)
    ).toBeCloseTo(1.0);
    expect(
      computeWorldSeatingDrainMultiplier(boothSlot, nerd, 'CLEAR', 0)
    ).toBeCloseTo(0.7 * 0.85);

    expect(computeWorldSeatingTipMultiplier(boothSlot, tourist, 'CLEAR')).toBeCloseTo(1.2);
    expect(computeWorldSeatingTipMultiplier(patioSlot, tourist, 'SUNBURST')).toBeCloseTo(
      1.18 * 1.25
    );

    const arrival = evaluateWorldSeatingArrivalBonus(patioSlot, tourist);
    expect(arrival).toEqual({ bonusHearts: 1, skipTouristPhoto: true, scenicSparkle: true });
  });

  it('steps patio weather and awning cooldown cleanly', () => {
    const rng = createSeededRng(42);
    const inactive = stepPatioWeatherAndAwning(
      {
        hasIndoorPatio: false,
        patioWeather: 'RAIN',
        patioWeatherTimerSec: 1,
        awningExtendedSec: 5,
        awningCooldownSec: 2,
      },
      1,
      rng
    );
    expect(inactive.patioWeather).toBe('CLEAR');
    expect(inactive.awningExtendedSec).toBe(0);

    const expiredAwning = stepPatioWeatherAndAwning(
      {
        hasIndoorPatio: true,
        patioWeather: 'CLEAR',
        patioWeatherTimerSec: 5,
        awningExtendedSec: 0.5,
        awningCooldownSec: 0,
      },
      1.0,
      rng
    );
    expect(expiredAwning.awningExtendedSec).toBe(0);
    expect(expiredAwning.awningCooldownSec).toBe(WORLD11_AWNING_COOLDOWN_SEC);

    const rainShift = stepPatioWeatherAndAwning(
      {
        hasIndoorPatio: true,
        patioWeather: 'SUNBURST',
        patioWeatherTimerSec: 0.2,
        awningExtendedSec: 0,
        awningCooldownSec: 3,
      },
      0.5,
      rng
    );
    expect(rainShift.patioWeather).toBe('RAIN');
    expect(rainShift.rainJustStarted).toBe(true);
    expect(rainShift.awningCooldownSec).toBeCloseTo(2.5);
  });

  it('builds deterministic world-exclusive layouts for W9, W11, and W12 across Acts 1–4 and null otherwise', () => {
    const palette = ['CORAL', 'TEAL', 'GOLD', 'PLUM'] as const;
    expect(buildWorldExclusiveTableSlots(1, createSeededRng(1), [...palette])).toBeNull();
    expect(
      buildWorldExclusiveTableSlots(getShiftNumber(9, 1), createSeededRng(9), [...palette])
    ).toBeNull();

    const w9Early = buildWorldExclusiveTableSlots(
      getShiftNumber(9, 2),
      createSeededRng(9),
      [...palette]
    );
    const w9Late = buildWorldExclusiveTableSlots(
      getShiftNumber(9, 25),
      createSeededRng(9),
      [...palette]
    );
    expect(w9Early).not.toBeNull();
    expect(w9Late).not.toBeNull();
    expect(w9Early!.filter((s) => s.tableVariant === 'COUNTER_BAR')).toHaveLength(6);
    expect(w9Late!.length).toBeGreaterThan(w9Early!.length);

    const w11 = buildWorldExclusiveTableSlots(
      getShiftNumber(11, 10),
      createSeededRng(11),
      [...palette]
    );
    expect(w11).not.toBeNull();
    expect(w11!.some((s) => s.seatZone === 'PATIO' && s.isScenic)).toBe(true);
    expect(w11!.some((s) => s.seatZone === 'INDOOR')).toBe(true);

    const w12Act2 = buildWorldExclusiveTableSlots(
      getShiftNumber(12, 16),
      createSeededRng(12),
      [...palette]
    );
    const w12Act3 = buildWorldExclusiveTableSlots(
      getShiftNumber(12, 17),
      createSeededRng(12),
      [...palette]
    );
    expect(w12Act2!.filter((s) => s.tableVariant === 'PLUSH_BOOTH')).toHaveLength(2);
    const boothsAct3 = w12Act3!.filter((s) => s.tableVariant === 'PLUSH_BOOTH');
    expect(boothsAct3).toHaveLength(3);
    expect(boothsAct3.every((b) => b.colorLocked && b.seatColors.every((c) => c !== null))).toBe(
      true
    );
  });
});
