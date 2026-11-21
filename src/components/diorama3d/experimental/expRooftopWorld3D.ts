import * as THREE from 'three';
import { getExperimentalWorldTopology } from '../../../engine/floorTopology';
import { Active3DRoomDims, canonToWorld3D } from '../world1CameraMath';
import {
  createExperimentalPbrFactory,
  ExperimentalWorld3DHandle,
} from './experimentalPbrMaterials';
import { buildGroundedTierMesh } from './expTierBuilder';

/**
 * Experimental 3D World 3 — Skyline Rooftop Lounge (`rooftop`)
 * Multi-tier open-air penthouse terrace overlooking a twilight skyline:
 * - Elevated glass-railed VIP sunset deck (left back) with glowing travertine firepit & sofas
 * - Sunken cocktail & tapas lounge bar counter (right side) with backlit bottles & bar stools
 * - Architectural slatted cedar timber pergola casting crisp shadow bands across the terrace
 * - Glowing infinity reflection water trough along the perimeter parapet
 * - Silhouetted twilight city skyscrapers with softly twinkling golden windows
 */
export function buildExpRooftopWorld3D(dims: Active3DRoomDims): ExperimentalWorld3DHandle {
  const f = createExperimentalPbrFactory();
  const group = new THREE.Group();
  group.name = 'exp_skyline_rooftop_lounge';

  const hw = dims.halfW;
  const hd = dims.halfD;

  // PBR Materials
  const slate = f.std('#2A2F3D', { roughness: 0.72, metalness: 0.14 });
  const travertine = f.std('#D6C8B6', { roughness: 0.64, metalness: 0.06 });
  const cedar = f.std('#8F5431', { roughness: 0.54, metalness: 0.08 });
  const darkMetal = f.std('#1C1F27', { roughness: 0.34, metalness: 0.82 });
  const sofaCream = f.std('#EFE6D5', { roughness: 0.84 });
  const cushionRust = f.std('#C25A3E', { roughness: 0.78 });
  const balustradeGlass = f.glass('#BAE6FD', { opacity: 0.34, emissive: '#38BDF8', emissiveIntensity: 0.12 });
  const poolWater = f.glass('#38BDF8', { opacity: 0.56, emissive: '#0EA5E9', emissiveIntensity: 0.45 });
  const fireEmber = f.emissive('#FF8C32', 2.4);
  const fireCore = f.emissive('#FDE047', 2.8);
  const warmLed = f.emissive('#FDBA74', 1.8);
  const skylineTower = f.std('#151926', { roughness: 0.78, metalness: 0.25 });
  const towerWin = f.emissive('#FDE68A', 1.25);

  // 1. Perimeter Concrete Parapet & Glass Wind-Screen Balustrade
  const backZ = -hd;
  group.add(f.box(dims.width + 64, 34, 24, slate, 0, 17, backZ - 12));
  group.add(f.box(dims.width + 44, 62, 8, balustradeGlass, 0, 62, backZ - 10, { cast: false }));
  group.add(f.box(dims.width + 54, 6, 12, darkMetal, 0, 94, backZ - 10));

  for (const side of [-1, 1] as const) {
    const sx = side * (hw + 14);
    group.add(f.box(24, 34, dims.depth + 40, slate, sx, 17, 0));
    group.add(f.box(8, 56, dims.depth + 20, balustradeGlass, sx, 58, 0, { cast: false }));
    group.add(f.box(12, 6, dims.depth + 28, darkMetal, sx, 88, 0));
  }

  // Glowing infinity reflection water trough running behind the back parapet
  group.add(f.box(dims.width - 60, 18, 84, slate, 0, -4, backZ - 64, { cast: false }));
  group.add(f.box(dims.width - 78, 10, 68, poolWater, 0, 6, backZ - 64, { cast: false }));
  group.add(f.box(dims.width - 86, 4, 6, warmLed, 0, 12, backZ - 28, { cast: false }));

  // 2. Grounded Playable Elevated VIP Sunset Lounge Deck (Back-Left) with Corner Firepit
  const expTopo = getExperimentalWorldTopology(
    'rooftop',
    dims.leftX,
    dims.rightX,
    dims.topY,
    dims.botY
  );
  const vipTier = expTopo.tiers[0];
  group.add(
    buildGroundedTierMesh(f, {
      tier: vipTier,
      deckMat: travertine,
      sideMat: slate,
      railMat: darkMetal,
      stepAccentMat: warmLed,
    })
  );
  // Corner firepit + bench tucked inside obstacle[0] bounds
  const fireObs = expTopo.obstacles[0];
  const [fireCx, , fireCz] = canonToWorld3D(
    (fireObs.left + fireObs.right) * 0.5,
    (fireObs.top + fireObs.bottom) * 0.5,
    0
  );
  const fireY = vipTier.elevation;
  group.add(f.box(94, 20, 32, sofaCream, fireCx + 4, fireY + 10, fireCz - 26));
  group.add(f.box(94, 18, 12, cushionRust, fireCx + 4, fireY + 24, fireCz - 36));
  group.add(f.cyl(32, 26, 20, 16, slate, fireCx, fireY + 10, fireCz + 16));
  const flameMesh = f.sphere(16, fireEmber, fireCx, fireY + 24, fireCz + 16, { scale: [1.2, 0.7, 1.2] });
  const coreMesh = f.sphere(10, fireCore, fireCx, fireY + 29, fireCz + 16, { scale: [1, 1.3, 1] });
  group.add(flameMesh, coreMesh);

  // 3. Architectural Slatted Cedar Timber Pergola Spanning Back Half (Casts Shadow Slats!)
  const pergW = dims.width * 0.78;
  const pergH = 290;
  const postXs = [-pergW * 0.5, 0, pergW * 0.5];
  for (const px of postXs) {
    group.add(f.box(18, pergH, 18, darkMetal, px, pergH * 0.5, backZ + 22));
    group.add(f.box(18, pergH, 18, darkMetal, px, pergH * 0.5, backZ + 230));
  }
  group.add(f.box(pergW + 24, 18, 22, darkMetal, 0, pergH, backZ + 22));
  group.add(f.box(pergW + 24, 18, 22, darkMetal, 0, pergH, backZ + 230));
  const slatCount = 17;
  for (let i = 0; i < slatCount; i++) {
    const t = i / (slatCount - 1);
    const sx = -pergW * 0.5 + t * pergW;
    group.add(f.box(14, 12, 236, cedar, sx, pergH + 10, backZ + 126));
  }
  // Warm linear LED strip under front pergola beam
  group.add(f.box(pergW - 30, 5, 6, warmLed, 0, pergH - 10, backZ + 228, { cast: false }));

  // 4. Right-Side Cocktail & Tapas Bar Counter + Stools (Matched 1:1 with floorTopology obstacle)
  const barObs = expTopo.obstacles[1];
  const [barCx, , barZ] = canonToWorld3D(
    (barObs.left + barObs.right) * 0.5,
    (barObs.top + barObs.bottom) * 0.5,
    0
  );
  const barX = barCx + 18;
  group.add(f.box(74, 68, 280, slate, barX, 34, barZ));
  group.add(f.box(88, 10, 294, travertine, barX - 4, 72, barZ));
  group.add(f.box(82, 5, 286, warmLed, barX - 4, 64, barZ, { cast: false }));
  for (const sz of [barZ - 92, barZ, barZ + 92]) {
    group.add(f.cyl(5, 16, 44, 12, darkMetal, barX - 68, 22, sz));
    group.add(f.cyl(18, 17, 10, 14, cushionRust, barX - 68, 46, sz));
  }

  // 5. Twilight City Skyline Silhouette Beyond the Infinity Edge
  const towerSpecs: Array<[number, number, number, number]> = [
    [-680, 420, 130, 120],
    [-510, 560, 150, 130],
    [-310, 480, 140, 115],
    [-120, 640, 160, 140],
    [110, 520, 145, 125],
    [320, 680, 170, 145],
    [540, 460, 135, 115],
    [710, 590, 140, 125],
  ];
  for (const [tx, th, tw, td] of towerSpecs) {
    const tz = backZ - 260 - (Math.abs(tx) % 90);
    group.add(f.box(tw, th, td, skylineTower, tx, th * 0.5 - 120, tz, { cast: false, receive: false }));
    // Warm golden skyscraper window bands
    for (let wy = 140; wy < th - 150; wy += 52) {
      group.add(
        f.box(tw * 0.72, 12, 4, towerWin, tx, wy, tz + td * 0.5 + 2, { cast: false, receive: false })
      );
    }
  }

  const update = (elapsedSec: number, isOutage: boolean) => {
    const flicker = isOutage ? 0.2 : 1 + Math.sin(elapsedSec * 9.5) * 0.14 + Math.cos(elapsedSec * 14) * 0.08;
    fireEmber.emissiveIntensity = 2.2 * flicker;
    fireCore.emissiveIntensity = 2.7 * flicker;
    flameMesh.scale.set(1.18 + Math.sin(elapsedSec * 7) * 0.08, 0.72 + Math.cos(elapsedSec * 11) * 0.14, 1.18);
    coreMesh.position.y = fireY + 29 + Math.sin(elapsedSec * 10) * 3;
    warmLed.emissiveIntensity = isOutage ? 0.16 : 1.75;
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
