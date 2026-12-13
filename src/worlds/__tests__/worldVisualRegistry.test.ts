import { describe, expect, it } from 'vitest';
import { getWorldVisualDefinition } from '../worldVisualRegistry';
import { resolveDecorTier } from '../../components/diorama3d/worlds36DecorShared';

describe('worldVisualRegistry', () => {
  it('resolves distinct visual definitions and lighting profiles for world-1 and experimental world-2', () => {
    const w1 = getWorldVisualDefinition('world-1', true);
    const w2Exp = getWorldVisualDefinition('world-2', true);
    const w2Cls = getWorldVisualDefinition('world-2', false);

    expect(w1.id).toBe('world-1');
    expect(w2Exp.id).toBe('world-2');
    expect(w1.lightingEnv.id).not.toBe(w2Exp.lightingEnv.id);

    expect(w1.useRoomLookPaletteOverrides).toBe(true);
    expect(w1.pbrPalette?.tableSide).toBeDefined();
    expect(w1.pbrPalette?.wallTrimHex).toBe('#7B4624');
    expect(w1.perimeterWallHeight).toBeUndefined();

    expect(w2Exp.useRoomLookPaletteOverrides).toBeUndefined();
    expect(w2Exp.perimeterWallHeight).toBe(264);
    expect(w2Exp.forceIndoorCourtyardWalls).toBe(true);
    expect(w2Exp.hideGenericCenterRug).toBe(true);
    expect(w2Exp.pbrPalette?.wallTrimHex).toBe('#E6DCC8');
    expect(w2Exp.getDefaultBackWallOpenings?.({ width: 1416, leftX: -708, rightX: 708 }).length).toBe(3);

    expect(w2Cls.id).toBe('default');
    expect(w2Cls.forceIndoorCourtyardWalls).toBeUndefined();
  });

  it('resolves bespoke sunlit PBR visual definitions, composed floors, and airy wall heights for worlds 3-6', () => {
    const envIds = new Set<string>();
    for (let w = 3; w <= 6; w++) {
      const def = getWorldVisualDefinition(`world-${w}`, true);
      expect(def.id).toBe(`world-${w}`);
      expect(def.hideGenericCenterRug).toBe(true);
      expect(def.perimeterWallHeight).toBeDefined();
      expect(def.perimeterWallHeight!).toBeGreaterThanOrEqual(260);
      expect(def.perimeterWallHeight!).toBeLessThanOrEqual(540);
      expect(def.lightingEnv.id).toBeTruthy();
      envIds.add(def.lightingEnv.id);
      expect(def.pbrPalette).toBeDefined();
      expect(def.createCustomFloorTexture).toBeTypeOf('function');
      expect(def.createFloorPbrMaps).toBeTypeOf('function');
      expect(def.createWallPbrMaps).toBeTypeOf('function');
      expect(def.buildCustomArch).toBeTypeOf('function');
    }
    expect(envIds.size).toBe(4);
  });

  it('resolves 5-tier decor progression cleanly with backward-compatible fallback', () => {
    expect(resolveDecorTier(false)).toBe(0);
    expect(resolveDecorTier(true)).toBe(3);
    expect(resolveDecorTier(false, 0)).toBe(0);
    expect(resolveDecorTier(false, 1)).toBe(1);
    expect(resolveDecorTier(false, 2)).toBe(2);
    expect(resolveDecorTier(true, 3)).toBe(3);
    expect(resolveDecorTier(true, 4)).toBe(4);
    expect(resolveDecorTier(true, 99)).toBe(4);
    expect(resolveDecorTier(false, -3)).toBe(0);
  });

  it('resolves bespoke Blender-enhanced botanical conservatory visual definition for world-7', () => {
    const w7 = getWorldVisualDefinition('world-7', true);
    expect(w7.id).toBe('world-7');
    expect(w7.hideGenericCenterRug).toBe(false);
    expect(w7.perimeterWallHeight).toBe(490);
    expect(w7.lightingEnv.id).toBe('world-7-botanical-invernadero');
    expect(w7.pbrPalette).toBeDefined();
    expect(w7.createFloorPbrMaps).toBeTypeOf('function');
    expect(w7.createWallPbrMaps).toBeTypeOf('function');
    expect(w7.createCenterRugPbrMaps).toBeTypeOf('function');
    expect(w7.createWaitingCarpetPbrMaps).toBeTypeOf('function');
    expect(w7.createKitchenFloorPbrMaps).toBeTypeOf('function');
    expect(w7.buildCustomArch).toBeTypeOf('function');
    expect(w7.getDefaultBackWallOpenings?.({ width: 1416, leftX: -708, rightX: 708 }).length).toBe(3);
  });

  it('resolves worlds 8-12 cleanly to the default fallback without Room Look overrides', () => {
    for (let w = 8; w <= 12; w++) {
      const def = getWorldVisualDefinition(`world-${w}`, true);
      expect(def.id).toBe('default');
      expect(def.useRoomLookPaletteOverrides).toBe(false);
      expect(def.lightingEnv.id).toBeTruthy();
      expect(def.pbrPalette).toBeUndefined();
    }
  });
});
