import * as THREE from 'three';
import { RoomCustomProp } from '../../utils/roomCustomizationTypes';
import { findCrossWorldProp } from '../../utils/editor/crossWorldPropRegistry';
import { canonToWorld3D } from './world1CameraMath';
import { createExperimentalPbrFactory } from './experimental/experimentalPbrMaterials';

export interface BuiltEntity3D {
  group: THREE.Group;
  dispose: () => void;
}

function makeEntityMatFactory(
  f: ReturnType<typeof createExperimentalPbrFactory>,
  usePbr: boolean
) {
  return (
    color: string,
    opts?: {
      roughness?: number;
      metalness?: number;
      emissive?: string;
      emissiveIntensity?: number;
      opacity?: number;
    }
  ) => {
    if (usePbr) {
      return f.std(color, {
        roughness: opts?.roughness ?? 0.58,
        metalness: opts?.metalness ?? 0.14,
        emissive: opts?.emissive,
        emissiveIntensity: opts?.emissiveIntensity,
        transparent: (opts?.opacity ?? 1) < 1,
        opacity: opts?.opacity ?? 1,
      });
    }
    return f.trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color),
        transparent: (opts?.opacity ?? 1) < 1,
        opacity: opts?.opacity ?? 1,
      })
    );
  };
}

/** Signature covering only prop mesh/material inputs (excludes x/y/rotation/scale/surfaceElevationY). */
export function computePropGeomKey(p: RoomCustomProp, usePbr: boolean): string {
  return `${p.kind}|${p.variantId ?? ''}|${p.tintHex ?? ''}|${usePbr ? 1 : 0}`;
}

export function buildCustomPropGroup3D(p: RoomCustomProp, usePbr: boolean): BuiltEntity3D {
  const f = createExperimentalPbrFactory();
  const makeMat = makeEntityMatFactory(f, usePbr);
  const [wx, , wz] = canonToWorld3D(p.x, p.y, 0);
  const variant = findCrossWorldProp(p.variantId);
  const primaryColor = p.tintHex ?? variant?.accentHex;
  const secondaryColor = variant?.secondaryHex;
  const propGrp = new THREE.Group();
  propGrp.name = `prop_3d_${p.id}`;
  const baseY = p.surfaceElevationY ?? 0;
  propGrp.position.set(wx, baseY, wz);
  propGrp.rotation.y = p.rotation;
  propGrp.scale.setScalar(p.scale);
  propGrp.userData.baseY = baseY;
  propGrp.userData.baseScale = p.scale;

  if (p.kind === 'AQUARIUM_TANK') {
    const brass = makeMat(secondaryColor ?? '#C89A48', { roughness: 0.3, metalness: 0.8 });
    const waterHex = primaryColor ?? '#38BDF8';
    const water = usePbr
      ? f.glass(waterHex, { opacity: 0.42, emissive: '#22D3EE', emissiveIntensity: 0.35 })
      : makeMat(waterHex, { opacity: 0.55 });
    const coral = makeMat('#FB7185', { roughness: 0.78 });
    const kelp = makeMat('#16A34A', { roughness: 0.7 });
    propGrp.add(f.box(134, 18, 76, makeMat('#1E3A5F'), 0, 9, 0));
    propGrp.add(f.box(138, 6, 80, brass, 0, 20, 0));
    propGrp.add(f.box(126, 84, 68, water, 0, 64, 0, { cast: false }));
    propGrp.add(f.box(136, 7, 78, brass, 0, 108, 0));
    propGrp.add(f.sphere(18, coral, -24, 42, -4));
    propGrp.add(f.cyl(4, 6, 48, 7, kelp, 26, 48, 8));
  } else if (p.kind === 'PLANTER') {
    const pot = makeMat(primaryColor ?? '#B55A38', { roughness: 0.78 });
    const leafA = makeMat(secondaryColor ?? '#2E7D4A', { roughness: 0.72 });
    const leafB = makeMat('#54A863', { roughness: 0.68 });
    propGrp.add(f.cyl(24, 18, 34, 12, pot, 0, 17, 0));
    propGrp.add(f.cyl(26, 25, 6, 12, pot, 0, 35, 0));
    propGrp.add(f.sphere(28, leafA, 0, 62, 0, { cast: true, scale: [1.1, 0.95, 1.1] }));
    propGrp.add(f.sphere(20, leafB, 14, 78, -8, { cast: true }));
    propGrp.add(f.sphere(18, leafB, -14, 74, 10, { cast: true }));
  } else if (p.kind === 'RUG') {
    const rugOuter = makeMat(primaryColor ?? '#8B3448', { roughness: 0.92 });
    const rugInner = makeMat(secondaryColor ?? '#D6A44A', { roughness: 0.88 });
    const rugCenter = makeMat(primaryColor ?? '#B3475B', { roughness: 0.9 });
    propGrp.add(f.box(180, 3, 114, rugOuter, 0, 1.6, 0, { cast: false }));
    propGrp.add(f.box(156, 3.6, 92, rugInner, 0, 1.9, 0, { cast: false }));
    propGrp.add(f.box(140, 4.1, 78, rugCenter, 0, 2.2, 0, { cast: false }));
  } else if (p.kind === 'PARTITION') {
    const frame = makeMat(primaryColor ?? '#5C3A24', { roughness: 0.56 });
    const slat = makeMat(secondaryColor ?? '#9E6A40', { roughness: 0.5 });
    propGrp.add(f.box(132, 12, 24, frame, 0, 6, 0));
    propGrp.add(f.box(132, 10, 12, frame, 0, 96, 0));
    for (let sx = -54; sx <= 54; sx += 18) {
      propGrp.add(f.box(8, 88, 10, slat, sx, 50, 0));
    }
  } else if (p.kind === 'LAMP_POST') {
    const iron = makeMat(primaryColor ?? '#272932', { roughness: 0.36, metalness: 0.78 });
    const bulbHex = secondaryColor ?? '#FFE49E';
    const bulb = usePbr ? f.emissive(bulbHex, 2.0) : makeMat(bulbHex);
    propGrp.add(f.cyl(14, 18, 12, 12, iron, 0, 6, 0));
    propGrp.add(f.cyl(4.5, 7, 138, 10, iron, 0, 76, 0));
    propGrp.add(f.sphere(16, bulb, 0, 152, 0));
    propGrp.add(f.cyl(4, 20, 12, 10, iron, 0, 168, 0));
  } else if (p.kind === 'LOUNGE_SOFA') {
    const fabric = makeMat(primaryColor ?? '#2F6F7E', { roughness: 0.84 });
    const cushion = makeMat(secondaryColor ?? '#5099A8', { roughness: 0.82 });
    const wood = makeMat('#4A2E1E', { roughness: 0.62 });
    propGrp.add(f.box(124, 14, 56, wood, 0, 7, 0));
    propGrp.add(f.box(116, 18, 48, fabric, 0, 22, 4));
    propGrp.add(f.box(122, 34, 16, fabric, 0, 38, -20));
    propGrp.add(f.box(14, 24, 52, fabric, -56, 30, 0));
    propGrp.add(f.box(14, 24, 52, fabric, 56, 30, 0));
    propGrp.add(f.box(46, 16, 12, cushion, -24, 38, -8));
    propGrp.add(f.box(46, 16, 12, cushion, 24, 38, -8));
  }

  return { group: propGrp, dispose: () => f.dispose() };
}
