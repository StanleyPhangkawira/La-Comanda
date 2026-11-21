import * as THREE from 'three';
import {
  ElevationMaterialStyle,
  RoomCustomProp,
  RoomElevationZone,
} from '../../utils/roomCustomizationTypes';
import { canonToWorld3D } from './world1CameraMath';
import { createExperimentalPbrFactory } from './experimental/experimentalPbrMaterials';

export interface World1CustomPropsAndElevationsHandle {
  group: THREE.Group;
  sync: (
    elevationZones: readonly RoomElevationZone[],
    customProps: readonly RoomCustomProp[],
    usePbr: boolean,
    revisionKey?: number
  ) => void;
  dispose: () => void;
}

const ELEV_COLORS: Record<ElevationMaterialStyle, { top: string; side: string; rail: string }> = {
  WOOD_DECK: { top: '#9B653C', side: '#663D22', rail: '#D6A44A' },
  STONE_TERRACE: { top: '#C7BCB0', side: '#8A8076', rail: '#475569' },
  BRASS_MEZZANINE: { top: '#244A64', side: '#153145', rail: '#D4A548' },
  GLASS_SKY: { top: '#7DD3FC', side: '#38BDF8', rail: '#E2E8F0' },
};

/**
 * Builds & dynamically rebuilds Room Editor elevation platforms (raised decks / sunken galleries
 * with optional steps & railings) and placeable 3D decorative props (aquarium tank, planter,
 * rug, partition, lamp post, lounge sofa).
 */
