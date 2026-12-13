import type {
  BistroColor,
  CustomerArchetype,
  CustomerWeightTier,
  PartyOrderStatus,
  TicketQuestion,
} from './game';

export type TableCapacity = 2 | 4 | 6 | 8;

export type PartyPhase =
  | 'WAITING_IN_LINE'
  | 'READING_MENU'
  | 'READY_TO_ORDER'
  | 'EATING'
  | 'WAITING_DESSERT'
  | 'EATING_DESSERT'
  | 'CELEBRATING_PAYMENT'
  | 'LEAVING_ANGRY';

export type TableState = 'EMPTY' | 'OCCUPIED' | 'DIRTY';

export interface DirtyDishSnapshot {
  avatarVariant: number;
  dishMode: 'TAPAS' | 'DESSERT' | 'MAIN';
}

export interface SeatedCustomer {
  id: string;
  name: string;
  avatarVariant: number;
  archetype: CustomerArchetype;
  colorId: BistroColor;
  genderHint?: 'man' | 'woman';
}

export interface SeatMatchPopup {
  amount: number;
  streak: number;
  colorId: BistroColor;
  timerSec: number;
}

export interface CustomerParty {
  id: string;
  partyNumber: number;
  size: number;
  archetype: CustomerArchetype;
  colorId: BistroColor;
  weightTier: CustomerWeightTier;
  question: TicketQuestion;
  /** Remaining sequential questions for this party (e.g. 2/2, 3/3) so progress persists across table switches */
  questionQueue?: TicketQuestion[];
  questionStepIndex?: number;
  questionStepTotal?: number;
  orderStatus: PartyOrderStatus;
  photoPending: boolean;
  photoCompleted: boolean;
  photoCooldownSec: number;
  hadWrongAnswer: boolean;
  isCritic?: boolean;
  criticSourceWrongId?: string;
  wantsDessert?: boolean;
  dessertServed?: boolean;
  wantsTapas?: boolean;
  tapasServed?: boolean;
  tapasEatTimerSec?: number;
  tapasEatTotalSec?: number;
  calmFreezeSec?: number;
  phase: PartyPhase;
  phaseTimerSec: number;
  phaseTotalSec?: number;
  happyTimerSec?: number;
  annoyedTimerSec?: number;
  hearts: number;
  maxHearts: number;
  secondsUntilHeartLoss: number;
  customers: SeatedCustomer[];
  /** Sparse chair assignment matching table capacity (length 2, 4, or 6; null = empty chair) */
  seatedSlots?: Array<SeatedCustomer | null>;
  /** Per-seat color-match popup & Happy jump timer when seated on a matching chair */
  seatMatchPopups?: Array<SeatMatchPopup | null>;
  /** Meal bill & tips prepared upon serving, paid & displayed during CELEBRATING_PAYMENT */
  pendingCheckoutScore?: number;
  pendingCheckoutTips?: number;
  perCustomerPayment?: number;
}

export type TableVariant = 'STANDARD' | 'COUNTER_BAR' | 'PLUSH_BOOTH';
export type SeatZone = 'INDOOR' | 'PATIO';
export type PatioWeatherState = 'CLEAR' | 'SUNBURST' | 'RAIN';

export interface TableSlot {
  slotIndex: number;
  tableNumber: number;
  capacity: TableCapacity;
  seatColors: Array<BistroColor | null>;
  seatStreaks: number[];
  tableVariant?: TableVariant;
  seatZone?: SeatZone;
  isScenic?: boolean;
  colorLocked?: boolean;
  /** Unique group id for a linked Counter Bar (allows multiple independent bars per room; defaults to 'bar_0') */
  barGroupId?: string;
  /** 0..7 index for unified free-combine Counter Bar stools */
  barSeatIndex?: number;
  /** On a Counter Bar lead stool: how many contiguous stools (1..8) the seated/dirty group occupies */
  barSpan?: number;
  /** On a Counter Bar companion stool: slotIndex of the lead stool that owns this group */
  barLeadSlotIndex?: number | null;
  /** In-level upgrade lock: table is draped/locked until paid for in shift cash */
  isLocked?: boolean;
  /** In-shift cash cost to unlock this locked table */
  lockPrice?: number;
  /** Optional in-level table capacity upgrade target (2->4 or 4->6) */
  sizeUpgradeTarget?: 4 | 6;
  /** In-shift cash cost to expand this table's chair capacity */
  sizeUpgradePrice?: number;
  isDecorated?: boolean;
  decorSetupTimerSec?: number;
  decorFinishTimerSec?: number;
  x: number;
  y: number;
  /** Optional resting Y elevation when placed onto a raised deck or upper loft floor. */
  surfaceElevationY?: number;
  state: TableState;
  party: CustomerParty | null;
  /** Snapshot of finished customer dishes (`stateIdx = 4` empty plates) kept until table is bussed */
  dirtyDishes?: Array<DirtyDishSnapshot | null>;
}

