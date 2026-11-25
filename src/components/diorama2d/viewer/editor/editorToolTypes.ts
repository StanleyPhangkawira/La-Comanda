import type { BistroColor, TableCapacity } from '../../../../types/game';
import type { RoomEditorTarget } from '../../../../utils/customRoomLayout';
import type {
  ElevationMaterialStyle,
  PlaceablePropKind,
  StaircaseStyleId,
  TableSeatingStyle,
  WallOpeningKind,
} from '../../../../utils/roomCustomizationTypes';
import type { CrossWorldMaterialCategory } from '../../../../utils/editor/crossWorldMaterials';
import type { CrossWorldPropEntry } from '../../../../utils/editor/crossWorldPropRegistry';

export type RoomEditorToolMode =
  | 'MOVE'
  | 'BUILD'
  | 'TABLES'
  | 'PROPS'
  | 'PAINT'
  | 'CLONE'
  | 'ERASE';

export type BuildBrushKind =
  | 'SELECT'
  | 'FREE_FLOOR'
  | 'ADD_ROOM'
  | 'CARVE_ROOM'
  | 'WALL'
  | 'STAIR'
  | 'FENCE'
  | 'WINDOW'
  | 'ARCHWAY'
  | 'RAISED_DECK'
  | 'SUNKEN_BAY'
  | 'MEZZ_WING'
  | 'ARCH_WING';

export interface TableBrushSpec {
  id: string;
  label: string;
  capacity: TableCapacity;
  seatingStyle: TableSeatingStyle;
  isCounterBar?: boolean;
  seatColor?: BistroColor | null;
}

export type PaintBrushCategory = 'SEAT' | CrossWorldMaterialCategory;

export interface PaintBrushSpec {
  category: PaintBrushCategory;
  label: string;
  hex: string;
  secondaryHex?: string;
  swatchId?: string;
  seatColor?: BistroColor | null;
}

export interface EditorGhostBrushPayload {
  visible: boolean;
  kind: 'TABLE' | 'PROP' | 'DECK' | 'WING' | 'RING' | 'WALL' | 'CELL' | 'OPENING' | 'STAIR';
  x: number;
  y: number;
  elevationY: number;
  w: number;
  d: number;
  valid: boolean;
  rotation: number;
  /** Optional specifics so the 3D ghost builds a true furniture/prop/deck silhouette. */
  tableCapacity?: TableCapacity;
  tableSeatingStyle?: TableSeatingStyle;
  isCounterBar?: boolean;
  propKind?: PlaceablePropKind;
  openingKind?: WallOpeningKind;
  stairStyleId?: StaircaseStyleId;
  deckElevation?: number;
  deckHasSteps?: boolean;
  deckHasRailing?: boolean;
  tintHex?: string;
}

export interface EditorTactileFxEvent {
  id: number;
  kind: 'STAMP' | 'STRETCH' | 'PAINT' | 'TOSS';
  canonX: number;
  canonY: number;
  elevY: number;
  colorHex: string;
  /** Optional target identifier for squash-and-stretch spring bounce. */
  targetKey?: string;
  /** Optional neighboring target keys to play a secondary ripple-adaptation bounce. */
  rippleKeys?: string[];
}

export interface EditorDragGuides {
  snapX?: number | null;
  snapY?: number | null;
  pinchX?: number | null;
  pinchY?: number | null;
  guideElevY?: number;
  isTossReady?: boolean;
  tossTargetKey?: string | null;
  draggingTargetKey?: string | null;
  hoveredTargetKey?: string | null;
  selectedTargetKey?: string | null;
}

export interface EditorHoverWhisper {
  target: RoomEditorTarget;
  label: string;
  sublabel?: string;
  clientX: number;
  clientY: number;
  accentHex?: string;
}

export interface EditorRadialAnchor {
  target: RoomEditorTarget;
  screenX: number;
  screenY: number;
}

export interface EditorPaintDeckRect {
  startX: number;
  startY: number;
  currX: number;
  currY: number;
  brush?: BuildBrushKind;
  materialStyle?: ElevationMaterialStyle;
}

export const TABLE_BRUSH_CATALOG: readonly TableBrushSpec[] = [
  { id: 'tbl-2p', label: '2-Top', capacity: 2, seatingStyle: 'STANDARD' },
  { id: 'tbl-4p', label: '4-Top', capacity: 4, seatingStyle: 'STANDARD' },
  { id: 'tbl-6p', label: '6-Top', capacity: 6, seatingStyle: 'STANDARD' },
  { id: 'tbl-8p', label: '8-Bar', capacity: 8, seatingStyle: 'STANDARD', isCounterBar: true },
];

export const SEAT_PAINT_SWATCHES: ReadonlyArray<{
  seatColor: BistroColor | null;
  label: string;
  hex: string;
  ringHex: string;
}> = [
  { seatColor: null, label: 'Natural', hex: '#D6C7B2', ringHex: '#9E8D78' },
  { seatColor: 'CORAL', label: 'Coral', hex: '#F43F5E', ringHex: '#FDA4AF' },
  { seatColor: 'TEAL', label: 'Teal', hex: '#0D9488', ringHex: '#5EEAD4' },
  { seatColor: 'GOLD', label: 'Gold', hex: '#EAB308', ringHex: '#FEF08A' },
  { seatColor: 'PLUM', label: 'Plum', hex: '#9333EA', ringHex: '#D8B4FE' },
  { seatColor: 'GREEN', label: 'Sage', hex: '#16A34A', ringHex: '#86EFAC' },
];

export function makeEditorTargetKey(target: RoomEditorTarget | null): string | null {
  if (!target) return null;
  if (target.kind === 'TABLE') return `table:${target.slotIndex}`;
  if (target.kind === 'PROP') return `prop:${target.propId}`;
  if (target.kind === 'ELEVATION') return `elev:${target.zoneId}`;
  if (target.kind === 'STATION') return `station:${target.stationId}`;
  if (target.kind === 'WALL_ITEM') return `wall:${target.itemId}`;
  if (target.kind === 'DECOR_ZONE') return `decor:${target.decorId}`;
  if (target.kind === 'ROOM_EDGE') return `edge:${target.edge}`;
  if (target.kind === 'WALL_PANEL') return `wall_panel:${target.wallId}`;
  if (target.kind === 'WALL_OPENING') return `wall_opening:${target.wallId}:${target.openingId}`;
  if (target.kind === 'STAIR') return `stair:${target.stairId}`;
  if (target.kind === 'FENCE') return `fence:${target.fenceId}`;
  return target.kind.toLowerCase();
}

export function getPropEntryDisplayName(entry: CrossWorldPropEntry): string {
  const baseLabel: Record<PlaceablePropKind, string> = {
    PLANTER: 'Planter',
    AQUARIUM_TANK: 'Aquarium',
    RUG: 'Rug',
    PARTITION: 'Divider',
    LAMP_POST: 'Lamp',
    LOUNGE_SOFA: 'Sofa',
  };
  return `${entry.originLabel} ${baseLabel[entry.baseKind]}`;
}
