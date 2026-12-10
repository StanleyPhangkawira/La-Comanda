import { TableSlot } from '../../types/game';
import type { TableDropHighlightInfo } from './world1TablesBuilder';
import {
  getBarGroupId,
  getBarSlotsInGroup,
  getBarSpanCenterOffsetX,
  getBarSpanOutlineWidth,
  getCounterBarRunStartingAt,
  isCounterBarCompanion,
  isCounterBarSlot,
  isSameBarGroup,
} from '../../engine/counterBarLogic';

export interface FloorOutlineLayoutOverride {
  width: number;
  height: number;
  offsetX: number;
  offsetZ: number;
  radius?: number;
}

export interface TableDropHighlightVisual {
  active: boolean;
  solid: boolean;
  fillHex: string;
  strokeHex: string;
  fillOpacity: number;
  strokeWidth: number;
  layoutOverride?: FloorOutlineLayoutOverride;
}

function isBarStoolFree(s: TableSlot): boolean {
  return (
    !s.isLocked &&
    s.state === 'EMPTY' &&
    s.barLeadSlotIndex == null &&
    !(s.decorSetupTimerSec && s.decorSetupTimerSec > 0) &&
    !(s.decorFinishTimerSec && s.decorFinishTimerSec > 0)
  );
}

const INACTIVE_OUTLINE: TableDropHighlightVisual = {
  active: false,
  solid: false,
  fillHex: '#34D399',
  strokeHex: '#34D399',
  fillOpacity: 0.2,
  strokeWidth: 5.4,
};

