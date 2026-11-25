import type { BistroColor, TableSlot } from '../../types/game';
import type { WorldWindowStyle } from '../../data/themes/types';
import type { RoomEditorTarget, WallSide } from '../customRoomLayout';
import type {
  ElevationMaterialStyle,
  FenceStyleId,
  RoomCustomizationExtra,
  StaircaseStyleId,
} from '../roomCustomizationTypes';
import {
  CROSS_WORLD_MATERIAL_SWATCHES,
  CrossWorldMaterialCategory,
} from './crossWorldMaterials';
import { CROSS_WORLD_PROP_REGISTRY } from './crossWorldPropRegistry';
import { FENCE_STYLE_CATALOG } from './fencePathSolver';
import { STAIRCASE_STYLE_CATALOG } from './stairPlacementSolver';
import {
  WINDOW_FRAME_AND_SHUTTER_SWATCHES,
  WORLD_WINDOW_STYLE_CATALOG,
} from './windowStyleCatalog';

export type PaintArcTarget =
  | { kind: 'FLOOR_MAIN'; canonX: number; canonY: number }
  | { kind: 'OBJECT'; target: RoomEditorTarget; canonX: number; canonY: number };

export type PaintSwatchPayload =
  | { kind: 'WALL_MAT'; wallId: string; swatchId: string }
  | { kind: 'TRIM_MAT'; swatchId: string }
  | { kind: 'OPENING_FRAME'; wallId: string; frameColor: string }
  | { kind: 'WALL_OPENING_STYLE'; wallId: string; openingId: string; windowStyle: WorldWindowStyle }
  | { kind: 'WALL_OPENING_COLOR'; wallId: string; openingId: string; colorHex: string }
  | { kind: 'WALL_ITEM_WIN_STYLE'; itemId: string; wall: WallSide; windowStyle: WorldWindowStyle }
  | { kind: 'WALL_ITEM_WIN_COLOR'; itemId: string; wall: WallSide; colorHex: string }
  | { kind: 'ELEV_FLOOR_MAT'; zoneId: string; swatchId: string }
  | { kind: 'ELEV_TRIM_STYLE'; zoneId: string; style: ElevationMaterialStyle }
  | { kind: 'ROOM_MAT'; category: CrossWorldMaterialCategory; swatchId: string }
  | { kind: 'SEAT_COLOR'; slotIndex: number; seatColor: BistroColor | null }
  | { kind: 'TABLE_CANDLE'; slotIndex: number }
  | { kind: 'FENCE_STYLE'; fenceId: string; styleId: FenceStyleId }
  | { kind: 'FENCE_TINT'; fenceId: string; tintHex: string | undefined }
  | { kind: 'STAIR_STYLE'; stairId: string; styleId: StaircaseStyleId }
  | { kind: 'STAIR_TINT'; stairId: string; tintHex: string | undefined }
  | { kind: 'PROP_VARIANT'; propId: string; variantId: string; accentHex: string }
  | { kind: 'PROP_TINT'; propId: string; tintHex: string | undefined };

export interface PaintArcSwatch {
  id: string;
  label: string;
  primaryHex: string;
  secondaryHex?: string;
  patternHint?: 'BRICK' | 'TILE' | 'SPLIT' | 'CANDLE' | 'SOLID';
  active?: boolean;
  payload: PaintSwatchPayload;
}

export interface ResolvedPaintArcPalette {
  title: string;
  outer: PaintArcSwatch[];
  inner: PaintArcSwatch[];
}

const SEAT_COLORS: ReadonlyArray<{
  seatColor: BistroColor | null;
  label: string;
  hex: string;
}> = [
  { seatColor: null, label: 'Natural', hex: '#D6C7B2' },
  { seatColor: 'CORAL', label: 'Coral', hex: '#F43F5E' },
  { seatColor: 'TEAL', label: 'Teal', hex: '#0D9488' },
  { seatColor: 'GOLD', label: 'Gold', hex: '#EAB308' },
  { seatColor: 'PLUM', label: 'Plum', hex: '#9333EA' },
  { seatColor: 'GREEN', label: 'Sage', hex: '#16A34A' },
];

