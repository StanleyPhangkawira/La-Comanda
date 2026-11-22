import { SeatedCustomer, TableSlot } from '../../../types/game';
import {
  ARCHETYPE_RULES,
  LevelFloorDiffSummary,
  createInitialSeatedSlots,
} from '../../../engine/tableProgression';
import { STYLIST_SETUP_SEC } from '../../../engine/floorSimHelpers';
import {
  getSeatOffsetsForTableSlot,
  getTableVisualDims,
} from '../../../engine/worldMechanics';
import {
  getCounterBarPartySeatOffsets,
  isCounterBarCompanion,
  isCounterBarSlot,
} from '../../../engine/counterBarLogic';
import { DragState } from '../../floor/floorCoords';

export interface AnimatedPreviewEntry {
  cust: SeatedCustomer;
  seatX: number;
  seatY: number;
  facing: 'left' | 'right' | 'back';
}

export interface StylistHopPose {
  x: number;
  y: number;
  facing: 'down' | 'up' | 'left' | 'right';
  behindTable: boolean;
}

export interface ComputeDioramaTableStateInput {
  slot: TableSlot;
  idx: number;
  diffEntry?: LevelFloorDiffSummary['entries'][number];
  isStartingPeriod: boolean;
  isHovered: boolean;
  activeDrag: DragState | null;
  isDrinkArmed: boolean;
  isDessertArmed: boolean;
  isTapasArmed: boolean;
  isStylistArmed: boolean;
  serverCarryingDessert: boolean;
  serverCarryingTapas: boolean;
  hasHeldTrayForThisTable: boolean;
  isSelectedTrayForThisTable: boolean;
  isSelectedTable: boolean;
  isBaseGameInteractive: boolean;
  playtestMode: boolean;
  selectedPartySize: number | null;
  hideActors: boolean;
  hide3DProps: boolean;
}

