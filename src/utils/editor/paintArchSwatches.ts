import type { CustomRoomLayout, RoomEditorTarget, WallSide } from '../customRoomLayout';
import type { WorldWindowStyle } from '../../data/themes/types';
import type {
  ElevationMaterialStyle,
  FloorSlabRailingMode,
  FloorSlabSupportStyle,
  FenceStyleId,
  RoomCustomizationExtra,
} from '../roomCustomizationTypes';
import {
  CROSS_WORLD_MATERIAL_SWATCHES,
  CrossWorldMaterialCategory,
} from './crossWorldMaterials';
import { FENCE_STYLE_CATALOG } from './fencePathSolver';
import {
  WINDOW_FRAME_AND_SHUTTER_SWATCHES,
  WORLD_WINDOW_STYLE_CATALOG,
} from './windowStyleCatalog';
import type {
  PaintArcSwatch,
  PaintArcTab,
  ResolvedPaintArcPalette,
} from './paintContextSwatches';

const TRIM_STYLE_OPTIONS: ReadonlyArray<{
  style: ElevationMaterialStyle;
  label: string;
  primaryHex: string;
  secondaryHex: string;
}> = [
  { style: 'WOOD_DECK', label: 'Warm Timber Trim', primaryHex: '#9A6B47', secondaryHex: '#5E3B22' },
  { style: 'STONE_TERRACE', label: 'Carved Stone Trim', primaryHex: '#8E8B82', secondaryHex: '#57534E' },
  { style: 'BRASS_MEZZANINE', label: 'Gilded Brass Trim', primaryHex: '#D4A843', secondaryHex: '#4A321F' },
  { style: 'GLASS_SKY', label: 'Frosted Glass Trim', primaryHex: '#93C5FD', secondaryHex: '#334155' },
];

const FASCIA_COLORS: ReadonlyArray<{ id: string; label: string; hex: string | undefined; dotHex: string }> = [
  { id: 'def', label: 'Default Fascia', hex: undefined, dotHex: '#C8A986' },
  { id: 'cream', label: 'Cream Plaster', hex: '#F3E8D6', dotHex: '#F3E8D6' },
  { id: 'terra', label: 'Terracotta Fascia', hex: '#C97544', dotHex: '#C97544' },
  { id: 'espresso', label: 'Espresso Fascia', hex: '#3B2331', dotHex: '#3B2331' },
  { id: 'sage', label: 'Sage Fascia', hex: '#4A7B5E', dotHex: '#4A7B5E' },
  { id: 'slate', label: 'Slate Stone', hex: '#475569', dotHex: '#475569' },
  { id: 'brass', label: 'Antique Brass', hex: '#CA8A04', dotHex: '#CA8A04' },
  { id: 'cobalt', label: 'Cobalt Trim', hex: '#2563EB', dotHex: '#2563EB' },
];

const SUPPORT_STYLE_OPTIONS: ReadonlyArray<{
  style: FloorSlabSupportStyle;
  label: string;
  primaryHex: string;
  secondaryHex: string;
}> = [
  { style: 'AUTO', label: 'Auto Supports', primaryHex: '#F59E0B', secondaryHex: '#78350F' },
  { style: 'SOLID', label: 'Solid Plinth', primaryHex: '#94A3B8', secondaryHex: '#334155' },
  { style: 'SUPPORTS', label: 'Corner Pillars', primaryHex: '#D4A843', secondaryHex: '#57534E' },
  { style: 'FLOATING', label: 'Floating Cantilever', primaryHex: '#38BDF8', secondaryHex: '#0F172A' },
];

function getWallSwatches(cat: CrossWorldMaterialCategory, limit = 12) {
  return CROSS_WORLD_MATERIAL_SWATCHES.filter((s) => s.category === cat).slice(0, limit);
}

export function getSplitFloorSwatches() {
  const allFloors = CROSS_WORLD_MATERIAL_SWATCHES.filter((s) => s.category === 'FLOOR');
  const base = allFloors.filter((s) => !s.isUpgraded);
  const upgraded = allFloors.filter((s) => s.isUpgraded);
  return { base, upgraded };
}

/**
 * Resolves Paint Arc swatches for architectural elements:
 * `WALL_OPENING`, `WALL_ITEM` (Scenic Windows), `WALL_PANEL`, and `ELEVATION` / `FloorSlab`
 * (Surface Tile, Fascia/Trim Color, Support Style `Solid/Pillars/Floating`, and Auto-Railing Style).
 */
