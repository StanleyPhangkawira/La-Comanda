import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  createDecorResourceTracker,
  createTieredDecorGroups,
} from '../decorResourceTracker';
import { createBrassGearMesh } from '../world3ClockworkHelpers';
import { createExperimentalPbrFactory } from '../experimental/experimentalPbrMaterials';
import { getTableBundleDesiredKey } from '../world1TableBundleBuilder';
import { getDevicePerfProfile } from '../../../utils/devicePerfTier';
import type { TableSlot } from '../../../types/game';

describe('WebGL 3D Performance & Smart Caching Invariants', () => {
  it('deduplicates identical materials in createDecorResourceTracker for draw-call batching', () => {
    const tracker = createDecorResourceTracker(false);
    const matA = tracker.makeMat('#8E5D36', 0.54, 0.05, 0.62);
    const matB = tracker.makeMat('#8e5d36', 0.54, 0.05, 0.62);
    const matC = tracker.makeMat('#4E321D', 0.58, 0.05, 0.52);

    expect(matA).toBe(matB);
    expect(matA.uuid).toBe(matB.uuid);
    expect(matA).not.toBe(matC);

    const glassA = tracker.makeGlassMat('#BAE6FD', 0.45);
    const glassB = tracker.makeGlassMat('#bae6fd', 0.45);
    expect(glassA).toBe(glassB);

    tracker.disposeAll();
  });

  it('builds registered lazy decor tiers strictly on demand', () => {
    const parent = new THREE.Group();
    const tracked: THREE.BufferGeometry[] = [];
    const tiered = createTieredDecorGroups(parent, 'test_decor');
    const builtTiers: number[] = [];

    ([1, 2, 3, 4] as const).forEach((t) => {
      tiered.setLazyTierBuilder(t, () => {
        builtTiers.push(t);
        const geo = new THREE.BoxGeometry(10, 10, 10);
        tracked.push(geo);
        tiered.statics[t].add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial()));
      });
    });

    tiered.mergeAllStatics((g) => {
      tracked.push(g);
      return g;
    });

    // At tier 0, none of tiers 1..4 should have been built yet
    expect(builtTiers).toEqual([]);
    expect(tiered.roots[1].visible).toBe(false);

    // Reaching tier 2 builds ONLY tiers 1 & 2
    tiered.applyTier(2);
    expect(builtTiers).toEqual([1, 2]);
    expect(tiered.roots[1].visible).toBe(true);
    expect(tiered.roots[2].visible).toBe(true);
    expect(tiered.roots[3].visible).toBe(false);

    // Revisiting tier 2 never rebuilds
    tiered.applyTier(1);
    tiered.applyTier(2);
    expect(builtTiers).toEqual([1, 2]);

    tracked.forEach((g) => g.dispose());
  });

  it('merges World 3 clockwork brass gears into a single draw call per gear', () => {
    const geos: THREE.BufferGeometry[] = [];
    const mat = new THREE.MeshBasicMaterial({ color: 0xe8b94e });
    const gear = createBrassGearMesh(20, 4, 12, mat, (g) => {
      geos.push(g);
      return g;
    });

    let meshCount = 0;
    gear.traverse((obj) => {
      if (obj instanceof THREE.Mesh) meshCount += 1;
    });
    expect(meshCount).toBe(1);

    geos.forEach((g) => g.dispose());
    mat.dispose();
  });

  it('avoids double full-scene transmission render passes on experimental glass materials', () => {
    const factory = createExperimentalPbrFactory();
    const glassMat = factory.glass('#38BDF8', { opacity: 0.42 });

    expect(glassMat.transmission).toBe(0);
    expect(glassMat.clearcoat).toBeGreaterThan(0);
    expect(glassMat.transparent).toBe(true);

    factory.dispose();
  });

  it('keeps table bundle geometry key invariant across isLocked transitions for zero-rebuild unlock', () => {
    const baseSlot: TableSlot = {
      slotIndex: 2,
      tableNumber: 3,
      capacity: 4,
      x: 420,
      y: 360,
      state: 'EMPTY',
      seatColors: [null, null, null, null],
      seatStreaks: [0, 0, 0, 0],
      party: null,
      isLocked: true,
    };
    const unlockedSlot: TableSlot = { ...baseSlot, isLocked: false };

    const keyLocked = getTableBundleDesiredKey(baseSlot, [baseSlot], false);
    const keyUnlocked = getTableBundleDesiredKey(unlockedSlot, [unlockedSlot], false);
    expect(keyLocked).toBe(keyUnlocked);
  });

  it('enables staticShadowMapOnly across desktop & mobile profiles so staticBackdropCache runs', () => {
    expect(getDevicePerfProfile(false).staticShadowMapOnly).toBe(true);
    expect(getDevicePerfProfile(true).staticShadowMapOnly).toBe(true);
  });
});
