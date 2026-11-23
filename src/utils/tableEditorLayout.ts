export {
  clampPointInsideContour,
  clampTablePosition,
  createBlankTableSlot,
  getContourBoundingBox,
  getEditorStationObstacles,
  getEffectiveWalkBounds,
  getTablePlacementBounds,
  reindexTableSlots,
  resizeTableSlot,
} from './tableEditorBounds';
export type { ContourPolygon } from './tableEditorBounds';
export type { TableSlotValidation, TableLayoutValidationSummary } from './tableEditorValidation';
export { validateTableLayout } from './tableEditorValidation';
export type { TableEditorPresetId } from './tableEditorPresetsAndArrange';
export {
  autoArrangeTables,
  buildTableEditorPreset,
  findOpenSpotForNewTable,
} from './tableEditorPresetsAndArrange';