export function resolveArchitecturalPaintSwatches(
  t: RoomEditorTarget,
  extra: RoomCustomizationExtra,
  customLayout?: CustomRoomLayout | null
): ResolvedPaintArcPalette | null {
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
    const wi = customLayout?.wallItems?.[t.itemId];
    return {
      title: 'Scenic Window Style',
      outer: WORLD_WINDOW_STYLE_CATALOG.map((ws) => ({
        id: `sw_style_${ws.id}`,
        label: ws.label,
        primaryHex: ws.primaryHex,
        secondaryHex: ws.secondaryHex,
        patternHint: 'SPLIT',
        active: (wi?.windowStyle ?? 'café') === ws.id,
        payload: { kind: 'WALL_ITEM_WIN_STYLE', itemId: t.itemId, wall: t.wall, windowStyle: ws.id as WorldWindowStyle },
      })),
      inner: WINDOW_FRAME_AND_SHUTTER_SWATCHES.map((c) => ({
        id: `sw_col_${c.id}`,
        label: c.label,
        primaryHex: c.hex,
        patternHint: 'SOLID',
        active: wi?.frameColor === c.hex || wi?.shutterColor === c.hex,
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
      outer: getWallSwatches('WALL', 12).map((s) => ({
        id: s.id,
        label: `${s.worldLabel} Wall`,
        primaryHex: s.primaryHex,
        secondaryHex: s.secondaryHex,
        patternHint: 'BRICK',
        active: activeWall === s.id,
        payload: { kind: 'WALL_MAT', wallId: t.wallId, swatchId: s.id },
      })),
      inner: getWallSwatches('TRIM', 6).map((s) => ({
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
    const slab = extra.floorSlabs?.find((s) => s.id === t.zoneId);
    const ez = extra.elevationZones.find((z) => z.id === t.zoneId);
    const activeFloor = slab?.floorMaterialId ?? ez?.floorMaterialId ?? extra.activeMaterials?.floor;
    const activeMatStyle = slab?.materialStyle ?? ez?.materialStyle;
    const activeFascia = slab?.fasciaHex;
    const activeSupport: FloorSlabSupportStyle =
      slab?.supportStyle ??
      (ez?.supportStyle === 'SOLID' || ez?.supportStyle === 'SUPPORTS' ? ez.supportStyle : 'AUTO');
    const activeRailMode: FloorSlabRailingMode =
      slab?.railingMode ?? (ez?.hasRailing ? 'AUTO' : 'NONE');
    const activeRailStyle: FenceStyleId | undefined = slab?.railingStyleId;
    const { base, upgraded } = getSplitFloorSwatches();

    const surfaceOuter: PaintArcSwatch[] = base.map((s) => ({
      id: s.id,
      label: `${s.worldLabel} Floor`,
      primaryHex: s.primaryHex,
      secondaryHex: s.secondaryHex,
      patternHint: 'TILE',
      active: activeFloor === s.id,
      payload: { kind: 'ELEV_FLOOR_MAT', zoneId: t.zoneId, swatchId: s.id },
    }));
    const surfaceInner: PaintArcSwatch[] = upgraded.map((s) => ({
      id: s.id,
      label: `${s.worldLabel} Deluxe`,
      primaryHex: s.primaryHex,
      secondaryHex: s.secondaryHex,
      patternHint: 'TILE',
      active: activeFloor === s.id,
      payload: { kind: 'ELEV_FLOOR_MAT', zoneId: t.zoneId, swatchId: s.id },
    }));

    const trimOuter: PaintArcSwatch[] = FASCIA_COLORS.map((c) => ({
      id: `efascia_${c.id}`,
      label: c.label,
      primaryHex: c.dotHex,
      patternHint: 'SOLID',
      active: activeFascia === c.hex,
      payload: { kind: 'ELEV_FASCIA_HEX', zoneId: t.zoneId, fasciaHex: c.hex },
    }));
    const trimInner: PaintArcSwatch[] = TRIM_STYLE_OPTIONS.map((opt) => ({
      id: `etrim_${opt.style}`,
      label: opt.label,
      primaryHex: opt.primaryHex,
      secondaryHex: opt.secondaryHex,
      patternHint: 'SPLIT',
      active: activeMatStyle === opt.style,
      payload: { kind: 'ELEV_TRIM_STYLE', zoneId: t.zoneId, style: opt.style },
    }));

    const railOuter: PaintArcSwatch[] = [
      {
        id: 'erail_none',
        label: 'No Auto-Railing',
        primaryHex: '#475569',
        secondaryHex: '#0F172A',
        patternHint: 'SPLIT',
        active: activeRailMode === 'NONE',
        payload: { kind: 'ELEV_RAILING_STYLE', zoneId: t.zoneId, railingMode: 'NONE' },
      },
      ...FENCE_STYLE_CATALOG.map((spec) => ({
        id: `erail_${spec.id}`,
        label: `${spec.shortLabel} Rail`,
        primaryHex: spec.primaryHex,
        secondaryHex: spec.accentHex,
        patternHint: 'SPLIT' as const,
        active: activeRailMode !== 'NONE' && (activeRailStyle ?? 'fence_wrought_iron') === spec.id,
        payload: {
          kind: 'ELEV_RAILING_STYLE' as const,
          zoneId: t.zoneId,
          railingMode: 'AUTO' as const,
          railingStyleId: spec.id,
        },
      })),
    ];
    const supportInner: PaintArcSwatch[] = SUPPORT_STYLE_OPTIONS.map((sup) => ({
      id: `esup_${sup.style}`,
      label: sup.label,
      primaryHex: sup.primaryHex,
      secondaryHex: sup.secondaryHex,
      patternHint: 'SPLIT',
      active: activeSupport === sup.style,
      payload: { kind: 'ELEV_SUPPORT_STYLE', zoneId: t.zoneId, supportStyle: sup.style },
    }));

    const tabs: PaintArcTab[] = [
      { id: 'surface', label: 'Surface', outer: surfaceOuter, inner: surfaceInner },
      { id: 'trim', label: 'Trim', outer: trimOuter, inner: trimInner },
      { id: 'structure', label: 'Supports & Rail', outer: railOuter, inner: supportInner },
    ];

    return {
      title: ez?.isFreeFloor || slab?.kind === 'UPPER' || slab?.kind === 'GROUND'
        ? 'Floor Designs (Base & ★)'
        : 'Deck Floor (Base & ★)',
      outer: surfaceOuter,
      inner: surfaceInner,
      tabs,
    };
  }

  return null;
}

export type { WallSide };
