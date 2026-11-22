export type { ObstacleRect } from './floorPathfinding';
export {
  TAKEOUT_STATIONS_OBSTACLE,
  computeOrthogonalPath,
  getTableServiceAnchor,
  resolveWalkableFloorPoint,
} from './floorPathfinding';

export {
  CUSTOMER_NAMES,
  BISTRO_COLORS,
  BISTRO_COLOR_THEMES,
  getUnlockedColorsForLevel,
  ARCHETYPE_RULES,
  getUnlockedArchetypesForLevel,
  pickArchetypeForParty,
  pickPartyCustomerColors,
} from './progression/colorAndArchetypeRules';
export type {
  BistroColorTheme,
  ArchetypeRuleSpec,
} from './progression/colorAndArchetypeRules';

export {
  createInitialSeatedSlots,
  snapPartyToClosestChair,
  rotateSeatedSlotsClockwise,
  rotateSeatedSlotsCounterClockwise,
  rotatePartyCustomers,
  rotatePartyCustomersCounterClockwise,
  createSeededRng,
} from './progression/seatingRotation';

export {
  getLayoutForShiftNumber,
  getTableLayoutForCustomSession,
  getTableLayoutForLevel,
  buildInitialTableSlots,
} from './progression/shiftTableLayouts';

export { computeLevelFloorDiff } from './progression/levelFloorDiff';
export type {
  TableDiffEntry,
  LevelFloorDiffSummary,
} from './progression/levelFloorDiff';

export {
  buildDailyPartySizeQueue,
  getBalancedPartyIntervalMs,
} from './progression/partyQueuePacing';
