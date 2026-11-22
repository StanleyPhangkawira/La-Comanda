import React, { createContext, useMemo } from 'react';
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
  const memoizedValue = useMemo<ShiftContextValue>(
    () => ({
      floorSimStore: value.floorSimStore,
      selection: value.selection,
      actions: value.actions,
    }),
    [value.floorSimStore, value.selection, value.actions]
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
  };

  return {
    floorSimStore: floorCtrl.floorSimStore,
    selection,
    actions,
  };
}
