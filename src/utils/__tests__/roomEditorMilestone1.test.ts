import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getDioramaThemeForWorld } from '../../components/diorama2d/diorama2dThemes';
import { createWorld1WallPanelsManager } from '../../components/diorama3d/world1WallPanelsBuilder';
import { createEditorTactileFx3D } from '../../components/diorama3d/editor/editorTactileFx3D';
import { createEditorGhostPreview3D } from '../../components/diorama3d/editor/ghostPreview3D';
import { computeEditorHoverGhost } from '../../components/diorama3d/editor/editorHoverGhostResolver';
import { evaluateEditorDragGuides } from '../../components/diorama3d/editor/editorDragSnapMath';
import { TABLE_BRUSH_CATALOG } from '../../components/diorama2d/viewer/editor/editorToolTypes';
import { buildFloorTopologyContext } from '../../engine/floorTopology';
import { createDefaultCustomRoomLayout } from '../customRoomLayout';
import { createDefaultRoomCustomizationExtra } from '../roomCustomizationTypes';
import { CROSS_WORLD_PROP_REGISTRY } from '../editor/crossWorldPropRegistry';
import { stampCounterBarAt } from '../editor/counterBarEditorOps';
import { syncRidersOnDeckResized } from '../editor/deckRiderSync';
import { seedDefaultWallPanels } from '../editor/wallFixtureAttachment';

describe('Room Editor Milestone 1 — Core Fixes & Revived Hover Ghosts', () => {
  it('preserves orbit wall-cutaway scale.y across editorTactileFx3D.applyTargetTransforms', () => {
    const theme = getDioramaThemeForWorld(1);
    const panels = seedDefaultWallPanels({ leftX: 12, rightX: 1428, topY: 74, botY: 798 });
    const wallMgr = createWorld1WallPanelsManager();
    wallMgr.sync({ panels, theme, usePbr: false });

    const camBehind = new THREE.PerspectiveCamera(45, 1, 10, 5000);
    camBehind.position.set(0, 600, -1200);
    for (let i = 0; i < 20; i++) {
      wallMgr.updateWallCutaways(camBehind, true, 0.05, 0, 0);
    }

    const backPivot = wallMgr.group.getObjectByName('wall_panel_3d_wall_back')!;
    const duckedScaleY = backPivot.scale.y;
    expect(duckedScaleY).toBeLessThan(0.5);

    const fx = createEditorTactileFx3D();
    fx.applyTargetTransforms(null, null, 1.5, null, true, {
      wallPanelsGroup: wallMgr.group,
    });
    expect(backPivot.scale.y).toBeCloseTo(duckedScaleY, 4);

    fx.dispose();
    wallMgr.dispose();
  });

  it('suppresses interior railing colliders along auto-joined same-height decks', () => {
    const extra = createDefaultRoomCustomizationExtra();
    extra.elevationZones = [
      {
        id: 'deck_a',
        label: 'Left Deck',
        x: 500,
        y: 420,
        w: 200,
        d: 180,
        elevation: 32,
        hasSteps: true,
        hasRailing: true,
        materialStyle: 'WOOD_DECK',
      },
      {
        id: 'deck_b',
        label: 'Right Deck',
        x: 700,
        y: 420,
        w: 200,
        d: 180,
        elevation: 32,
        hasSteps: true,
        hasRailing: true,
        materialStyle: 'WOOD_DECK',
      },
    ];
    const topo = buildFloorTopologyContext('STANDARD', extra);
    // Seam is at x = 600, y in [330..510]: zero solidObstacles should bisect the seam
    const seamBlockers = topo.solidObstacles.filter(
      (r) => r.left <= 600 && r.right >= 600 && r.top < 500 && r.bottom > 340
    );
    expect(seamBlockers).toHaveLength(0);
  });

  it('keeps multi-stool COUNTER_BAR groups atomically on one elevation when resizing a deck', () => {
    const deck = {
      id: 'loft_bar',
      label: 'Loft',
      x: 620,
      y: 420,
      w: 440,
      d: 200,
      elevation: 160,
      hasSteps: true,
      hasRailing: true,
      materialStyle: 'WOOD_DECK' as const,
    };
    const bar = stampCounterBarAt(
      [],
      620,
      420,
      6,
      'STANDARD',
      0,
      null,
      null,
      null,
      160,
      true
    ).slots;
    const extra = createDefaultRoomCustomizationExtra();
    extra.elevationZones = [deck];

    // Shrink deck width so outer stools overhang while center stays on deck: ALL stools stay at 160
    const raised = syncRidersOnDeckResized(bar, extra, deck, {
      ...deck,
      w: 180,
      elevation: 192,
    });
    expect(raised.nextSlots?.every((s) => s.surfaceElevationY === 192)).toBe(true);

    // Move/shrink deck completely off the bar: ALL stools drop cleanly to ground (undefined)
    const dropped = syncRidersOnDeckResized(bar, extra, deck, {
      ...deck,
      x: 1120,
      w: 140,
    });
    expect(dropped.nextSlots?.every((s) => s.surfaceElevationY === undefined)).toBe(true);
  });

  it('lifts drag alignment guides to active loft elevation and builds COUNTER_BAR & CELL ghosts', () => {
    const layout = createDefaultCustomRoomLayout('STANDARD');
    const extra = createDefaultRoomCustomizationExtra();
    const barSlots = stampCounterBarAt(
      [],
      580,
      420,
      8,
      'STANDARD',
      0,
      null,
      layout,
      null,
      160,
      true
    ).slots;

    const guideEval = evaluateEditorDragGuides({
      target: { kind: 'TABLE', slotIndex: 0 },
      rawX: 580,
      rawY: 420,
      slots: barSlots,
      extra,
      roomSize: 'STANDARD',
      customLayout: layout,
      freeform: false,
      activeElevationY: 160,
    });
    expect(guideEval.guides.guideElevY).toBe(160);

    const barGhost = computeEditorHoverGhost({
      toolMode: 'TABLES',
      buildBrush: 'ADD_ROOM',
      tableBrush: TABLE_BRUSH_CATALOG[3], // 8-Bar
      propEntry: CROSS_WORLD_PROP_REGISTRY[0],
      ghostRotation: 0,
      roomSize: 'STANDARD',
      slots: [],
      layout,
      extra,
      snapGrid: true,
      canonX: 640,
      canonY: 420,
      surfaceElevY: 160,
    });
    expect(barGhost?.kind).toBe('TABLE');
    expect(barGhost?.isCounterBar).toBe(true);
    expect(barGhost?.elevationY).toBe(160);

    const cellGhost = computeEditorHoverGhost({
      toolMode: 'BUILD',
      buildBrush: 'ADD_ROOM',
      tableBrush: TABLE_BRUSH_CATALOG[1],
      propEntry: CROSS_WORLD_PROP_REGISTRY[0],
      ghostRotation: 0,
      roomSize: 'STANDARD',
      slots: [],
      layout,
      extra,
      snapGrid: true,
      canonX: 640,
      canonY: 420,
    });
    expect(cellGhost?.kind).toBe('CELL');
    expect(cellGhost?.valid).toBe(false); // interior cell already occupied

    const ghost3D = createEditorGhostPreview3D();
    ghost3D.update(barGhost!, 0.2);
    expect(ghost3D.group.visible).toBe(true);
    ghost3D.update(cellGhost!, 0.4);
    expect(ghost3D.group.visible).toBe(true);
    ghost3D.dispose();
  });
});
