import type { FloorSimStore } from '../floorSimStore';
import type { DrinkTarget } from '../../components/floor/floorCoords';
import type { PanelScreenAnchor } from '../../components/PowerOutageOverlay';
import type { InLevelUpgradeAction, SeatedCustomer } from '../../types/game';

/** Discrete interactive floor selections and armed tool states shared within an active shift. */
export interface ShiftSelectionState {
  selectedSlotIndex: number | null;
  selectedTrayId: string | null;
  isDrinkArmed: boolean;
  isDessertArmed: boolean;
  isTapasArmed: boolean;
  isStylistArmed: boolean;
  drinkCooldownSec: number;
}

/** Floor interaction and station action callbacks shared across shift renderers and stages. */
export interface ShiftFloorActions {
  onSelectReadyTray: (ticketId: string | null) => void;
  onClickPassSlot?: (passSlotIndex: number) => void;
  onToggleDrinkArmed: () => void;
  onClickCoolerStation?: () => void;
  onSeatPartyImmediate: (
    partyId: string,
    slotIndex: number,
    overrideSlots?: Array<SeatedCustomer | null>
  ) => void;
  onClickTable: (slotIndex: number) => void;
  onClickFloor?: (svgX: number, svgY: number, targetElevationY?: number) => void;
  onDragServeTray: (ticketId: string, slotIndex: number) => void;
  onGiveDrink: (target: DrinkTarget) => void;
  onUsePodium?: () => void;
  onToggleDessertArmed?: () => void;
  onClickDessertStation?: () => void;
  onGiveDessert?: (slotIndex: number) => void;
  onToggleTapasArmed?: () => void;
  onClickTapasStation?: () => void;
  onGiveTapas?: (slotIndex: number) => void;
  onUseVinyl?: () => void;
  onToggleStylistArmed?: () => void;
  onAssignStylist?: (slotIndex: number) => void;
  onClickElectricityPanel?: () => void;
  onPanelAnchorChange?: (anchor: PanelScreenAnchor | null) => void;
  onClickPhone?: () => void;
  onClickPackagingTable?: () => void;
  onDragServePackaging?: (ticketId: string) => void;
  onUseAwning?: () => void;
  onSkipStartingPeriod?: () => void;
  onPurchaseInLevelUpgrade?: (action: InLevelUpgradeAction) => void;
}

export interface ShiftContextValue {
  floorSimStore: FloorSimStore;
  selection: ShiftSelectionState;
  actions: ShiftFloorActions;
}
