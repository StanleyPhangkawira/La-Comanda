import * as THREE from 'three';
import {
  WORLD1_ROOM_D,
  WORLD1_ROOM_W,
} from '../world1CameraMath';
import { createRoundedBlockGeo } from '../world1LightingAndMats';
import { OpenAirCtx } from './openAirBasePerimeter';

export interface CoastalWaterHandles {
  coastalRipples: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number; speed: number; maxOpacity: number }>;
  coastalWaves: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; baseX: number; baseZ: number; phase: number; speed: number; driftZ: number; maxOpacity: number }>;
  coastalSparkles: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number; speed: number }>;
}

export function buildOpenAirCoastalProps(ctx: OpenAirCtx): boolean {
  const {
    theme,
    group,
    mats,
    halfW,
    halfD,
    extY,
    trackGeo,
    addTree,
    addStreetLamp,
    addBench,
    addSailboat,
    exteriorGlowMats,
  } = ctx;
  const { worldNumber } = theme;

  if (worldNumber === 5) {
    // -----------------------------------------------------------------------
    const pierWoodMat = mats.getSolid('#B07D52');
    const pierPlankAlt = mats.getSolid('#9A6940');
    const pilingMat = mats.getSolid('#5C3A21');
    const sandMat = mats.getSolid('#F5D799');

    // Wrap-around wooden boardwalk pier deck
    const pierDeck = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(WORLD1_ROOM_W + 300, 14, WORLD1_ROOM_D + 260, 14)),
      pierWoodMat
    );
    pierDeck.position.set(0, extY - 8, 12);
    group.add(pierDeck);

    // Plank accents around the pier perimeter
    for (let i = -8; i <= 8; i++) {
      const pStrip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(22, 2, 118)),
        i % 2 === 0 ? pierPlankAlt : pierWoodMat
      );
      pStrip.position.set(i * 96, extY + 6.5, -halfD - 60);
      group.add(pStrip);
    }

    // Thick wooden mooring bollards + sagging ropes along boardwalk edge
    const bollardGeo = trackGeo(new THREE.CylinderGeometry(11, 13, 46, 10));
    const capGeo = trackGeo(new THREE.CylinderGeometry(12.5, 12.5, 6, 10));
    const ropeMat = mats.getSolid('#E5C48F');
    const backBollardXs = [-760, -520, -260, 0, 260, 520, 760];
    backBollardXs.forEach((bx, idx) => {
      const bPost = new THREE.Mesh(bollardGeo, pilingMat);
      bPost.position.set(bx, extY + 18, -halfD - 110);
      group.add(bPost);
      const cap = new THREE.Mesh(capGeo, mats.getSolid('#FACC15'));
      cap.position.set(bx, extY + 42, -halfD - 110);
      group.add(cap);
      if (idx < backBollardXs.length - 1) {
        const nextX = backBollardXs[idx + 1];
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(bx, extY + 34, -halfD - 110),
          new THREE.Vector3((bx + nextX) * 0.5, extY + 18, -halfD - 110),
          new THREE.Vector3(nextX, extY + 34, -halfD - 110)
        );
        const rope = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 10, 3.2, 6, false)), ropeMat);
        group.add(rope);
      }
    });

    // Sunlit Golden Sand Beach Bar on the right flank with striped beach umbrellas
    const beach = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(290, 320, 12, 18)),
      sandMat
    );
    beach.scale.set(0.85, 1, 1.35);
    beach.position.set(halfW + 250, extY - 6, 40);
    group.add(beach);

    // Striped Beach Umbrellas on sand beach
    [
      [halfW + 195, -90, '#EF4444'],
      [halfW + 220, 140, '#0284C7'],
    ].forEach(([ux, uz, col]) => {
      const uGrp = new THREE.Group();
      uGrp.position.set(ux as number, extY, uz as number);
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.8, 86, 8)), mats.getSolid('#FFFDF7'));
      pole.position.y = 43;
      uGrp.add(pole);
      const canopy = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(54, 24, 12)), mats.getSolid(col as string));
      canopy.position.y = 86;
      uGrp.add(canopy);
      const stripeRing = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(42, 18, 12)), mats.getSolid('#FFFDF7'));
      stripeRing.position.y = 90;
      uGrp.add(stripeRing);
      group.add(uGrp);
    });

    // Red-and-White Coastal Lighthouse on rocky outcrop at back-left
    const lhGrp = new THREE.Group();
    lhGrp.position.set(-540, extY - 4, -halfD - 250);
    const rock = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(68, 0)), mats.getSolid('#64748B'));
    rock.scale.set(1.3, 0.55, 1.1);
    rock.position.y = 14;
    lhGrp.add(rock);
    const tower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(20, 32, 148, 14)), mats.getSolid('#FFFDF7'));
    tower.position.y = 96;
    lhGrp.add(tower);
    [68, 118].forEach((sy) => {
      const band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(26, 29, 24, 14)), mats.getSolid('#DC2626'));
      band.position.y = sy;
      lhGrp.add(band);
    });
    const beacon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(18, 18, 22, 12)), mats.getSolid('#FEF08A'));
    beacon.position.y = 180;
    lhGrp.add(beacon);
    const dome = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(22, 22, 12)), mats.getSolid('#DC2626'));
    dome.position.y = 202;
    lhGrp.add(dome);
    const lhHaloMat = mats.getAdditive('#FEF08A', 0.55, mats.warmGlowTex);
    exteriorGlowMats.push(lhHaloMat);
    const lhHalo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(140, 140)), lhHaloMat);
    lhHalo.position.set(0, 182, 24);
    lhGrp.add(lhHalo);
    group.add(lhGrp);

    // Close bobbing 3D sailboats in the turquoise bay right behind & left of pier
    addSailboat(-80, -halfD - 245, 1.05, '#EA580C', '#FFFDF7', 0.2);
    addSailboat(370, -halfD - 275, 0.92, '#0284C7', '#FEF3C7', -0.25);
    addSailboat(-halfW - 230, -80, 0.85, '#F59E0B', '#FFFDF7', 0.9);

    // Swaying coastal palms flanking the pier
    addTree(-halfW - 110, -halfD - 60, 'palm');
    addTree(halfW + 130, -halfD - 70, 'palm');
    addTree(-halfW - 120, 210, 'palm');
    addTree(halfW + 150, 230, 'palm');
    return true;
  }

  if (worldNumber === 11) {
    const promMat = mats.getSolid('#E2E8F0');
    const wallStoneMat = mats.getSolid('#94A3B8');
    const prom = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(WORLD1_ROOM_W + 320, 14, WORLD1_ROOM_D + 220, 28)),
      promMat
    );
    prom.position.set(0, extY - 8, 20);
    group.add(prom);

    // White Belle-Époque curved outer promenade curb along seawall
    const seawall = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(WORLD1_ROOM_W + 340, 16, 24, 8)),
      wallStoneMat
    );
    seawall.position.set(0, extY + 2, -halfD - 95);
    group.add(seawall);

    // Classic Belle-Époque Promenade Lamps & Benches
    [-540, -180, 180, 540].forEach((lx) => addStreetLamp(lx, -halfD - 95, 142, '#F8FAFC'));
    addBench(-360, -halfD - 70, 0, '#1E3A8A');
    addBench(360, -halfD - 70, 0, '#1E3A8A');
    addBench(-halfW - 110, 40, Math.PI / 2, '#1E3A8A');
    addBench(halfW + 110, 40, -Math.PI / 2, '#1E3A8A');

    // Close bobbing luxury yachts in the sapphire bay right beyond seawall
    addSailboat(-340, -halfD - 240, 1.1, '#1E3A8A', '#F8FAFC', 0.16);
    addSailboat(120, -halfD - 275, 0.96, '#0284C7', '#F8FAFC', -0.22);
    addSailboat(-halfW - 245, -140, 0.9, '#1D4ED8', '#F8FAFC', 1.15);

    // Green Santa Clara Rocky Bay Islet with miniature white lighthouse at back-right
    const isle = new THREE.Group();
    isle.position.set(520, extY - 4, -halfD - 270);
    const baseRock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(118, 146, 36, 12)), mats.getSolid('#475569'));
    baseRock.scale.set(1.3, 1, 0.78);
    baseRock.position.y = 14;
    isle.add(baseRock);
    const hill = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(92, 12, 8)), mats.getSolid('#15803D'));
    hill.scale.set(1.35, 0.62, 0.85);
    hill.position.y = 42;
    isle.add(hill);
    const miniHouse = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34, 28, 26)), mats.getSolid('#FFFDF7'));
    miniHouse.position.set(0, 94, 0);
    isle.add(miniHouse);
    const miniRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(28, 18, 4)), mats.getSolid('#DC2626'));
    miniRoof.rotation.y = Math.PI / 4;
    miniRoof.position.set(0, 117, 0);
    isle.add(miniRoof);
    group.add(isle);
    return true;
  }

  return false;
}

