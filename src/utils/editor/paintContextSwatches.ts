import type { BistroColor, TableSlot } from '../../types/game';
import type { WorldWindowStyle } from '../../data/themes/types';
import type { CustomRoomLayout, RoomEditorTarget, WallSide } from '../customRoomLayout';
import type {
  ElevationMaterialStyle,
  FenceStyleId,
  FloorSlabRailingMode,
  FloorSlabSupportStyle,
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
  getSplitFloorSwatches,
  resolveArchitecturalPaintSwatches,
} from './paintArchSwatches';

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
  | { kind: 'ELEV_FASCIA_HEX'; zoneId: string; fasciaHex: string | undefined }
  | { kind: 'ELEV_SUPPORT_STYLE'; zoneId: string; supportStyle: FloorSlabSupportStyle }
  | { kind: 'ELEV_RAILING_STYLE'; zoneId: string; railingMode: FloorSlabRailingMode; railingStyleId?: FenceStyleId }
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

export interface PaintArcTab {
  id: string;
  label: string;
  outer: PaintArcSwatch[];
  inner: PaintArcSwatch[];
}

export interface ResolvedPaintArcPalette {
  title: string;
  outer: PaintArcSwatch[];
  inner: PaintArcSwatch[];
  tabs?: PaintArcTab[];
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

/**
 * Resolves ONLY the contextual paint/material/style swatches valid for the exact clicked object,
 * including all 24+ Base & Upgraded world floor designs, FloorSlab fascia/support/rail tabs,
 * and all 8 unified World Window Styles!
 */
export function resolveContextualPaintSwatches(
  paintTarget: PaintArcTarget,
  slots: readonly TableSlot[],
  extra: RoomCustomizationExtra,
  customLayout?: CustomRoomLayout | null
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
  const archPal = resolveArchitecturalPaintSwatches(t, extra, customLayout);
  if (archPal) return archPal;

  if (t.kind === 'TABLE') {
    const slot = slots[t.slotIndex];
    const curSeat = slot?.seatColors[0] ?? null;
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
      inner: [],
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
