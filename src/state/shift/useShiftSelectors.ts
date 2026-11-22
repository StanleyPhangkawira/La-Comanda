import { useContext } from 'react';
import type { FloorSimStore } from '../floorSimStore';
import type { World1Hybrid3DFloorProps } from '../../components/diorama3d/Hybrid3DFloorProps';
import type {
  ShiftContextValue,
  ShiftFloorActions,
  ShiftSelectionState,
} from './ShiftContextTypes';
import { ShiftContext } from './ShiftProvider';

/** Reads the active `ShiftContextValue`, throwing if called outside `<ShiftProvider>`. */
export function useShiftContext(): ShiftContextValue {
  const ctx = useContext(ShiftContext);
  if (!ctx) {
    throw new Error('useShiftContext must be used inside a <ShiftProvider>');
  }
  return ctx;
}

/** Reads `ShiftContextValue` when mounted under `<ShiftProvider>`, or `null` in standalone views. */
export function useOptionalShiftContext(): ShiftContextValue | null {
  return useContext(ShiftContext);
}

/** Selector returning only the external ref-backed `FloorSimStore`. */
export function useShiftFloorStore(): FloorSimStore {
  return useShiftContext().floorSimStore;
}

/** Selector returning only discrete table/tray/tool selections. */
export function useShiftSelection(): ShiftSelectionState {
  return useShiftContext().selection;
}

/** Selector returning only memoized floor interaction callbacks. */
export function useShiftActions(): ShiftFloorActions {
  return useShiftContext().actions;
}

/**
 * Merges `ShiftContext` selection and floor action callbacks with explicit component props so
 * stages under `<ShiftProvider>` avoid prop drilling while standalone callers remain supported.
 */