const ACCENT_TINTS: ReadonlyArray<{ label: string; hex: string | undefined; dotHex: string }> = [
  { label: 'Original', hex: undefined, dotHex: '#F5E8D0' },
  { label: 'Terracotta', hex: '#C97544', dotHex: '#C97544' },
  { label: 'Espresso', hex: '#3B2331', dotHex: '#3B2331' },
  { label: 'Cream', hex: '#FFF8EB', dotHex: '#FFF8EB' },
  { label: 'Sage', hex: '#4A7B5E', dotHex: '#4A7B5E' },
  { label: 'Brass', hex: '#EAB308', dotHex: '#EAB308' },
  { label: 'Cobalt', hex: '#2563EB', dotHex: '#2563EB' },
];

function getSwatches(cat: CrossWorldMaterialCategory, limit = 12) {
  return CROSS_WORLD_MATERIAL_SWATCHES.filter((s) => s.category === cat).slice(0, limit);
}

function getSplitFloorSwatches() {
  const allFloors = CROSS_WORLD_MATERIAL_SWATCHES.filter((s) => s.category === 'FLOOR');
  const base = allFloors.filter((s) => !s.isUpgraded);
  const upgraded = allFloors.filter((s) => s.isUpgraded);
  return { base, upgraded };
}

/**
 * Resolves ONLY the contextual paint/material/style swatches valid for the exact clicked object,
 * including all 24+ Base & Upgraded world floor designs and all 8 unified World Window Styles!
 */
