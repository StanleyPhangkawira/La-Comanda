import { describe, expect, it, vi } from 'vitest';
import {
  buildFloorTopologyContext,
  getFloorElevationAt,
  resolveTableSurfaceElevationY,
} from '../../engine/floorTopology';
import {
  createDefaultRoomCustomizationExtra,
  RoomElevationZone,
} from '../../utils/roomCustomizationTypes';
import { buildEditorRadialPetals } from '../../components/diorama3d/editor/editorRadialPetalsBuilder';

describe('Cozy Building Phases C & D + Loft Tables/Walkability', () => {
  it('supports placing tables on high lofts, keeps ground floor open beneath, and generates climbable loft stairs', () => {
    const loft: RoomElevationZone = {
      id: 'loft-high',
      label: 'Loft Floor',
      x: 520,
      y: 260,
      w: 320,
      d: 200,
      elevation: 480,
      hasSteps: true,
      hasRailing: true,
      materialStyle: 'WOOD_DECK',
      supportStyle: 'AUTO',
    };
    const extra = {
      ...createDefaultRoomCustomizationExtra(),
      elevationZones: [loft],
    };
    const topo = buildFloorTopologyContext('STANDARD', extra);

    // High loft has walkableUnderneath=true, zero ground-level railing blockers, and a stair portal
    const tier = topo.tiers.find((t) => t.id === 'loft-high');
    expect(tier).toBeDefined();
    expect(tier?.walkableUnderneath).toBe(true);
    expect(tier?.stairPortals.length).toBeGreaterThan(0);
    expect(topo.solidObstacles.length).toBe(0);

    // Walking beneath stays at Y=0 by default; climbing to a loft target returns Y=480
    expect(getFloorElevationAt(520, 260, topo, false)).toBe(0);
    expect(getFloorElevationAt(520, 260, topo, true)).toBe(480);

    // Explicit table surfaceElevationY is honored on high lofts
    expect(resolveTableSurfaceElevationY({ x: 520, y: 260, surfaceElevationY: 480 }, topo)).toBe(480);
    expect(resolveTableSurfaceElevationY({ x: 520, y: 260 }, topo)).toBe(0);
  });

  it('exposes Phase C radial petals (Support Pillars/Solid/Auto, Floor Tile theme, ±32 elevation) for decks', () => {
    const deck: RoomElevationZone = {
      id: 'deck-1',
      label: 'Loft',
      x: 500,
      y: 300,
      w: 240,
      d: 160,
      elevation: 240,
      hasSteps: true,
      hasRailing: true,
      materialStyle: 'WOOD_DECK',
      supportStyle: 'SUPPORTS',
      floorMaterialId: 'w1-floor',
    };
    const onNudgeZoneElev = vi.fn();
    const onCycleZoneSupport = vi.fn();
    const onCycleZoneFloorTheme = vi.fn();
    const extra = { ...createDefaultRoomCustomizationExtra(), elevationZones: [deck] };

    const { title, actions } = buildEditorRadialPetals({
      anchor: { target: { kind: 'ELEVATION', zoneId: 'deck-1' }, screenX: 400, screenY: 300 },
      slots: [],
      extra,
      onClose: vi.fn(),
      onUpdateCapacity: vi.fn(),
      onSetSeatColor: vi.fn(),
      onToggleDecorated: vi.fn(),
      onDuplicateTable: vi.fn(),
      onDeleteTable: vi.fn(),
      onRotateProp: vi.fn(),
      onScaleProp: vi.fn(),
      onNudgePropElev: vi.fn(),
      onCloneProp: vi.fn(),
      onDeleteProp: vi.fn(),
      onNudgeZoneElev,
      onCycleZoneMaterial: vi.fn(),
      onCycleZoneSupport,
      onCycleZoneFloorTheme,
      onToggleZoneSteps: vi.fn(),
      onToggleZoneRail: vi.fn(),
      onCloneZone: vi.fn(),
      onDeleteZone: vi.fn(),
      onFlipKitchenPass: vi.fn(),
      onStepWaitingSpacing: vi.fn(),
      onHideWallItem: vi.fn(),
      onResetTarget: vi.fn(),
    });

    expect(title).toBe('Loft +240');
    const up = actions.find((a) => a.id === 'up');
    const sup = actions.find((a) => a.id === 'support');
    const tile = actions.find((a) => a.id === 'tile');
    expect(up).toBeDefined();
    expect(sup?.label).toBe('Pillars');
    expect(tile?.active).toBe(true);

    up?.onClick();
    sup?.onClick();
    tile?.onClick();
    expect(onNudgeZoneElev).toHaveBeenCalledWith('deck-1', 32);
    expect(onCycleZoneSupport).toHaveBeenCalledWith('deck-1');
    expect(onCycleZoneFloorTheme).toHaveBeenCalledWith('deck-1');
  });
});