export function resolveFloorPropsWithShiftContext(
  rawProps: World1Hybrid3DFloorProps,
  shiftCtx: ShiftContextValue | null
) {
  const sel = shiftCtx?.selection;
  const act = shiftCtx?.actions;
  return {
    ...rawProps,
    worldNumber: rawProps.worldNumber ?? 1,
    levelNumber: rawProps.levelNumber ?? 1,
    hasMoreCustomers: rawProps.hasMoreCustomers ?? true,
    quizComboBurst: rawProps.quizComboBurst ?? null,
    coolerCooldownProgress: rawProps.coolerCooldownProgress ?? 100,
    hasPodium: rawProps.hasPodium ?? false,
    podiumReady: rawProps.podiumReady ?? false,
    podiumCooldownProgress: rawProps.podiumCooldownProgress ?? 100,
    podiumActiveSec: rawProps.podiumActiveSec ?? 0,
    hasDessertStand: rawProps.hasDessertStand ?? false,
    hasTapasStand: rawProps.hasTapasStand ?? false,
    hasVinylPlayer: rawProps.hasVinylPlayer ?? false,
    vinylUsesRemaining: rawProps.vinylUsesRemaining ?? 2,
    vinylActiveSec: rawProps.vinylActiveSec ?? 0,
    vinylCooldownSec: rawProps.vinylCooldownSec ?? 0,
    hasIndoorPatio: rawProps.hasIndoorPatio ?? false,
    patioWeather: rawProps.patioWeather ?? ('CLEAR' as const),
    awningExtendedSec: rawProps.awningExtendedSec ?? 0,
    awningCooldownSec: rawProps.awningCooldownSec ?? 0,
    stylistAvailable: rawProps.stylistAvailable ?? false,
    hasElectricityPanel: rawProps.hasElectricityPanel ?? false,
    electricityOutage: rawProps.electricityOutage ?? false,
    hasPhoneOrders: rawProps.hasPhoneOrders ?? false,
    activePhoneCall: rawProps.activePhoneCall ?? null,
    packagingSlot: rawProps.packagingSlot ?? null,
    smokePuffs: rawProps.smokePuffs ?? [],
    startingPeriodSec: rawProps.startingPeriodSec ?? 0,
    floorDiff: rawProps.floorDiff ?? null,
    isMobileLayout: rawProps.isMobileLayout ?? false,
    bonusThemeId: rawProps.bonusThemeId ?? null,
    roomSize: rawProps.roomSize ?? ('STANDARD' as const),
    customRoomLayout: rawProps.customRoomLayout ?? null,
    roomLayoutRev: rawProps.roomLayoutRev ?? 0,
    customizationExtra: rawProps.customizationExtra ?? null,
    customizationRev: rawProps.customizationRev ?? 0,
    forceStylizedTables: rawProps.forceStylizedTables ?? false,
    allowOrbitInspect: rawProps.allowOrbitInspect ?? false,
    resetCameraSignal: rawProps.resetCameraSignal ?? 0,
    showAllStations: rawProps.showAllStations ?? false,
    peopleMode: rawProps.peopleMode ?? ('2D' as const),
    tableEditorMode: rawProps.tableEditorMode ?? false,
    editorSelection: rawProps.editorSelection ?? null,
    editorSnapGrid: rawProps.editorSnapGrid ?? true,
    floorSimStore: rawProps.floorSimStore ?? shiftCtx?.floorSimStore,
    drinkCooldownSec: rawProps.drinkCooldownSec ?? sel?.drinkCooldownSec ?? 18,
    selectedSlotIndex: sel ? sel.selectedSlotIndex : rawProps.selectedSlotIndex,
    selectedTrayId: sel ? sel.selectedTrayId : rawProps.selectedTrayId,
    isDrinkArmed: sel ? sel.isDrinkArmed : rawProps.isDrinkArmed,
    isDessertArmed: sel ? sel.isDessertArmed : (rawProps.isDessertArmed ?? false),
    isTapasArmed: sel ? sel.isTapasArmed : (rawProps.isTapasArmed ?? false),
    isStylistArmed: sel ? sel.isStylistArmed : (rawProps.isStylistArmed ?? false),
    onSelectReadyTray: act?.onSelectReadyTray ?? rawProps.onSelectReadyTray,
    onClickPassSlot: act?.onClickPassSlot ?? rawProps.onClickPassSlot,
    onToggleDrinkArmed: act?.onToggleDrinkArmed ?? rawProps.onToggleDrinkArmed,
    onClickCoolerStation: act?.onClickCoolerStation ?? rawProps.onClickCoolerStation,
    onSeatPartyImmediate: act?.onSeatPartyImmediate ?? rawProps.onSeatPartyImmediate,
    onClickTable: act?.onClickTable ?? rawProps.onClickTable,
    onClickFloor: act?.onClickFloor ?? rawProps.onClickFloor,
    onDragServeTray: act?.onDragServeTray ?? rawProps.onDragServeTray,
    onGiveDrink: act?.onGiveDrink ?? rawProps.onGiveDrink,
    onUsePodium: act?.onUsePodium ?? rawProps.onUsePodium,
    onToggleDessertArmed: act?.onToggleDessertArmed ?? rawProps.onToggleDessertArmed,
    onClickDessertStation: act?.onClickDessertStation ?? rawProps.onClickDessertStation,
    onGiveDessert: act?.onGiveDessert ?? rawProps.onGiveDessert,
    onToggleTapasArmed: act?.onToggleTapasArmed ?? rawProps.onToggleTapasArmed,
    onClickTapasStation: act?.onClickTapasStation ?? rawProps.onClickTapasStation,
    onGiveTapas: act?.onGiveTapas ?? rawProps.onGiveTapas,
    onUseVinyl: act?.onUseVinyl ?? rawProps.onUseVinyl,
    onToggleStylistArmed: act?.onToggleStylistArmed ?? rawProps.onToggleStylistArmed,
    onAssignStylist: act?.onAssignStylist ?? rawProps.onAssignStylist,
    onClickElectricityPanel: act?.onClickElectricityPanel ?? rawProps.onClickElectricityPanel,
    onPanelAnchorChange: act?.onPanelAnchorChange ?? rawProps.onPanelAnchorChange,
    onClickPhone: act?.onClickPhone ?? rawProps.onClickPhone,
    onClickPackagingTable: act?.onClickPackagingTable ?? rawProps.onClickPackagingTable,
    onDragServePackaging: act?.onDragServePackaging ?? rawProps.onDragServePackaging,
    onUseAwning: act?.onUseAwning ?? rawProps.onUseAwning,
    onSkipStartingPeriod: act?.onSkipStartingPeriod ?? rawProps.onSkipStartingPeriod,
  };
}