export function computeTableDropHighlightVisual(params: {
  slot: TableSlot;
  allSlots: TableSlot[];
  isHovered: boolean;
  hoveredSlotIndex: number | null;
  isSelected: boolean;
  dropHighlight?: TableDropHighlightInfo;
}): TableDropHighlightVisual {
  const { slot, allSlots, isHovered, hoveredSlotIndex, isSelected, dropHighlight: dh } = params;
  const isEditor = Boolean(dh?.tableEditorMode);
  const isStarting = Boolean(dh?.isStartingPeriod);
  const isBar = isCounterBarSlot(slot);

  if (isEditor) return INACTIVE_OUTLINE;

  // Shift-start intro diff outlines rendered natively in 3D (depth-tested beneath furniture)
  if (isStarting) {
    const intro = dh?.introDiff;
    if (!intro || intro.isOldStartingPhase) return INACTIVE_OUTLINE;
    const diffStatus = intro.entriesBySlot[slot.slotIndex];
    if (isBar) {
      const gid = getBarGroupId(slot);
      const groupSeats = gid ? getBarSlotsInGroup(allSlots, gid).length : 6;
      if ((slot.barSeatIndex ?? 0) === 0 && diffStatus === 'ADDED') {
        return {
          active: true,
          solid: true,
          fillHex: '#34D399',
          strokeHex: '#34D399',
          fillOpacity: 0.22,
          strokeWidth: 5.8,
          layoutOverride: {
            width: getBarSpanOutlineWidth(groupSeats) + 32,
            height: 108,
            offsetX: getBarSpanCenterOffsetX(groupSeats),
            offsetZ: -2,
            radius: 22,
          },
        };
      }
      return INACTIVE_OUTLINE;
    }

    if (diffStatus === 'ADDED') {
      return {
        active: true,
        solid: true,
        fillHex: '#34D399',
        strokeHex: '#34D399',
        fillOpacity: 0.24,
        strokeWidth: 5.8,
      };
    }
    if (diffStatus === 'UPGRADED' || (intro.didFurnitureUpgrade && diffStatus !== 'RESIZED')) {
      return {
        active: true,
        solid: true,
        fillHex: '#FBBF24',
        strokeHex: '#FDE68A',
        fillOpacity: 0.22,
        strokeWidth: 5.6,
      };
    }
    if (diffStatus === 'RESIZED') {
      return {
        active: true,
        solid: true,
        fillHex: '#38BDF8',
        strokeHex: '#7DD3FC',
        fillOpacity: 0.22,
        strokeWidth: 5.6,
      };
    }
    return INACTIVE_OUTLINE;
  }

  if (slot.isLocked) {
    if ((dh?.activeDragType === 'PARTY' || dh?.activeDragType === 'STYLIST') && isHovered) {
      return {
        active: true,
        solid: true,
        fillHex: '#F43F5E',
        strokeHex: '#F43F5E',
        fillOpacity: 0.34,
        strokeWidth: 7.2,
      };
    }
    return INACTIVE_OUTLINE;
  }

  // Unified Counter Bar dynamic multi-stool highlights (scoped per barGroupId)
  if (isBar) {
    if (isCounterBarCompanion(slot)) return INACTIVE_OUTLINE;

    if (dh?.activeDragType === 'PARTY') {
      const k = Math.max(1, dh.dragPartySize);
      const hoveredSlot = hoveredSlotIndex !== null ? allSlots[hoveredSlotIndex] : null;
      const hoveringThisBar = isSameBarGroup(slot, hoveredSlot);

      if (hoveringThisBar) {
        if (!isHovered) return INACTIVE_OUTLINE;
        const validRun = getCounterBarRunStartingAt(allSlots, slot.slotIndex, k);
        if (validRun) {
          return {
            active: true,
            solid: true,
            fillHex: '#34D399',
            strokeHex: '#34D399',
            fillOpacity: 0.34,
            strokeWidth: 7.2,
            layoutOverride: {
              width: getBarSpanOutlineWidth(k),
              height: 106,
              offsetX: getBarSpanCenterOffsetX(k),
              offsetZ: -2,
              radius: 20,
            },
          };
        }
        const span = Math.max(1, slot.barSpan ?? slot.party?.size ?? 1);
        return {
          active: true,
          solid: true,
          fillHex: '#F43F5E',
          strokeHex: '#F43F5E',
          fillOpacity: 0.34,
          strokeWidth: 7.2,
          layoutOverride: {
            width: getBarSpanOutlineWidth(span),
            height: 106,
            offsetX: getBarSpanCenterOffsetX(span),
            offsetZ: -2,
            radius: 20,
          },
        };
      }

      // Not hovering this bar: softly highlight each maximal contiguous empty stretch >= k in THIS bar
      const gid = getBarGroupId(slot);
      const barSlots = gid ? getBarSlotsInGroup(allSlots, gid) : [];
      const idx = barSlots.findIndex((s) => s.slotIndex === slot.slotIndex);
      if (idx >= 0 && isBarStoolFree(barSlots[idx]) && (idx === 0 || !isBarStoolFree(barSlots[idx - 1]))) {
        let stretchLen = 0;
        while (idx + stretchLen < barSlots.length && isBarStoolFree(barSlots[idx + stretchLen])) {
          stretchLen += 1;
        }
        if (stretchLen >= k) {
          return {
            active: true,
            solid: false,
            fillHex: '#34D399',
            strokeHex: '#34D399',
            fillOpacity: 0.18,
            strokeWidth: 5.2,
            layoutOverride: {
              width: getBarSpanOutlineWidth(stretchLen),
              height: 106,
              offsetX: getBarSpanCenterOffsetX(stretchLen),
              offsetZ: -2,
              radius: 20,
            },
          };
        }
      }

      return INACTIVE_OUTLINE;
    }

    const party = slot.party;
    const span = Math.max(1, slot.barSpan ?? party?.size ?? 1);
    const barLayout: FloorOutlineLayoutOverride = {
      width: getBarSpanOutlineWidth(span),
      height: 106,
      offsetX: getBarSpanCenterOffsetX(span),
      offsetZ: -2,
      radius: 20,
    };

    if (dh?.activeDragType === 'STYLIST' && isHovered) {
      return {
        active: true,
        solid: true,
        fillHex: '#F43F5E',
        strokeHex: '#F43F5E',
        fillOpacity: 0.34,
        strokeWidth: 7.0,
        layoutOverride: barLayout,
      };
    }

    const isValidDrinkTarget =
      Boolean(dh && (dh.activeDragType === 'DRINK' || dh.isDrinkArmed)) &&
      slot.state === 'OCCUPIED' &&
      party !== null &&
      party.phase !== 'CELEBRATING_PAYMENT';

    const isValidDessertTarget =
      Boolean(dh && (dh.activeDragType === 'DESSERT' || dh.isDessertArmed || dh.serverCarryingDessert)) &&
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
      Boolean(dh && (dh.activeDragType === 'TAPAS' || dh.isTapasArmed || dh.serverCarryingTapas)) &&
      slot.state === 'OCCUPIED' &&
      needsPreMealTapas;

    const isValidTrayDrop = Boolean(
      dh &&
        (dh.heldTraySlotIndices.includes(slot.slotIndex) ||
          (dh.activeDragType === 'TRAY' &&
            !dh.isTrayForPackaging &&
            dh.dragTraySlotIndex === slot.slotIndex) ||
          dh.selectedTraySlotIndex === slot.slotIndex)
    );

    const active =
      isValidDrinkTarget ||
      isValidDessertTarget ||
      isValidTapasTarget ||
      isValidTrayDrop ||
      isSelected;

    const fillHex = isValidDessertTarget
      ? '#F472B6'
      : isValidTapasTarget
      ? '#FB923C'
      : isValidDrinkTarget
      ? '#38BDF8'
      : '#F7BA55';
    const strokeHex = isValidDessertTarget
      ? '#F9A8D4'
      : isValidTapasTarget
      ? '#FDBA74'
      : isValidDrinkTarget
      ? '#7AD0E3'
      : '#FDE68A';

    return {
      active,
      solid: isHovered || isSelected,
      fillHex,
      strokeHex,
      fillOpacity: isHovered || isSelected ? 0.34 : 0.2,
      strokeWidth: isHovered ? 7.2 : 5.4,
      layoutOverride: barLayout,
    };
  }

  // Standard, Scenic, and Plush Booth tables
  const party = slot.party;
  const isEmpty = slot.state === 'EMPTY';
  const isSettingUpDecor = Boolean(slot.decorSetupTimerSec && slot.decorSetupTimerSec > 0);
  const isFinishingDecor = Boolean(slot.decorFinishTimerSec && slot.decorFinishTimerSec > 0);

  const isValidPartyDrop =
    dh?.activeDragType === 'PARTY' &&
    dh.dragPartySize <= slot.capacity &&
    isEmpty &&
    !isSettingUpDecor &&
    !isFinishingDecor;

  const isValidStylistDrop =
    (dh?.activeDragType === 'STYLIST' || dh?.isStylistArmed) &&
    isEmpty &&
    !slot.isDecorated &&
    !isSettingUpDecor &&
    !isFinishingDecor;

  const isInvalidHoverDrop =
    (dh?.activeDragType === 'PARTY' &&
      isHovered &&
      (!isEmpty || isSettingUpDecor || slot.capacity < dh.dragPartySize)) ||
    (dh?.activeDragType === 'STYLIST' &&
      isHovered &&
      (!isEmpty || slot.isDecorated || isSettingUpDecor));

  const isValidDrinkTarget =
    Boolean(dh && (dh.activeDragType === 'DRINK' || dh.isDrinkArmed)) &&
    slot.state === 'OCCUPIED' &&
    party !== null &&
    party.phase !== 'CELEBRATING_PAYMENT';

  const isValidDessertTarget =
    Boolean(dh && (dh.activeDragType === 'DESSERT' || dh.isDessertArmed || dh.serverCarryingDessert)) &&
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
    Boolean(dh && (dh.activeDragType === 'TAPAS' || dh.isTapasArmed || dh.serverCarryingTapas)) &&
    slot.state === 'OCCUPIED' &&
    needsPreMealTapas;

  const isValidTrayDrop = Boolean(
    dh &&
      (dh.heldTraySlotIndices.includes(slot.slotIndex) ||
        (dh.activeDragType === 'TRAY' &&
          !dh.isTrayForPackaging &&
          dh.dragTraySlotIndex === slot.slotIndex) ||
        dh.selectedTraySlotIndex === slot.slotIndex)
  );

  const active =
    isValidPartyDrop ||
    isValidStylistDrop ||
    isInvalidHoverDrop ||
    isValidDrinkTarget ||
    isValidDessertTarget ||
    isValidTapasTarget ||
    isValidTrayDrop ||
    isSelected;

  const fillHex = isInvalidHoverDrop
    ? '#F43F5E'
    : isValidDessertTarget
    ? '#F472B6'
    : isValidTapasTarget
    ? '#FB923C'
    : isValidStylistDrop
    ? '#FBBF24'
    : isValidDrinkTarget
    ? '#38BDF8'
    : isValidTrayDrop || isSelected
    ? '#F7BA55'
    : '#34D399';
  const strokeHex = isInvalidHoverDrop
    ? '#F43F5E'
    : isValidDessertTarget
    ? '#F9A8D4'
    : isValidTapasTarget
    ? '#FDBA74'
    : isValidStylistDrop
    ? '#FDE68A'
    : isValidDrinkTarget
    ? '#7AD0E3'
    : isValidTrayDrop || isSelected
    ? '#FDE68A'
    : '#34D399';

  return {
    active,
    solid: isHovered || isSelected,
    fillHex,
    strokeHex,
    fillOpacity: isHovered || isSelected ? 0.34 : 0.2,
    strokeWidth: isHovered ? 7.2 : 5.4,
  };
}