export function buildCoastalWaterEffects(ctx: OpenAirCtx, isCoastal: boolean): CoastalWaterHandles {
  const { group, trackGeo, extY, halfW, halfD } = ctx;
  const coastalRipples: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    phase: number;
    speed: number;
    maxOpacity: number;
  }> = [];
  const coastalWaves: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    baseX: number;
    baseZ: number;
    phase: number;
    speed: number;
    driftZ: number;
    maxOpacity: number;
  }> = [];
  const coastalSparkles: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    phase: number;
    speed: number;
  }> = [];

  if (isCoastal) {
    // 1. Soft expanding & fading ripples around the boats, lighthouse rock, and flanks
    const rippleGeo = trackGeo(new THREE.RingGeometry(34, 42, 24));
    const rippleSpots: Array<[number, number, number, number]> = [
      [-540, -halfD - 250, 0.0, 0.32],
      [-140, -halfD - 290, 0.35, 0.28],
      [260, -halfD - 310, 0.68, 0.3],
      [40, -halfD - 210, 0.18, 0.26],
      [-1050, -halfD - 260, 0.45, 0.29],
      [920, -halfD - 240, 0.78, 0.27],
      [-halfW - 340, 20, 0.22, 0.31],
      [-halfW - 480, -240, 0.62, 0.28],
      [halfW + 460, -260, 0.5, 0.29],
    ];
    rippleSpots.forEach(([rx, rz, phase, speed]) => {
      const mat = new THREE.MeshBasicMaterial({
        color: '#E0F2FE',
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      });
      ctx.trackMat(mat);
      const mesh = new THREE.Mesh(rippleGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(rx, extY - 1.2, rz);
      group.add(mesh);
      coastalRipples.push({ mesh, mat, phase, speed, maxOpacity: 0.26 });
    });

    // 2. Drifting seafoam wave crests rolling gently across the entire bay & flanks
    const waveGeo = trackGeo(new THREE.PlaneGeometry(150, 9));
    const waveSpots: Array<[number, number, number, number, number]> = [
      [-1350, -halfD - 240, 0.1, 0.38, 24],
      [-980, -halfD - 380, 0.42, 0.36, 26],
      [-760, -halfD - 200, 0.65, 0.41, 22],
      [-420, -halfD - 190, 0.0, 0.45, 22],
      [-120, -halfD - 220, 0.28, 0.4, 24],
      [200, -halfD - 200, 0.56, 0.42, 20],
      [480, -halfD - 230, 0.82, 0.38, 22],
      [840, -halfD - 210, 0.22, 0.4, 24],
      [1180, -halfD - 320, 0.58, 0.37, 26],
      [-620, -halfD - 520, 0.33, 0.34, 28],
      [-280, -halfD - 340, 0.15, 0.36, 26],
      [110, -halfD - 360, 0.48, 0.35, 26],
      [420, -halfD - 330, 0.75, 0.38, 24],
      [740, -halfD - 480, 0.12, 0.34, 28],
      [-halfW - 360, -180, 0.25, 0.4, 20],
      [-halfW - 440, 120, 0.7, 0.38, 22],
      [-halfW - 300, 320, 0.4, 0.42, 20],
      [halfW + 440, -320, 0.35, 0.39, 22],
      [halfW + 520, -100, 0.8, 0.37, 22],
    ];
    waveSpots.forEach(([wx, wz, phase, speed, driftZ]) => {
      const mat = new THREE.MeshBasicMaterial({
        color: '#BAE6FD',
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      });
      ctx.trackMat(mat);
      const mesh = new THREE.Mesh(waveGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(wx, extY - 1.0, wz);
      group.add(mesh);
      coastalWaves.push({ mesh, mat, baseX: wx, baseZ: wz, phase, speed, driftZ, maxOpacity: 0.24 });
    });

    // 3. Sunlit water sparkles across the bay & flanks
    const sparkleGeo = trackGeo(new THREE.CircleGeometry(6.5, 6));
    const sparkleSpots: Array<[number, number, number, number]> = [
      [-1280, -halfD - 280, 0.5, 2.2],
      [-940, -halfD - 210, 1.7, 2.0],
      [-620, -halfD - 190, 0.2, 2.1],
      [-350, -halfD - 260, 1.1, 2.4],
      [-190, -halfD - 175, 2.3, 1.9],
      [60, -halfD - 255, 0.7, 2.6],
      [310, -halfD - 210, 1.8, 2.2],
      [540, -halfD - 280, 2.9, 2.0],
      [880, -halfD - 240, 0.9, 2.3],
      [1220, -halfD - 310, 2.1, 2.1],
      [-450, -halfD - 460, 1.3, 2.2],
      [-80, -halfD - 350, 1.5, 2.5],
      [210, -halfD - 390, 0.4, 2.3],
      [640, -halfD - 440, 2.6, 2.1],
      [-halfW - 320, -120, 0.8, 2.4],
      [-halfW - 460, 180, 1.9, 2.0],
      [halfW + 460, -240, 1.2, 2.2],
    ];
    sparkleSpots.forEach(([sx, sz, phase, speed]) => {
      const mat = new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      });
      ctx.trackMat(mat);
      const mesh = new THREE.Mesh(sparkleGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(sx, extY - 0.8, sz);
      group.add(mesh);
      coastalSparkles.push({ mesh, mat, phase, speed });
    });
  }
  return { coastalRipples, coastalWaves, coastalSparkles };
}
