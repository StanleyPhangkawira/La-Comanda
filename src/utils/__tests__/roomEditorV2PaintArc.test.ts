import { describe, expect, it } from 'vitest';
import { resolveContextualPaintSwatches } from '../editor/paintContextSwatches';
import { createDefaultRoomCustomizationExtra } from '../roomCustomizationTypes';
import type { TableSlot } from '../../types/game';

describe('Room Editor V2 Milestone 6 — Contextual Curved Paint Swatch Arc', () => {
  it('returns strictly object-appropriate swatches for walls, floors, tables, fences, stairs, props, and rugs', () => {
    const extra = {
      ...createDefaultRoomCustomizationExtra(),
      wallPanels: [
        {
          id: 'wall_back',
          x: 720,
          y: 74,
          length: 1416,
          bottomY: 0,
          height: 1120,
          thickness: 24,
          rotationY: 0,
          openings: [{ id: 'op1', kind: 'WINDOW' as const, offsetAlong: 0, width: 108, sillY: 120, height: 128 }],
        },
      ],
      elevationZones: [
        {
          id: 'slab_1',
          label: 'Floor Slab',
          x: 600,
          y: 400,
          w: 240,
          d: 180,
          elevation: 64,
          hasSteps: false,
          hasRailing: false,
          materialStyle: 'WOOD_DECK' as const,
          isFreeFloor: true,
        },
      ],
      fences: [
        {
          id: 'fc_1',
          styleId: 'fence_vip_velvet' as const,
          points: [
            { x: 300, y: 300 },
            { x: 460, y: 300 },
          ],
          elevationY: 0,
        },
      ],
      staircases: [
        {
          id: 'st_1',
          styleId: 'stair_w3' as const,
          x: 600,
          y: 520,
          width: 96,
          run: 148,
          bottomY: 0,
          topY: 128,
          rotationY: 0,
        },
      ],
      customProps: [
        {
          id: 'p_1',
          kind: 'PLANTER' as const,
          x: 500,
          y: 400,
          rotation: 0,
          scale: 1,
        },
      ],
    };

    const slots: TableSlot[] = [
      {
        slotIndex: 0,
        x: 500,
        y: 320,
        capacity: 4,
        seatColors: ['CORAL', 'CORAL', 'CORAL', 'CORAL'],
        isDecorated: false,
        party: null,
        status: 'EMPTY',
        statusTimer: 0,
        statusDuration: 0,
        dirtyPlates: 0,
      } as unknown as TableSlot,
    ];

    // Main floor -> 12+ base world floor tiles (outer) + 12 upgraded world floor tiles (inner)
    const floorPal = resolveContextualPaintSwatches({ kind: 'FLOOR_MAIN', canonX: 720, canonY: 436 }, slots, extra);
    expect(floorPal?.outer.length).toBeGreaterThanOrEqual(12);
    expect(floorPal?.inner).toHaveLength(12);
    expect(floorPal?.outer.every((s) => s.payload.kind === 'ROOM_MAT')).toBe(true);
    expect(floorPal?.inner.every((s) => s.payload.kind === 'ROOM_MAT')).toBe(true);

    // Wall panel -> 12 wall masonry textures + trim finishes
    const wallPal = resolveContextualPaintSwatches(
      { kind: 'OBJECT', target: { kind: 'WALL_PANEL', wallId: 'wall_back' }, canonX: 720, canonY: 74 },
      slots,
      extra
    );
    expect(wallPal?.outer).toHaveLength(12);
    expect(wallPal?.inner.some((s) => s.payload.kind === 'TRIM_MAT')).toBe(true);

    // Wall Window (carved WALL_OPENING) -> all 8 world window styles + frame colors
    const wallWinPal = resolveContextualPaintSwatches(
      {
        kind: 'OBJECT',
        target: { kind: 'WALL_OPENING', wallId: 'wall_back', openingId: 'op1' },
        canonX: 720,
        canonY: 74,
      },
      slots,
      extra
    );
    expect(wallWinPal?.outer).toHaveLength(8);
    expect(wallWinPal?.outer.every((s) => s.payload.kind === 'WALL_OPENING_STYLE')).toBe(true);
    expect(wallWinPal?.inner.some((s) => s.payload.kind === 'WALL_OPENING_COLOR')).toBe(true);

    // Scenic Window (back-wall WALL_ITEM) -> all 8 world window styles + frame/shutter colors
    const scenicWinPal = resolveContextualPaintSwatches(
      {
        kind: 'OBJECT',
        target: { kind: 'WALL_ITEM', wall: 'back', itemId: 'window_3d_0' },
        canonX: 520,
        canonY: 74,
      },
      slots,
      extra
    );
    expect(scenicWinPal?.outer).toHaveLength(8);
    expect(scenicWinPal?.outer.every((s) => s.payload.kind === 'WALL_ITEM_WIN_STYLE')).toBe(true);
    expect(scenicWinPal?.inner.some((s) => s.payload.kind === 'WALL_ITEM_WIN_COLOR')).toBe(true);

    // Table -> seat colors + candle dot + table wood finishes
    const tablePal = resolveContextualPaintSwatches(
      { kind: 'OBJECT', target: { kind: 'TABLE', slotIndex: 0 }, canonX: 500, canonY: 320 },
      slots,
      extra
    );
    expect(tablePal?.outer.some((s) => s.payload.kind === 'SEAT_COLOR')).toBe(true);
    expect(tablePal?.outer.some((s) => s.payload.kind === 'TABLE_CANDLE')).toBe(true);
    expect(tablePal?.inner.length).toBeGreaterThan(0);

    // Fence -> all 12 restaurant fence designs + paint tints
    const fencePal = resolveContextualPaintSwatches(
      { kind: 'OBJECT', target: { kind: 'FENCE', fenceId: 'fc_1' }, canonX: 380, canonY: 300 },
      slots,
      extra
    );
    expect(fencePal?.outer).toHaveLength(12);
    expect(fencePal?.inner.length).toBeGreaterThan(0);

    // Staircase -> all 12 world staircase designs + tread tints
    const stairPal = resolveContextualPaintSwatches(
      { kind: 'OBJECT', target: { kind: 'STAIR', stairId: 'st_1' }, canonX: 600, canonY: 520 },
      slots,
      extra
    );
    expect(stairPal?.outer).toHaveLength(12);
    expect(stairPal?.inner.length).toBeGreaterThan(0);

    // Prop -> regional variants of that prop kind + accent tints
    const propPal = resolveContextualPaintSwatches(
      { kind: 'OBJECT', target: { kind: 'PROP', propId: 'p_1' }, canonX: 500, canonY: 400 },
      slots,
      extra
    );
    expect(propPal?.outer.length).toBeGreaterThan(0);
    expect(propPal?.outer.every((s) => s.payload.kind === 'PROP_VARIANT')).toBe(true);
  });
});
