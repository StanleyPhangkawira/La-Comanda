import React, { createContext, useMemo, useRef } from 'react';
import { soundFX } from '../../utils/sound';
import type { useShiftFloorController } from '../../hooks/useShiftFloorController';
import type {
  ShiftContextValue,
  ShiftFloorActions,
  ShiftSelectionState,
} from './ShiftContextTypes';

export const ShiftContext = createContext<ShiftContextValue | null>(null);

export interface ShiftProviderProps {
  value: ShiftContextValue;
  children: React.ReactNode;
}

/**
 * Provides shift simulation store (`FloorSimStore`), discrete selection/armed flags,
 * and memoized floor action callbacks without re-rendering intermediate stage shells at 60fps.
 */
export const ShiftProvider: React.FC<ShiftProviderProps> = ({ value, children }) => {
  const actionsRef = useRef<ShiftFloorActions>(value.actions);
  actionsRef.current = value.actions;

  const hasSkipStartingPeriod = Boolean(value.actions.onSkipStartingPeriod);
  const hasClickPassSlot = Boolean(value.actions.onClickPassSlot);
  const hasClickCoolerStation = Boolean(value.actions.onClickCoolerStation);
  const hasClickFloor = Boolean(value.actions.onClickFloor);
  const hasUsePodium = Boolean(value.actions.onUsePodium);
  const hasToggleDessertArmed = Boolean(value.actions.onToggleDessertArmed);
  const hasClickDessertStation = Boolean(value.actions.onClickDessertStation);
  const hasGiveDessert = Boolean(value.actions.onGiveDessert);
  const hasToggleTapasArmed = Boolean(value.actions.onToggleTapasArmed);
  const hasClickTapasStation = Boolean(value.actions.onClickTapasStation);
  const hasGiveTapas = Boolean(value.actions.onGiveTapas);
  const hasUseVinyl = Boolean(value.actions.onUseVinyl);
  const hasToggleStylistArmed = Boolean(value.actions.onToggleStylistArmed);
  const hasAssignStylist = Boolean(value.actions.onAssignStylist);
  const hasClickElectricityPanel = Boolean(value.actions.onClickElectricityPanel);
  const hasPanelAnchorChange = Boolean(value.actions.onPanelAnchorChange);
  const hasClickPhone = Boolean(value.actions.onClickPhone);
  const hasClickPackagingTable = Boolean(value.actions.onClickPackagingTable);
  const hasDragServePackaging = Boolean(value.actions.onDragServePackaging);
  const hasUseAwning = Boolean(value.actions.onUseAwning);
  const hasPurchaseInLevelUpgrade = Boolean(value.actions.onPurchaseInLevelUpgrade);

  const stableActions = useMemo<ShiftFloorActions>(
    () => ({
      onSelectReadyTray: (ticketId) => actionsRef.current.onSelectReadyTray(ticketId),
      onClickPassSlot: hasClickPassSlot
        ? (passSlotIndex) => actionsRef.current.onClickPassSlot?.(passSlotIndex)
        : undefined,
      onToggleDrinkArmed: () => actionsRef.current.onToggleDrinkArmed(),
      onClickCoolerStation: hasClickCoolerStation
        ? () => actionsRef.current.onClickCoolerStation?.()
        : undefined,
      onSeatPartyImmediate: (partyId, slotIndex, overrideSlots) =>
        actionsRef.current.onSeatPartyImmediate(partyId, slotIndex, overrideSlots),
      onClickTable: (slotIndex) => actionsRef.current.onClickTable(slotIndex),
      onClickFloor: hasClickFloor
        ? (svgX, svgY, targetElevationY) =>
            actionsRef.current.onClickFloor?.(svgX, svgY, targetElevationY)
        : undefined,
      onDragServeTray: (ticketId, slotIndex) =>
        actionsRef.current.onDragServeTray(ticketId, slotIndex),
      onGiveDrink: (target) => actionsRef.current.onGiveDrink(target),
      onUsePodium: hasUsePodium ? () => actionsRef.current.onUsePodium?.() : undefined,
      onToggleDessertArmed: hasToggleDessertArmed
        ? () => actionsRef.current.onToggleDessertArmed?.()
        : undefined,
      onClickDessertStation: hasClickDessertStation
        ? () => actionsRef.current.onClickDessertStation?.()
        : undefined,
      onGiveDessert: hasGiveDessert
        ? (slotIndex) => actionsRef.current.onGiveDessert?.(slotIndex)
        : undefined,
      onToggleTapasArmed: hasToggleTapasArmed
        ? () => actionsRef.current.onToggleTapasArmed?.()
        : undefined,
      onClickTapasStation: hasClickTapasStation
        ? () => actionsRef.current.onClickTapasStation?.()
        : undefined,
      onGiveTapas: hasGiveTapas
        ? (slotIndex) => actionsRef.current.onGiveTapas?.(slotIndex)
        : undefined,
      onUseVinyl: hasUseVinyl ? () => actionsRef.current.onUseVinyl?.() : undefined,
      onToggleStylistArmed: hasToggleStylistArmed
        ? () => actionsRef.current.onToggleStylistArmed?.()
        : undefined,
      onAssignStylist: hasAssignStylist
        ? (slotIndex) => actionsRef.current.onAssignStylist?.(slotIndex)
        : undefined,
      onClickElectricityPanel: hasClickElectricityPanel
        ? () => actionsRef.current.onClickElectricityPanel?.()
        : undefined,
      onPanelAnchorChange: hasPanelAnchorChange
        ? (anchor) => actionsRef.current.onPanelAnchorChange?.(anchor)
        : undefined,
      onClickPhone: hasClickPhone ? () => actionsRef.current.onClickPhone?.() : undefined,
      onClickPackagingTable: hasClickPackagingTable
        ? () => actionsRef.current.onClickPackagingTable?.()
        : undefined,
      onDragServePackaging: hasDragServePackaging
        ? (ticketId) => actionsRef.current.onDragServePackaging?.(ticketId)
        : undefined,
      onUseAwning: hasUseAwning ? () => actionsRef.current.onUseAwning?.() : undefined,
      onSkipStartingPeriod: hasSkipStartingPeriod
        ? () => actionsRef.current.onSkipStartingPeriod?.()
        : undefined,
      onPurchaseInLevelUpgrade: hasPurchaseInLevelUpgrade
        ? (action) => actionsRef.current.onPurchaseInLevelUpgrade?.(action)
        : undefined,
    }),
    [
      hasClickPassSlot,
      hasClickCoolerStation,
      hasClickFloor,
      hasUsePodium,
      hasToggleDessertArmed,
      hasClickDessertStation,
      hasGiveDessert,
      hasToggleTapasArmed,
      hasClickTapasStation,
      hasGiveTapas,
      hasUseVinyl,
      hasToggleStylistArmed,
      hasAssignStylist,
      hasClickElectricityPanel,
      hasPanelAnchorChange,
      hasClickPhone,
      hasClickPackagingTable,
      hasDragServePackaging,
      hasUseAwning,
      hasSkipStartingPeriod,
      hasPurchaseInLevelUpgrade,
    ]
  );

  const {
    selectedSlotIndex,
    selectedTrayId,
    isDrinkArmed,
    isDessertArmed,
    isTapasArmed,
    isStylistArmed,
    drinkCooldownSec,
  } = value.selection;

  const stableSelection = useMemo<ShiftSelectionState>(
    () => ({
      selectedSlotIndex,
      selectedTrayId,
      isDrinkArmed,
      isDessertArmed,
      isTapasArmed,
      isStylistArmed,
      drinkCooldownSec,
    }),
    [
      selectedSlotIndex,
      selectedTrayId,
      isDrinkArmed,
      isDessertArmed,
      isTapasArmed,
      isStylistArmed,
      drinkCooldownSec,
    ]
  );

  const memoizedValue = useMemo<ShiftContextValue>(
    () => ({
      floorSimStore: value.floorSimStore,
      selection: stableSelection,
      actions: stableActions,
    }),
    [value.floorSimStore, stableSelection, stableActions]
  );

  return <ShiftContext.Provider value={memoizedValue}>{children}</ShiftContext.Provider>;
};