export interface CookingTicket {
  id: string;
  slotIndex: number;
  tableNumber: number;
  targetType?: 'TABLE' | 'PACKAGING';
  phoneOrderId?: string;
  partyId: string;
  partyNumber: number;
  dishName: string;
  colorId: BistroColor;
  archetype: CustomerArchetype;
  dishSeed: number;
  remainingCookSec: number;
  totalCookSec: number;
  ready: boolean;
  pointsValue: number;
  tipsValue: number;
}

export type PhoneCallStage = 'RINGING' | 'ANSWERED' | 'COOKING' | 'READY_ON_PASS';

export interface ActivePhoneCall {
  id: string;
  callerName: string;
  colorId: BistroColor;
  weightTier: CustomerWeightTier;
  question: TicketQuestion;
  stage: PhoneCallStage;
  hearts: number;
  maxHearts: number;
  secondsUntilHeartLoss: number;
  unansweredRingTimerSec: number;
  ringSoundCooldownSec: number;
  hadWrongAnswer: boolean;
}

export interface PackagingOrderState {
  id: string;
  callerName: string;
  dishName: string;
  colorId: BistroColor;
  dishSeed: number;
  timerSec: number;
  totalSec: number;
  payoutAmount: number;
  tipsAmount: number;
}

export interface PhonePayoutPopup {
  id: string;
  amount: number;
  tips: number;
  timerSec: number;
  isAngry?: boolean;
}

export interface FloorTapRing {
  id: string;
  x: number;
  y: number;
  elevationY?: number;
  elapsedSec: number;
  durationSec: number;
}

export type StationWalkKind =
  | 'TABLE'
  | 'PASS'
  | 'PODIUM'
  | 'COOLER'
  | 'DESSERT'
  | 'TAPAS'
  | 'VINYL'
  | 'PHONE'
  | 'PACKAGING'
  | 'PANEL'
  | 'AWNING';

export type ServerTask =
  | { type: 'ORDER'; slotIndex: number }
  | { type: 'PHOTO'; slotIndex: number }
  | { type: 'PICKUP_TRAY'; ticketId: string; passSlotIndex: number }
  | { type: 'SERVE_TRAY'; slotIndex: number }
  | { type: 'BUS'; slotIndex: number }
  | { type: 'DRINK_WAITING'; partyId: string }
  | { type: 'DRINK_TABLE'; slotIndex: number }
  | { type: 'USE_PODIUM' }
  | { type: 'USE_VINYL' }
  | { type: 'USE_AWNING' }
  | { type: 'SERVE_DESSERT'; slotIndex: number }
  | { type: 'SERVE_TAPAS'; slotIndex: number }
  | { type: 'FIX_ELECTRICITY' }
  | { type: 'ANSWER_PHONE'; phoneOrderId: string }
  | { type: 'SERVE_PACKAGING' }
  | { type: 'MOVE_TO'; x: number; y: number; targetElevationY?: number }
  | {
      type: 'WALK_STATION';
      stationKind: StationWalkKind;
      slotIndex?: number;
      passSlotIndex?: number;
    };

export interface ServerWaypoint {
  x: number;
  y: number;
  elevationY?: number;
}

export type ServerDirection = 'up' | 'down' | 'left' | 'right';

export interface ServerWorkerState {
  x: number;
  y: number;
  elevationY: number;
  facing: 'left' | 'right';
  direction: ServerDirection;
  heldTrays: CookingTicket[];
  carryingDrink: boolean;
  carryingDessert: boolean;
  carryingTapas: boolean;
  activeTask: ServerTask | null;
  waypoints: ServerWaypoint[];
  taskWaitSec: number;
  taskQueue: ServerTask[];
  cameraFlashSec: number;
}

export interface ChefWorkerState {
  state: 'IDLE' | 'COOKING' | 'WALKING_TO_PASS' | 'WALKING_TO_STOVE';
  x: number;
  y: number;
  direction: ServerDirection;
  dishName: string | null;
  bellGlowSec: number;
  activeOrder: CookingTicket | null;
  carryingOrder: CookingTicket | null;
  targetPassSlot: number | null;
  orderQueue: CookingTicket[];
}

export interface InLevelUpgradesState {
  unlockedPassSlots: number;
  chefSpeedTier: 0 | 1 | 2;
  coolerCdTier: 0 | 1 | 2;
  podiumCdTier: 0 | 1 | 2;
  vinylCdTier: 0 | 1 | 2;
}

export interface InLevelUpgradeUnlocks {
  tables: boolean;
  chef: boolean;
  passSlots: boolean;
  drinkCooler: boolean;
  podium: boolean;
  vinylPlayer: boolean;
}

export type InLevelUpgradeAction =
  | { type: 'UNLOCK_TABLE'; slotIndex: number }
  | { type: 'UPGRADE_TABLE_SIZE'; slotIndex: number }
  | { type: 'UNLOCK_PASS_SLOT'; passSlotIndex?: number }
  | { type: 'CHEF_SPEED' }
  | { type: 'UPGRADE_COOLER_CD' }
  | { type: 'UPGRADE_PODIUM_CD' }
  | { type: 'UPGRADE_VINYL_CD' };
