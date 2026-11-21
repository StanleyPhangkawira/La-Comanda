import * as THREE from 'three';
import { Active3DRoomDims } from '../world1CameraMath';
import {
  createExperimentalPbrFactory,
  ExperimentalWorld3DHandle,
} from './experimentalPbrMaterials';

/**
 * Experimental 3D World 4 — Neon Night-Market Alley (`neon`)
 * Asymmetric cyberpunk ramen & tapas izakaya alley:
 * - Rain-slick dark basalt alley wings with glowing cyan/magenta puddles
 * - Elevated steel-grate overhead catwalk bridge & upper balcony dining pods
 * - Long illuminated timber barista/izakaya counter along the left flank with red stools
 * - Vertical glowing holographic neon signs & warm swaying red/amber paper lanterns
 * - Industrial steam ducts & high-contrast magenta/cyan/amber PBR rim lighting
 */
export function buildExpNeonAlleyWorld3D(dims: Active3DRoomDims): ExperimentalWorld3DHandle {
  const f = createExperimentalPbrFactory();
  const group = new THREE.Group();
  group.name = 'exp_neon_night_market';

  const hw = dims.halfW;
  const hd = dims.halfD;

  // PBR Materials
  const darkConcrete = f.std('#161826', { roughness: 0.42, metalness: 0.28 });
  const wetAsphalt = f.std('#0E1220', { roughness: 0.12, metalness: 0.48 });
  const steelDark = f.std('#24293B', { roughness: 0.34, metalness: 0.85 });
  const cedarDark = f.std('#523222', { roughness: 0.48, metalness: 0.1 });
  const stoolCrimson = f.std('#BE123C', { roughness: 0.46, metalness: 0.18 });
  const neonMagenta = f.emissive('#F43F8E', 2.4);
  const neonCyan = f.emissive('#22D3EE', 2.2);
  const neonAmber = f.emissive('#FBBF24', 2.0);
  const lanternRed = f.emissive('#FB7185', 1.85);
  const holoGlass = f.glass('#22D3EE', { opacity: 0.32, emissive: '#38BDF8', emissiveIntensity: 0.45 });

  // 1. Rain-Slick Alley Flanking Aprons & High-Rise Industrial Back Wall
  const backZ = -hd;
  group.add(f.box(dims.width + 320, 12, 160, wetAsphalt, 0, -12, hd + 82, { cast: false }));
  group.add(f.box(dims.width + 60, 620, 32, darkConcrete, 0, 310, backZ - 16));
  for (const side of [-1, 1] as const) {
    group.add(f.box(30, 560, dims.depth + 40, darkConcrete, side * (hw + 15), 280, 0));
  }

  // 2. Elevated Steel-Grate Overhead Catwalk Bridge & Upper Balcony Dining Pods
  const catwalkY = 278;
  group.add(f.box(dims.width + 20, 16, 118, steelDark, 0, catwalkY, backZ + 68));
  group.add(f.box(dims.width + 20, 6, 8, neonCyan, 0, catwalkY - 8, backZ + 126, { cast: false }));
  // Guardrail along catwalk front
  group.add(f.box(dims.width, 6, 6, steelDark, 0, catwalkY + 46, backZ + 124));
  for (let px = -hw + 80; px <= hw - 80; px += 120) {
    group.add(f.cyl(4, 4, 46, 8, steelDark, px, catwalkY + 24, backZ + 124));
  }
  // Two elevated balcony dining pods jutting out above left & right rear corners
  for (const side of [-1, 1] as const) {
    const podX = side * (hw - 195);
    const podZ = backZ + 110;
    group.add(f.box(210, 18, 120, steelDark, podX, catwalkY - 2, podZ + 44));
    group.add(f.box(214, 5, 6, side < 0 ? neonMagenta : neonCyan, podX, catwalkY - 12, podZ + 104, {
      cast: false,
    }));
    group.add(f.box(198, 42, 6, holoGlass, podX, catwalkY + 26, podZ + 102, { cast: false }));
    // Glowing silhouette mini table on balcony pod
    group.add(f.box(74, 8, 48, cedarDark, podX, catwalkY + 42, podZ + 38));
    group.add(f.sphere(10, neonAmber, podX, catwalkY + 54, podZ + 38));
  }

  // 3. Long Illuminated Izakaya / Barista Counter (Right Wing) with Stools & Steam Glow
  const barX = hw - 88;
  const barZ = 34;
  group.add(f.box(76, 64, 310, cedarDark, barX, 32, barZ));
  group.add(f.box(92, 10, 324, steelDark, barX - 4, 68, barZ));
  group.add(f.box(84, 5, 314, neonMagenta, barX - 4, 60, barZ, { cast: false }));
  // Glowing soup/espresso hood above counter
  group.add(f.box(96, 48, 220, steelDark, barX, 228, barZ));
  group.add(f.box(86, 6, 206, neonAmber, barX, 202, barZ, { cast: false }));
  for (const sz of [barZ - 110, barZ - 36, barZ + 36, barZ + 110]) {
    group.add(f.cyl(4.5, 14, 42, 10, steelDark, barX - 68, 21, sz));
    group.add(f.cyl(17, 16, 10, 14, stoolCrimson, barX - 68, 45, sz));
  }

  // 4. Vertical Glowing Holographic Neon Signs & Stepped AC Ducts
  const signConfigs: Array<{ x: number; y: number; z: number; h: number; mat: THREE.Material; rotY?: number }> = [
    { x: -hw + 22, y: 235, z: -90, h: 190, mat: neonMagenta, rotY: Math.PI * 0.5 },
    { x: -hw + 22, y: 210, z: 145, h: 150, mat: neonCyan, rotY: Math.PI * 0.5 },
    { x: hw - 22, y: 255, z: -135, h: 175, mat: neonAmber, rotY: -Math.PI * 0.5 },
    { x: -240, y: 420, z: backZ + 12, h: 145, mat: neonCyan },
    { x: 240, y: 420, z: backZ + 12, h: 145, mat: neonMagenta },
  ];
  for (const s of signConfigs) {
    const signGrp = new THREE.Group();
    signGrp.position.set(s.x, s.y, s.z);
    if (s.rotY) signGrp.rotation.y = s.rotY;
    signGrp.add(f.box(58, s.h, 14, steelDark, 0, 0, 0));
    signGrp.add(f.box(46, s.h - 14, 18, s.mat, 0, 0, 2, { cast: false }));
    group.add(signGrp);
  }

  // 5. Swaying Warm Red/Amber Paper Izakaya Lanterns Under the Catwalk
  const lanterns: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) {
    const lx = -hw + 160 + i * ((dims.width - 320) / 7);
    const lGrp = new THREE.Group();
    lGrp.position.set(lx, catwalkY - 22, backZ + 120);
    lGrp.add(f.cyl(2, 2, 26, 6, steelDark, 0, -13, 0, { cast: false }));
    lGrp.add(f.sphere(20, i % 2 === 0 ? lanternRed : neonAmber, 0, -40, 0, { scale: [0.95, 1.35, 0.95] }));
    lGrp.add(f.cyl(12, 12, 6, 10, steelDark, 0, -16, 0, { cast: false }));
    lGrp.add(f.cyl(12, 12, 6, 10, steelDark, 0, -64, 0, { cast: false }));
    group.add(lGrp);
    lanterns.push(lGrp);
  }

  const update = (elapsedSec: number, isOutage: boolean) => {
    if (isOutage) {
      const glitch = Math.sin(elapsedSec * 31) > 0.78 ? 1.6 : 0.15;
      neonMagenta.emissiveIntensity = glitch;
      neonCyan.emissiveIntensity = 0.2;
      neonAmber.emissiveIntensity = 0.15;
      lanternRed.emissiveIntensity = 0.12;
    } else {
      neonMagenta.emissiveIntensity = 2.3 + Math.sin(elapsedSec * 3.1) * 0.25;
      neonCyan.emissiveIntensity = 2.15 + Math.cos(elapsedSec * 2.4) * 0.2;
      neonAmber.emissiveIntensity = 1.95;
      lanternRed.emissiveIntensity = 1.8 + Math.sin(elapsedSec * 2.0) * 0.14;
    }
    lanterns.forEach((l, idx) => {
      l.rotation.z = Math.sin(elapsedSec * 1.45 + idx * 0.85) * 0.08;
    });
  };

  return {
    group,
    update,
    dispose: () => {
      f.dispose();
      group.clear();
    },
  };
}
