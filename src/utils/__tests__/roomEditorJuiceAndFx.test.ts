import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { createEditorParticlePool3D } from '../../components/diorama3d/editor/editorParticlePool3D';
import { createEditorTactileFx3D } from '../../components/diorama3d/editor/editorTactileFx3D';
import { editorSoundFX } from '../editor/editorSoundFx';
import { soundFX } from '../sound';

describe('Milestone 4: Tactile VFX particle pool, ripple bounce & acoustic foley', () => {
  it('spawns 3 particle shapes and bounces them off elevated floor surfaces', () => {
    const pool = createEditorParticlePool3D();
    expect(pool.group.children.length).toBe(72);

    pool.spawnBurst({
      canonX: 900,
      canonY: 500,
      elevY: 128,
      colorHex: '#FDE68A',
      count: 6,
      speed: 120,
      shape: 'DUST',
    });
    pool.spawnBurst({
      canonX: 920,
      canonY: 520,
      elevY: 64,
      colorHex: '#34D399',
      count: 6,
      speed: 120,
      shape: 'SPARKLE',
    });

    const geometries = new Set<string>();
    for (const child of pool.group.children) {
      const mesh = child as THREE.Mesh;
      if (mesh.visible) geometries.add(mesh.geometry.type);
    }
    expect(geometries.has('IcosahedronGeometry')).toBe(true);
    expect(geometries.has('OctahedronGeometry')).toBe(true);

    // Step physics multiple times and ensure elevated particles never drop below their floorY
    for (let i = 0; i < 12; i++) {
      pool.update(0.03);
    }
    const elevatedParticles = pool.group.children.slice(0, 6) as THREE.Mesh[];
    for (const mesh of elevatedParticles) {
      if (mesh.visible) {
        expect(mesh.position.y).toBeGreaterThanOrEqual(131.9);
      }
    }

    pool.dispose();
  });

  it('triggers drop-in bounce, delayed neighbor rippleKeys, velocity drag tilt, and preserves wall cutaway', () => {
    const fx = createEditorTactileFx3D();
    const tablesGroup = new THREE.Group();
    const tableObj = new THREE.Group();
    tableObj.name = 'table_3d_0';
    tableObj.position.set(100, 0, 100);
    tablesGroup.add(tableObj);

    const extrasGroup = new THREE.Group();
    const propObj = new THREE.Group();
    propObj.name = 'prop_3d_p1';
    propObj.position.set(140, 28, 100);
    propObj.userData.baseY = 28;
    extrasGroup.add(propObj);

    const wallGroup = new THREE.Group();
    const wallObj = new THREE.Group();
    wallObj.name = 'wall_panel_3d_w1';
    wallObj.userData.cutawayScaleY = 0.25;
    wallGroup.add(wallObj);

    fx.ingestEvent(
      {
        id: 1,
        kind: 'STAMP',
        canonX: 900,
        canonY: 500,
        elevY: 28,
        colorHex: '#FDE68A',
        targetKey: 'prop:p1',
        rippleKeys: ['table:0', 'wall_panel:w1'],
      },
      1.0
    );

    // At t=1.01s, prop drops in while delayed rippleKeys (+55ms) have not started yet
    expect(fx.getBounceScale('prop:p1', 1.01)).not.toBeNull();
    expect(fx.getBounceScale('table:0', 1.01)).toBeNull();
    fx.applyTargetTransforms(tablesGroup, extrasGroup, 1.01, null, true, {
      wallPanelsGroup: wallGroup,
    });
    expect(propObj.position.y).toBeGreaterThan(28);
    expect(wallObj.scale.y).toBeCloseTo(0.25, 3);

    // At t=1.07s, delayed neighbor ripple bounce kicks in while respecting wall cutaway scale
    const rippleScale = fx.getBounceScale('table:0', 1.07);
    expect(rippleScale).not.toBeNull();
    fx.applyTargetTransforms(tablesGroup, extrasGroup, 1.07, null, true, {
      wallPanelsGroup: wallGroup,
    });
    expect(wallObj.scale.y).toBeLessThan(0.32);
    expect(wallObj.scale.y).toBeGreaterThan(0.16);

    // Dragging a table horizontally produces subtle velocity-damped tilt
    fx.update(1 / 60, 1.5, null, null);
    fx.applyTargetTransforms(
      tablesGroup,
      extrasGroup,
      1.5,
      { draggingTargetKey: 'table:0', isTossReady: false },
      true
    );
    tableObj.position.x = 180;
    fx.update(1 / 60, 1.516, null, null);
    fx.applyTargetTransforms(
      tablesGroup,
      extrasGroup,
      1.516,
      { draggingTargetKey: 'table:0', isTossReady: false },
      true
    );
    expect(Math.abs(tableObj.rotation.z)).toBeGreaterThan(0.001);
    expect(Math.abs(tableObj.rotation.z)).toBeLessThanOrEqual(0.125);

    fx.dispose();
  });

  it('routes material-aware foley, brush steps, and undo/redo through soundFX.playCatalogClip', () => {
    const spy = vi.spyOn(soundFX, 'playCatalogClip').mockImplementation(() => {});
    try {
      editorSoundFX.playPlace('WOOD', 1.0);
      editorSoundFX.playPlace('STONE', 1.2);
      editorSoundFX.playPlace('METAL', 0.9);
      editorSoundFX.playPlace('SOFT', 0.8);
      editorSoundFX.playBrushStep('ADD');
      editorSoundFX.playBrushStep('PAINT');
      editorSoundFX.playUndoRedo(false);
      editorSoundFX.playUndoRedo(true);

      const calledKeys = spy.mock.calls.map((c) => c[0]);
      expect(calledKeys).toContain('seatPop');
      expect(calledKeys).toContain('seasoning');
      expect(calledKeys).toContain('menuClose');
      expect(calledKeys).toContain('menuOpen');
      expect(calledKeys.some((k) => k === 'platePut1' || k === 'platePut2')).toBe(true);
      expect(calledKeys.some((k) => k === 'drinkClink1' || k === 'drinkClink2')).toBe(true);
    } finally {
      spy.mockRestore();
    }
  });
});