export function createWorld1CustomPropsAndElevations(): World1CustomPropsAndElevationsHandle {
  const group = new THREE.Group();
  group.name = 'room_editor_custom_extras_3d';

  let lastSignature = '';
  let activeCleanup: (() => void) | null = null;

  const rebuild = (
    zones: readonly RoomElevationZone[],
    props: readonly RoomCustomProp[],
    usePbr: boolean
  ) => {
    activeCleanup?.();
    activeCleanup = null;
    group.clear();

    if (zones.length === 0 && props.length === 0) return;

    const f = createExperimentalPbrFactory();
    const makeMat = (color: string, opts?: { roughness?: number; metalness?: number; emissive?: string; emissiveIntensity?: number; opacity?: number }) => {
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

    // 1. Elevation Zones (Raised Decks & Sunken Galleries)
    for (const z of zones) {
      const [wx, , wz] = canonToWorld3D(z.x, z.y, 0);
      const pal = ELEV_COLORS[z.materialStyle] ?? ELEV_COLORS.WOOD_DECK;
      const topMat = makeMat(pal.top, {
        roughness: z.materialStyle === 'GLASS_SKY' ? 0.14 : 0.62,
        opacity: z.materialStyle === 'GLASS_SKY' ? 0.66 : 1,
      });
      const sideMat = makeMat(pal.side, { roughness: 0.7 });
      const railMat = makeMat(pal.rail, { roughness: 0.28, metalness: 0.78 });

      const zoneGrp = new THREE.Group();
      zoneGrp.position.set(wx, 0, wz);

      if (z.elevation >= 0) {
        const h = Math.max(6, z.elevation);
        zoneGrp.add(f.box(z.w, h, z.d, sideMat, 0, h * 0.5, 0));
        zoneGrp.add(f.box(z.w + 4, 4, z.d + 4, topMat, 0, h + 1.5, 0));
        if (z.hasSteps) {
          const stepW = Math.min(110, z.w * 0.45);
          const steps = Math.max(2, Math.min(4, Math.round(h / 10)));
          for (let s = 0; s < steps; s++) {
            const sh = h * ((steps - s) / (steps + 0.4));
            zoneGrp.add(
              f.box(stepW, sh, 16, topMat, 0, sh * 0.5, z.d * 0.5 + 8 + s * 16)
            );
          }
        }
        if (z.hasRailing) {
          const railY = h + 38;
          zoneGrp.add(f.box(z.w - 8, 5, 6, railMat, 0, railY, -z.d * 0.5 + 4));
          zoneGrp.add(f.box(6, 5, z.d - 8, railMat, -z.w * 0.5 + 4, railY, 0));
          zoneGrp.add(f.box(6, 5, z.d - 8, railMat, z.w * 0.5 - 4, railY, 0));
          for (const px of [-z.w * 0.46, 0, z.w * 0.46]) {
            zoneGrp.add(f.cyl(3.2, 3.2, 38, 8, railMat, px, h + 19, -z.d * 0.5 + 4));
          }
          for (const pz of [-z.d * 0.42, z.d * 0.42]) {
            zoneGrp.add(f.cyl(3.2, 3.2, 38, 8, railMat, -z.w * 0.5 + 4, h + 19, pz));
            zoneGrp.add(f.cyl(3.2, 3.2, 38, 8, railMat, z.w * 0.5 - 4, h + 19, pz));
          }
        }
      } else {
        // Sunken gallery framed recess rim
        const depth = Math.max(6, Math.abs(z.elevation));
        const rim = 14;
        zoneGrp.add(f.box(z.w, 4, z.d, sideMat, 0, 2, 0));
        zoneGrp.add(f.box(z.w + rim * 2, 8, rim, railMat, 0, 5, -z.d * 0.5 - rim * 0.5));
        zoneGrp.add(f.box(z.w + rim * 2, 8, rim, railMat, 0, 5, z.d * 0.5 + rim * 0.5));
        zoneGrp.add(f.box(rim, 8, z.d, railMat, -z.w * 0.5 - rim * 0.5, 5, 0));
        zoneGrp.add(f.box(rim, 8, z.d, railMat, z.w * 0.5 + rim * 0.5, 5, 0));
        if (z.hasRailing) {
          zoneGrp.add(f.box(z.w, 5, 6, railMat, 0, 26 + depth * 0.2, -z.d * 0.5 - 6));
        }
      }

      group.add(zoneGrp);
    }

    // 2. Placeable 3D Decorative Props
    for (const p of props) {
      const [wx, , wz] = canonToWorld3D(p.x, p.y, 0);
      const propGrp = new THREE.Group();
      propGrp.position.set(wx, 0, wz);
      propGrp.rotation.y = p.rotation;
      propGrp.scale.setScalar(p.scale);

      if (p.kind === 'AQUARIUM_TANK') {
        const brass = makeMat('#C89A48', { roughness: 0.3, metalness: 0.8 });
        const water = usePbr
          ? f.glass('#38BDF8', { opacity: 0.42, emissive: '#22D3EE', emissiveIntensity: 0.35 })
          : makeMat('#38BDF8', { opacity: 0.55 });
        const coral = makeMat('#FB7185', { roughness: 0.78 });
        const kelp = makeMat('#16A34A', { roughness: 0.7 });
        propGrp.add(f.box(134, 18, 76, makeMat('#1E3A5F'), 0, 9, 0));
        propGrp.add(f.box(138, 6, 80, brass, 0, 20, 0));
        propGrp.add(f.box(126, 84, 68, water, 0, 64, 0, { cast: false }));
        propGrp.add(f.box(136, 7, 78, brass, 0, 108, 0));
        propGrp.add(f.sphere(18, coral, -24, 42, -4));
        propGrp.add(f.cyl(4, 6, 48, 7, kelp, 26, 48, 8));
      } else if (p.kind === 'PLANTER') {
        const pot = makeMat('#B55A38', { roughness: 0.78 });
        const leafA = makeMat('#2E7D4A', { roughness: 0.72 });
        const leafB = makeMat('#54A863', { roughness: 0.68 });
        propGrp.add(f.cyl(24, 18, 34, 12, pot, 0, 17, 0));
        propGrp.add(f.cyl(26, 25, 6, 12, pot, 0, 35, 0));
        propGrp.add(f.sphere(28, leafA, 0, 62, 0, { cast: true, scale: [1.1, 0.95, 1.1] }));
        propGrp.add(f.sphere(20, leafB, 14, 78, -8, { cast: true }));
        propGrp.add(f.sphere(18, leafB, -14, 74, 10, { cast: true }));
      } else if (p.kind === 'RUG') {
        const rugOuter = makeMat('#8B3448', { roughness: 0.92 });
        const rugInner = makeMat('#D6A44A', { roughness: 0.88 });
        const rugCenter = makeMat('#B3475B', { roughness: 0.9 });
        propGrp.add(f.box(180, 3, 114, rugOuter, 0, 1.6, 0, { cast: false }));
        propGrp.add(f.box(156, 3.6, 92, rugInner, 0, 1.9, 0, { cast: false }));
        propGrp.add(f.box(140, 4.1, 78, rugCenter, 0, 2.2, 0, { cast: false }));
      } else if (p.kind === 'PARTITION') {
        const frame = makeMat('#5C3A24', { roughness: 0.56 });
        const slat = makeMat('#9E6A40', { roughness: 0.5 });
        propGrp.add(f.box(132, 12, 24, frame, 0, 6, 0));
        propGrp.add(f.box(132, 10, 12, frame, 0, 96, 0));
        for (let sx = -54; sx <= 54; sx += 18) {
          propGrp.add(f.box(8, 88, 10, slat, sx, 50, 0));
        }
      } else if (p.kind === 'LAMP_POST') {
        const iron = makeMat('#272932', { roughness: 0.36, metalness: 0.78 });
        const bulb = usePbr ? f.emissive('#FFE49E', 2.0) : makeMat('#FFE49E');
        propGrp.add(f.cyl(14, 18, 12, 12, iron, 0, 6, 0));
        propGrp.add(f.cyl(4.5, 7, 138, 10, iron, 0, 76, 0));
        propGrp.add(f.sphere(16, bulb, 0, 152, 0));
        propGrp.add(f.cyl(4, 20, 12, 10, iron, 0, 168, 0));
      } else if (p.kind === 'LOUNGE_SOFA') {
        const fabric = makeMat('#2F6F7E', { roughness: 0.84 });
        const cushion = makeMat('#5099A8', { roughness: 0.82 });
        const wood = makeMat('#4A2E1E', { roughness: 0.62 });
        propGrp.add(f.box(124, 14, 56, wood, 0, 7, 0));
        propGrp.add(f.box(116, 18, 48, fabric, 0, 22, 4));
        propGrp.add(f.box(122, 34, 16, fabric, 0, 38, -20));
        propGrp.add(f.box(14, 24, 52, fabric, -56, 30, 0));
        propGrp.add(f.box(14, 24, 52, fabric, 56, 30, 0));
        propGrp.add(f.box(46, 16, 12, cushion, -24, 38, -8));
        propGrp.add(f.box(46, 16, 12, cushion, 24, 38, -8));
      }

      group.add(propGrp);
    }

    activeCleanup = () => f.dispose();
  };

  const sync: World1CustomPropsAndElevationsHandle['sync'] = (
    zones,
    props,
    usePbr,
    revisionKey
  ) => {
    const sig =
      revisionKey !== undefined
        ? `${revisionKey}|${zones.length}|${props.length}|${usePbr ? 1 : 0}`
        : `${zones.length}|${props.length}|${usePbr ? 1 : 0}|${JSON.stringify({ z: zones, p: props })}`;
    if (sig === lastSignature) return;
    lastSignature = sig;
    rebuild(zones, props, usePbr);
  };

  const dispose = () => {
    activeCleanup?.();
    activeCleanup = null;
    group.clear();
  };

  return { group, sync, dispose };
}