export function resolveContextualPaintSwatches(
  paintTarget: PaintArcTarget,
  slots: readonly TableSlot[],
  extra: RoomCustomizationExtra
): ResolvedPaintArcPalette | null {
  if (paintTarget.kind === 'FLOOR_MAIN') {
    const activeId = extra.activeMaterials?.floor;
    const { base, upgraded } = getSplitFloorSwatches();
    return {
      title: 'Floor Designs (Base & ★)',
      outer: base.map((s) => ({
        id: s.id,
        label: `${s.worldLabel} Floor`,
        primaryHex: s.primaryHex,
        secondaryHex: s.secondaryHex,
        patternHint: 'TILE',
        active: activeId === s.id,
        payload: { kind: 'ROOM_MAT', category: 'FLOOR', swatchId: s.id },
      })),
      inner: upgraded.map((s) => ({
        id: s.id,
        label: `${s.worldLabel} Deluxe`,
        primaryHex: s.primaryHex,
        secondaryHex: s.secondaryHex,
        patternHint: 'TILE',
        active: activeId === s.id,
        payload: { kind: 'ROOM_MAT', category: 'FLOOR', swatchId: s.id },
      })),
    };
  }

  const t = paintTarget.target;

  if (t.kind === 'WALL_OPENING') {
    const panel = extra.wallPanels?.find((w) => w.id === t.wallId);
    const op = panel?.openings?.find((o) => o.id === t.openingId);
    if (!op) return null;
    if (op.kind === 'ARCHWAY') {
      return {
        title: 'Archway Trim',
        outer: WINDOW_FRAME_AND_SHUTTER_SWATCHES.map((c) => ({
          id: `arch_${c.id}`,
          label: c.label.replace('Frame', 'Arch'),
          primaryHex: c.hex,
          patternHint: 'SOLID',
          active: op.frameColor === c.hex,
          payload: { kind: 'WALL_OPENING_COLOR', wallId: t.wallId, openingId: t.openingId, colorHex: c.hex },
        })),
        inner: [],
      };
    }
    return {
      title: 'Wall Window Style',
      outer: WORLD_WINDOW_STYLE_CATALOG.map((ws) => ({
        id: `wo_style_${ws.id}`,
        label: ws.label,
        primaryHex: ws.primaryHex,
        secondaryHex: ws.secondaryHex,
        patternHint: 'SPLIT',
        active: (op.windowStyle ?? 'café') === ws.id,
        payload: { kind: 'WALL_OPENING_STYLE', wallId: t.wallId, openingId: t.openingId, windowStyle: ws.id },
      })),
      inner: WINDOW_FRAME_AND_SHUTTER_SWATCHES.map((c) => ({
        id: `wo_col_${c.id}`,
        label: c.label,
        primaryHex: c.hex,
        patternHint: 'SOLID',
        active: op.frameColor === c.hex,
        payload: { kind: 'WALL_OPENING_COLOR', wallId: t.wallId, openingId: t.openingId, colorHex: c.hex },
      })),
    };
  }

  if (t.kind === 'WALL_ITEM' && t.itemId.startsWith('window_3d_')) {
    return {
      title: 'Scenic Window Style',
      outer: WORLD_WINDOW_STYLE_CATALOG.map((ws) => ({
        id: `sw_style_${ws.id}`,
        label: ws.label,
        primaryHex: ws.primaryHex,
        secondaryHex: ws.secondaryHex,
        patternHint: 'SPLIT',
        payload: { kind: 'WALL_ITEM_WIN_STYLE', itemId: t.itemId, wall: t.wall, windowStyle: ws.id },
      })),
      inner: WINDOW_FRAME_AND_SHUTTER_SWATCHES.map((c) => ({
        id: `sw_col_${c.id}`,
        label: c.label,
        primaryHex: c.hex,
        patternHint: 'SOLID',
        payload: { kind: 'WALL_ITEM_WIN_COLOR', itemId: t.itemId, wall: t.wall, colorHex: c.hex },
      })),
    };
  }

  if (t.kind === 'WALL_PANEL') {
    const panel = extra.wallPanels?.find((w) => w.id === t.wallId);
    const activeWall = panel?.wallMaterialId ?? extra.activeMaterials?.wall;
    const activeTrim = extra.activeMaterials?.trim;
    return {
      title: 'Wall Finish',
      outer: getSwatches('WALL', 12).map((s) => ({
        id: s.id,
        label: `${s.worldLabel} Wall`,
        primaryHex: s.primaryHex,
        secondaryHex: s.secondaryHex,
        patternHint: 'BRICK',
        active: activeWall === s.id,
        payload: { kind: 'WALL_MAT', wallId: t.wallId, swatchId: s.id },
      })),
      inner: getSwatches('TRIM', 6).map((s) => ({
        id: s.id,
        label: `${s.worldLabel} Trim`,
        primaryHex: s.primaryHex,
        secondaryHex: s.secondaryHex,
        patternHint: 'SPLIT',
        active: activeTrim === s.id,
        payload: { kind: 'TRIM_MAT', swatchId: s.id },
      })),
    };
  }

  if (t.kind === 'ELEVATION') {
    const ez = extra.elevationZones.find((z) => z.id === t.zoneId);
    const activeFloor = ez?.floorMaterialId ?? extra.activeMaterials?.floor;
    const { base, upgraded } = getSplitFloorSwatches();
    return {
      title: ez?.isFreeFloor ? 'Floor Designs (Base & ★)' : 'Deck Floor (Base & ★)',
      outer: base.map((s) => ({
        id: s.id,
        label: `${s.worldLabel} Floor`,
        primaryHex: s.primaryHex,
        secondaryHex: s.secondaryHex,
        patternHint: 'TILE',
        active: activeFloor === s.id,
        payload: { kind: 'ELEV_FLOOR_MAT', zoneId: t.zoneId, swatchId: s.id },
      })),
      inner: upgraded.map((s) => ({
        id: s.id,
        label: `${s.worldLabel} Deluxe`,
        primaryHex: s.primaryHex,
        secondaryHex: s.secondaryHex,
        patternHint: 'TILE',
        active: activeFloor === s.id,
        payload: { kind: 'ELEV_FLOOR_MAT', zoneId: t.zoneId, swatchId: s.id },
      })),
    };
  }

  if (t.kind === 'TABLE') {
    const slot = slots[t.slotIndex];
    const curSeat = slot?.seatColors[0] ?? null;
    const activeTableMat = extra.activeMaterials?.table;
    return {
      title: 'Table & Seats',
      outer: [
        ...SEAT_COLORS.map((c) => ({
          id: `seat_${c.label}`,
          label: `${c.label} Seat`,
          primaryHex: c.hex,
          patternHint: 'SOLID' as const,
          active: curSeat === c.seatColor,
          payload: { kind: 'SEAT_COLOR' as const, slotIndex: t.slotIndex, seatColor: c.seatColor },
        })),
        {
          id: 'table_candle',
          label: slot?.isDecorated ? 'Remove Candle' : 'Add Candle',
          primaryHex: '#FDE047',
          secondaryHex: '#F97316',
          patternHint: 'CANDLE' as const,
          active: Boolean(slot?.isDecorated),
          payload: { kind: 'TABLE_CANDLE' as const, slotIndex: t.slotIndex },
        },
      ],
      inner: getSwatches('TABLE', 8).map((s) => ({
        id: s.id,
        label: `${s.worldLabel} Wood`,
        primaryHex: s.primaryHex,
        secondaryHex: s.secondaryHex,
        patternHint: 'SPLIT',
        active: activeTableMat === s.id,
        payload: { kind: 'ROOM_MAT', category: 'TABLE', swatchId: s.id },
      })),
    };
  }

  if (t.kind === 'FENCE') {
    const fc = extra.fences?.find((f) => f.id === t.fenceId);
    return {
      title: 'Fence Design',
      outer: FENCE_STYLE_CATALOG.map((spec) => ({
        id: spec.id,
        label: spec.label,
        primaryHex: spec.primaryHex,
        secondaryHex: spec.accentHex,
        patternHint: 'SPLIT',
        active: fc?.styleId === spec.id,
        payload: { kind: 'FENCE_STYLE', fenceId: t.fenceId, styleId: spec.id },
      })),
      inner: ACCENT_TINTS.map((c) => ({
        id: `ftint_${c.label}`,
        label: `${c.label} Tint`,
        primaryHex: c.dotHex,
        patternHint: 'SOLID',
        active: fc?.tintHex === c.hex,
        payload: { kind: 'FENCE_TINT', fenceId: t.fenceId, tintHex: c.hex },
      })),
    };
  }

  if (t.kind === 'STAIR') {
    const st = extra.staircases?.find((s) => s.id === t.stairId);
    return {
      title: 'Staircase Design',
      outer: STAIRCASE_STYLE_CATALOG.map((spec) => ({
        id: spec.id,
        label: spec.label,
        primaryHex: spec.treadHex,
        secondaryHex: spec.runnerHex ?? spec.railHex,
        patternHint: 'SPLIT',
        active: st?.styleId === spec.id,
        payload: { kind: 'STAIR_STYLE', stairId: t.stairId, styleId: spec.id },
      })),
      inner: ACCENT_TINTS.map((c) => ({
        id: `stint_${c.label}`,
        label: `${c.label} Tread`,
        primaryHex: c.dotHex,
        patternHint: 'SOLID',
        active: st?.tintHex === c.hex,
        payload: { kind: 'STAIR_TINT', stairId: t.stairId, tintHex: c.hex },
      })),
    };
  }

  if (t.kind === 'PROP') {
    const prop = extra.customProps.find((p) => p.id === t.propId);
    if (!prop) return null;
    const variants = CROSS_WORLD_PROP_REGISTRY.filter((e) => e.baseKind === prop.kind);
    return {
      title: 'Prop Style',
      outer: variants.map((v) => ({
        id: v.id,
        label: `${v.originLabel}`,
        primaryHex: v.accentHex,
        secondaryHex: v.secondaryHex,
        patternHint: 'SPLIT',
        active: prop.variantId === v.id,
        payload: { kind: 'PROP_VARIANT', propId: t.propId, variantId: v.id, accentHex: v.accentHex },
      })),
      inner: ACCENT_TINTS.map((c) => ({
        id: `ptint_${c.label}`,
        label: `${c.label} Tint`,
        primaryHex: c.dotHex,
        patternHint: 'SOLID',
        active: prop.tintHex === c.hex,
        payload: { kind: 'PROP_TINT', propId: t.propId, tintHex: c.hex },
      })),
    };
  }

  if (t.kind === 'DECOR_ZONE' && t.decorId === 'middleCarpet') {
    const activeRug = extra.activeMaterials?.rug;
    return {
      title: 'Center Rug',
      outer: getSwatches('RUG', 12).map((s) => ({
        id: s.id,
        label: `${s.worldLabel} Rug`,
        primaryHex: s.primaryHex,
        secondaryHex: s.secondaryHex,
        patternHint: 'SPLIT',
        active: activeRug === s.id,
        payload: { kind: 'ROOM_MAT', category: 'RUG', swatchId: s.id },
      })),
      inner: [],
    };
  }

  if (t.kind === 'WAITING_LINE') {
    const activeWaiting = extra.activeMaterials?.waiting;
    return {
      title: 'Waiting Carpet',
      outer: getSwatches('WAITING', 12).map((s) => ({
        id: s.id,
        label: `${s.worldLabel} Carpet`,
        primaryHex: s.primaryHex,
        secondaryHex: s.secondaryHex,
        patternHint: 'SPLIT',
        active: activeWaiting === s.id,
        payload: { kind: 'ROOM_MAT', category: 'WAITING', swatchId: s.id },
      })),
      inner: [],
    };
  }

  return null;
}
