import {
  ActivePhoneCall,
  ChainActionType,
  ChefWorkerState,
  CookingTicket,
  CustomerParty,
  InLevelUpgradesState,
  LevelConfig,
  PackagingOrderState,
  PatioWeatherState,
  ServerWorkerState,
  ShiftQuestEventDelta,
  TableSlot,
} from '../../types/game';
import { ResolvedUpgradeEffects } from '../../utils/progressStorage';
import { FloorSimState } from '../floorSimHelpers';
import {
  FloatingTipPopup,
  SmokePuffParticle,
} from '../floatingPopups';
import {
  FloorRoomLayoutCoords,
  FloorRoomSize,
} from '../../components/floor/floorCoords';
import { ObstacleRect } from '../floorPathfinding';
import type { FloorTopologyContext } from '../floorTopology';

export interface FloorTickContext {
  roomSize: FloorRoomSize;
  roomCoords: FloorRoomLayoutCoords;
  topology?: FloorTopologyContext;
  dt: number;
  slowPatienceDt: number;
  spawnDt: number;
  activeDeviceDt: number;
  serverDt: number;
  menuOpenNow: boolean;
  isPhoneMenuOpenNow: boolean;
  selectedSlotIndexNow: number | null;
  wiringModalNow: boolean;
  isMobileViewportNow: boolean;
  compactTableFront: boolean;
  infinitePatience: boolean;
  activeHeartIntervalSec: number;
  hasDrinkCooler: boolean;
  hasPodium: boolean;
  hasDessertStand: boolean;
  hasTapasStand: boolean;
  hasVinylPlayer: boolean;
  hasElectricityPanel: boolean;
  hasPhoneOrders: boolean;
  upgradeEffects: ResolvedUpgradeEffects;
  effectiveLevelConfig: LevelConfig;
  rng: () => number;
  totalTableParties: number;
  pendingParties: FloorSimState['pendingParties'];
  waitingQueue: CustomerParty[];
  slots: TableSlot[];
  passSlots: Array<CookingTicket | null>;
  chef: ChefWorkerState;
  server: ServerWorkerState;
  floatingPopups: FloatingTipPopup[];
  smokePuffs: SmokePuffParticle[];
  angryDepartures: number;
  electricityOutage: boolean;
  coolerReady: boolean;
  coolerCooldownSec: number;
  podiumReady: boolean;
  podiumCooldownSec: number;
  podiumActiveSec: number;
  vinylUsesRemaining: number;
  vinylActiveSec: number;
  vinylCooldownSec: number;
  inLevelUpgrades?: InLevelUpgradesState;
  stylistAvailable: boolean;
  stylistUsedCount: number;
  stylistMaxPerShift: number;
  stylistRespawnSec: number;
  stylistTargetFinishSec: number;
  elapsedShiftSec: number;
  hasIndoorPatio: boolean;
  patioWeather: PatioWeatherState;
  patioWeatherTimerSec: number;
  awningExtendedSec: number;
  awningCooldownSec: number;
  pendingPhoneCalls: number;
  phoneTriggerMilestones: FloorSimState['phoneTriggerMilestones'];
  activePhoneCall: ActivePhoneCall | null;
  packagingSlot: PackagingOrderState | null;
  skippedPhoneCalls: number;
  scoreDelta: number;
  tipsDelta: number;
  servedDelta: number;
  soundEvents: Array<() => void>;
  questEvents: ShiftQuestEventDelta;
  openMenuSlot: number | null;
  openPhoneMenu: boolean;
  openWiringModal: boolean;
  discreteDirty: boolean;
  extraObstacles: ObstacleRect[];
  createIncomingPhoneCall: (
    levelToUse: LevelConfig,
    heartIntervalSec: number,
    rng: () => number
  ) => ActivePhoneCall;
  advanceChain: (type: ChainActionType) => void;
}

export function bumpQuestEvent(
  ctx: FloorTickContext,
  key: keyof ShiftQuestEventDelta,
  amount: number = 1
): void {
  if (amount <= 0) return;
  ctx.questEvents[key] = (ctx.questEvents[key] ?? 0) + amount;
}
