import { SeatedCustomer, TableSlot } from '../../../types/game';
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

export interface ComputeDioramaTableStateInput {
  slot: TableSlot;
  idx: number;
  isHovered: boolean;
  activeDrag: DragState | null;
}

export function computeDioramaTableState({
  slot,
  idx,
  isHovered,
  activeDrag,
}: ComputeDioramaTableStateInput) {
  const isBar = isCounterBarSlot(slot);
  const isBarCompanion = isCounterBarCompanion(slot);
  const party = isBarCompanion ? null : slot.party;
  const isSix = slot.capacity === 6 && !isBar;
  const isLarge = slot.capacity >= 4 && !isBar;
  const { tw, th } = getTableVisualDims(slot);
  const isEmpty = slot.state === 'EMPTY';
  const isDirty = slot.state === 'DIRTY';
  const isCelebratingPayment = party?.phase === 'CELEBRATING_PAYMENT';
  const isCookingOrReady =
    party?.phase === 'READY_TO_ORDER' &&
    (party.orderStatus === 'COOKING' || party.orderStatus === 'READY_ON_PASS');
  const isSettingUpDecor = Boolean(slot.decorSetupTimerSec && slot.decorSetupTimerSec > 0);
  const needsPreMealTapas = Boolean(
    party &&
      party.wantsTapas &&
      !party.tapasServed &&
      (party.phase === 'READING_MENU' || party.phase === 'READY_TO_ORDER') &&
      party.orderStatus !== 'SERVED'
  );
  const isAngry = party !== null && party.hearts <= 1;

  const isPreviewingDragHere =
    !isBarCompanion &&
    isHovered &&
    activeDrag?.type === 'PARTY' &&
    activeDrag.hoveredTableIdx === idx &&
    activeDrag.previewSlots !== null &&
    isEmpty &&
    !isSettingUpDecor;

  const animatedPreviewEntries: AnimatedPreviewEntry[] = [];
  if (isPreviewingDragHere && activeDrag?.previewSlots) {
    const previewSeats = isBar
      ? getCounterBarPartySeatOffsets(activeDrag.party.size)
      : getSeatOffsetsForTableSlot(slot);
    activeDrag.previewSlots.forEach((cust, sIdx) => {
      const seat = previewSeats[sIdx];
      if (cust && seat) {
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

  return {
    party,
    isSix,
    isLarge,
    tw,
    th,
    isDirty,
    isCelebratingPayment,
    isCookingOrReady,
    needsPreMealTapas,
    isAngry,
    animatedPreviewEntries,
  };
}