/**
 * Builds a `ShiftContextValue` directly from `useShiftFloorController` outputs so Campaign
 * and Playtest Studio share one consistent construction path.
 */
export function buildShiftContextValueFromController(
  floorCtrl: ReturnType<typeof useShiftFloorController>,
  drinkCooldownSec: number,
  onSkipStartingPeriod?: () => void
): ShiftContextValue {
  const selection: ShiftSelectionState = {
    selectedSlotIndex: floorCtrl.selectedSlotIndex,
    selectedTrayId: floorCtrl.selectedTrayId,
    isDrinkArmed: floorCtrl.isDrinkArmed,
    isDessertArmed: floorCtrl.isDessertArmed,
    isTapasArmed: floorCtrl.isTapasArmed,
    isStylistArmed: floorCtrl.isStylistArmed,
    drinkCooldownSec,
  };

  const actions: ShiftFloorActions = {
    onSelectReadyTray: floorCtrl.handleSelectReadyTray,
    onClickPassSlot: floorCtrl.handleClickPassSlot,
    onToggleDrinkArmed: () => {
      soundFX.playUiClick();
      floorCtrl.setIsDrinkArmed((prev) => !prev);
    },
    onClickCoolerStation: floorCtrl.handleClickCoolerStation,
    onSeatPartyImmediate: floorCtrl.handleSeatPartyImmediate,
    onClickTable: floorCtrl.handleClickTable,
    onClickFloor: floorCtrl.handleClickFloor,
    onDragServeTray: floorCtrl.handleDragServeTray,
    onGiveDrink: floorCtrl.handleGiveDrink,
    onUsePodium: floorCtrl.handleUsePodium,
    onToggleDessertArmed: () => {
      soundFX.playUiClick();
      floorCtrl.setIsDessertArmed((prev) => !prev);
    },
    onClickDessertStation: floorCtrl.handleClickDessertStation,
    onGiveDessert: floorCtrl.handleGiveDessert,
    onToggleTapasArmed: () => {
      soundFX.playUiClick();
      floorCtrl.setIsTapasArmed((prev) => !prev);
    },
    onClickTapasStation: floorCtrl.handleClickTapasStation,
    onGiveTapas: floorCtrl.handleGiveTapas,
    onUseVinyl: floorCtrl.handleUseVinyl,
    onToggleStylistArmed: () => {
      soundFX.playUiClick();
      floorCtrl.setIsStylistArmed((prev) => !prev);
    },
    onAssignStylist: floorCtrl.handleAssignStylist,
    onClickElectricityPanel: floorCtrl.handleClickElectricityPanel,
    onPanelAnchorChange: floorCtrl.setPanelAnchor,
    onClickPhone: floorCtrl.handleClickPhone,
    onClickPackagingTable: floorCtrl.handleClickPackagingTable,
    onDragServePackaging: floorCtrl.handleDragServePackaging,
    onUseAwning: floorCtrl.handleUseAwning,
    onSkipStartingPeriod,
    onPurchaseInLevelUpgrade: floorCtrl.handlePurchaseInLevelUpgrade,
  };

  return {
    floorSimStore: floorCtrl.floorSimStore,
    selection,
    actions,
  };
}