export function computeDioramaTableState(input: ComputeDioramaTableStateInput) {
  const {
    slot,
    idx,
    diffEntry,
    isStartingPeriod,
    isHovered,
    activeDrag,
    isDrinkArmed,
    isDessertArmed,
    isTapasArmed,
    isStylistArmed,
    serverCarryingDessert,
    serverCarryingTapas,
    hasHeldTrayForThisTable,
    isSelectedTrayForThisTable,
    isSelectedTable,
    isBaseGameInteractive,
    playtestMode,
    selectedPartySize,
    hideActors,
    hide3DProps,
  } = input;

  const isBar = isCounterBarSlot(slot);
  const isBarCompanion = isCounterBarCompanion(slot);
  const party = isBarCompanion ? null : slot.party;
  const isSix = slot.capacity === 6 && !isBar;
  const isLarge = slot.capacity >= 4 && !isBar;
  const { tw, th } = getTableVisualDims(slot);
  const frontDepth = 20;
  const seats = isBarCompanion ? [] : getSeatOffsetsForTableSlot(slot);

  const isEmpty = slot.state === 'EMPTY';
  const isDirty = slot.state === 'DIRTY';
  const isCelebratingPayment = party?.phase === 'CELEBRATING_PAYMENT';
  const isCookingOrReady =
    party?.phase === 'READY_TO_ORDER' &&
    (party.orderStatus === 'COOKING' || party.orderStatus === 'READY_ON_PASS');
  const isDiffChanged = Boolean(diffEntry && diffEntry.status !== 'SAME');
  const isSettingUpDecor = Boolean(slot.decorSetupTimerSec && slot.decorSetupTimerSec > 0);
  const isFinishingDecor = Boolean(slot.decorFinishTimerSec && slot.decorFinishTimerSec > 0);

  const isValidPartyDrop =
    !isStartingPeriod &&
    !isBarCompanion &&
    activeDrag?.type === 'PARTY' &&
    activeDrag.party.size <= slot.capacity &&
    isEmpty &&
    !isSettingUpDecor &&
    !isFinishingDecor;

  const isValidStylistDrop =
    !isStartingPeriod &&
    !isBar &&
    (activeDrag?.type === 'STYLIST' || isStylistArmed) &&
    isEmpty &&
    !slot.isDecorated &&
    !isSettingUpDecor &&
    !isFinishingDecor;

  const isPreviewingDragHere =
    !isBarCompanion &&
    isHovered &&
    activeDrag?.type === 'PARTY' &&
    activeDrag.hoveredTableIdx === idx &&
    activeDrag.previewSlots !== null &&
    isEmpty &&
    !isSettingUpDecor;

  const previewSlotsForMatch = isPreviewingDragHere ? activeDrag.previewSlots : null;
  const previewArchSpec =
    activeDrag?.type === 'PARTY' ? ARCHETYPE_RULES[activeDrag.party.archetype] : null;

  let previewMatchCount = 0;
  const seatPreviewMatches = seats.map((_, sIdx) => {
    if (!isValidPartyDrop || !previewSlotsForMatch) return false;
    const seatColor = slot.seatColors[sIdx];
    const cust = previewSlotsForMatch[sIdx];
    const matched = cust
      ? previewArchSpec?.prefersDifferentChairColor
        ? !seatColor || seatColor !== cust.colorId
        : Boolean(seatColor && seatColor === cust.colorId)
      : false;
    if (matched) previewMatchCount++;
    return matched;
  });

  const isInvalidHoverDrop =
    (activeDrag?.type === 'PARTY' &&
      isHovered &&
      (!isEmpty || isSettingUpDecor || slot.capacity < activeDrag.party.size)) ||
    (activeDrag?.type === 'STYLIST' &&
      isHovered &&
      (isBar || !isEmpty || slot.isDecorated || isSettingUpDecor));

  const isValidDrinkTarget =
    (activeDrag?.type === 'DRINK' || isDrinkArmed) &&
    slot.state === 'OCCUPIED' &&
    party !== null &&
    party.phase !== 'CELEBRATING_PAYMENT';

  const isValidDessertTarget =
    (activeDrag?.type === 'DESSERT' || isDessertArmed || serverCarryingDessert) &&
    slot.state === 'OCCUPIED' &&
    party?.phase === 'WAITING_DESSERT';

  const needsPreMealTapas = Boolean(
    party &&
      party.wantsTapas &&
      !party.tapasServed &&
      (party.phase === 'READING_MENU' || party.phase === 'READY_TO_ORDER') &&
      party.orderStatus !== 'SERVED'
  );
  const isValidTapasTarget =
    (activeDrag?.type === 'TAPAS' || isTapasArmed || serverCarryingTapas) &&
    slot.state === 'OCCUPIED' &&
    needsPreMealTapas;

  const isValidTrayDrop =
    hasHeldTrayForThisTable ||
    (activeDrag?.type === 'TRAY' &&
      activeDrag.ticket.targetType !== 'PACKAGING' &&
      activeDrag.ticket.slotIndex === slot.slotIndex) ||
    isSelectedTrayForThisTable;

  const isLegacySeatTarget =
    !isBaseGameInteractive &&
    playtestMode &&
    isEmpty &&
    selectedPartySize !== null &&
    slot.capacity >= selectedPartySize;

  const decorElapsed = isSettingUpDecor
    ? Math.max(0, STYLIST_SETUP_SEC - (slot.decorSetupTimerSec ?? 0))
    : 0;
  const stylistHopIdx = isSettingUpDecor ? Math.floor(decorElapsed / 1.5) % 4 : 0;
  const stylistHopPos: StylistHopPose =
    stylistHopIdx === 0
      ? { x: -tw / 2 - 20, y: 2, facing: 'right', behindTable: false }
      : stylistHopIdx === 1
      ? { x: 0, y: -th / 2 - 14, facing: 'down', behindTable: true }
      : stylistHopIdx === 2
      ? { x: tw / 2 + 20, y: 2, facing: 'left', behindTable: false }
      : { x: 0, y: th / 2 + frontDepth + 12, facing: 'up', behindTable: false };

  const isAngry = party !== null && party.hearts <= 1;
  const seatedList: Array<SeatedCustomer | null> = party
    ? party.seatedSlots ?? createInitialSeatedSlots(party.customers, slot.capacity)
    : [];

  const animatedPreviewEntries: AnimatedPreviewEntry[] = [];
  let leadSnapSeatIdx = -1;
  if (isPreviewingDragHere && activeDrag?.previewSlots) {
    const leadId = activeDrag.party.customers[0]?.id;
    const previewSeats = isBar
      ? getCounterBarPartySeatOffsets(activeDrag.party.size)
      : seats;
    activeDrag.previewSlots.forEach((cust, sIdx) => {
      const seat = previewSeats[sIdx];
      if (cust && seat) {
        if (cust.id === leadId) leadSnapSeatIdx = sIdx;
        const dxNudge = seat.facing === 'back' ? 0 : seat.side === 'left' ? 2 : -2;
        animatedPreviewEntries.push({
          cust,
          seatX: seat.x + dxNudge,
          seatY: seat.y - 8,
          facing: seat.facing,
        });
      }
    });
  }

  const eatProgress =
    party?.phase === 'EATING' || party?.phase === 'EATING_DESSERT'
      ? Math.min(1, Math.max(0, 1 - party.phaseTimerSec / Math.max(0.1, party.phaseTotalSec ?? 6.75)))
      : 0;

  const tapasEatProgress =
    party?.tapasEatTimerSec && party.tapasEatTimerSec > 0
      ? Math.min(
          1,
          Math.max(0, 1 - party.tapasEatTimerSec / Math.max(0.1, party.tapasEatTotalSec ?? 2.2))
        )
      : 0;

  const showAura =
    !hideActors &&
    !hide3DProps &&
    (isValidPartyDrop ||
      isValidStylistDrop ||
      isInvalidHoverDrop ||
      isValidDrinkTarget ||
      isValidDessertTarget ||
      isValidTapasTarget ||
      isValidTrayDrop ||
      isSelectedTable ||
      isLegacySeatTarget);

  return {
    party,
    isSix,
    isLarge,
    tw,
    th,
    frontDepth,
    seats,
    isEmpty,
    isDirty,
    isCelebratingPayment,
    isCookingOrReady,
    isDiffChanged,
    isSettingUpDecor,
    isFinishingDecor,
    isValidStylistDrop,
    isPreviewingDragHere,
    previewMatchCount,
    seatPreviewMatches,
    isInvalidHoverDrop,
    isValidDrinkTarget,
    isValidDessertTarget,
    needsPreMealTapas,
    isValidTapasTarget,
    isValidTrayDrop,
    isLegacySeatTarget,
    stylistHopPos,
    isAngry,
    seatedList,
    animatedPreviewEntries,
    leadSnapSeatIdx,
    eatProgress,
    tapasEatProgress,
    showAura,
  };
}
