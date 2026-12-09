import * as THREE from 'three';
import { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import {
  WORLD1_PLINTH_H,
  WORLD1_ROOM_D,
  WORLD1_ROOM_W,
} from './world1CameraMath';
import { World1UnlitMaterialPool } from './world1LightingAndMats';
import { makeOpenAirPanoramaTexture } from './openAir/openAirPanoramaTex';
import { createOpenAirPropHelpers, OpenAirBobNode, OpenAirCtx, OpenAirRippleNode } from './openAir/openAirBasePerimeter';
import { buildOpenAirCourtyardOrStreetside } from './openAir/openAirCourtyardStreetside';
import { buildCoastalWaterEffects, buildOpenAirCoastalProps } from './openAir/openAirCoastalBuilder';
import { buildOpenAirBalustradeAndLights, buildOpenAirRooftopOrPlaza } from './openAir/openAirRooftopPlaza';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';

export interface World1OpenAirHandle {
  group: THREE.Group;
  update: (elapsedSec: number, isOutage: boolean) => void;
  dispose: () => void;
}

export function buildWorld1OpenAirPerimeter(
  mats: World1UnlitMaterialPool,
  theme: Diorama2DThemeSpec
): World1OpenAirHandle {
  const { exterior, worldNumber } = theme;
  const group = new THREE.Group();
  group.name = `open_air_perimeter_${theme.id}`;

  const geos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const ownedTexs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => { geos.push(g); return g; };
  const trackMat = <T extends THREE.Material>(m: T): T => { ownedMats.push(m); return m; };
  const trackTex = <T extends THREE.Texture>(t: T): T => { ownedTexs.push(t); return t; };

  const bobbingNodes: OpenAirBobNode[] = [];
  const rippleMeshes: OpenAirRippleNode[] = [];
  const exteriorGlowMats: THREE.MeshBasicMaterial[] = [];

  const panoTex = trackTex(makeOpenAirPanoramaTexture(theme));
  const panoMat = trackMat(new THREE.MeshBasicMaterial({ map: panoTex, side: THREE.BackSide, depthWrite: false }));
  const panoCyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2350, 2350, 1720, 48, 1, true)), panoMat);
  panoCyl.position.set(0, 220, -140);
  panoCyl.renderOrder = -20;
  group.add(panoCyl);

  const isCoastal = worldNumber === 5 || worldNumber === 11;
  const outerGroundMat = mats.getSolid(worldNumber === 5 ? '#0891B2' : worldNumber === 11 ? '#0369A1' : exterior.outerGroundB);
  const outerGround = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(2400, 40)), outerGroundMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.set(0, -WORLD1_PLINTH_H - 2.5, -80);
  group.add(outerGround);

  const halfW = WORLD1_ROOM_W * 0.5;
  const halfD = WORLD1_ROOM_D * 0.5;
  const extY = -WORLD1_PLINTH_H;

  const helpers = createOpenAirPropHelpers(group, mats, trackGeo, bobbingNodes, exteriorGlowMats, extY);
  const ctx: OpenAirCtx = {
    theme,
    group,
    mats,
    halfW,
    halfD,
    extY,
    trackGeo,
    trackMat,
    trackTex,
    bobbingNodes,
    rippleMeshes,
    exteriorGlowMats,
    ...helpers,
  };

  if (!buildOpenAirCourtyardOrStreetside(ctx) && !buildOpenAirCoastalProps(ctx)) {
    buildOpenAirRooftopOrPlaza(ctx);
  }

  const { festoonHaloMats, festoonBulbMats, isAmberPlaza } = buildOpenAirBalustradeAndLights(ctx);
  const { coastalRipples, coastalWaves, coastalSparkles } = buildCoastalWaterEffects(ctx, isCoastal);

  // Mark animated exterior meshes so static geometry batching never merges them
  for (const b of bobbingNodes) {
    b.obj.traverse((o) => {
      o.userData.noMerge = true;
    });
  }
  for (const r of rippleMeshes) r.mesh.userData.noMerge = true;
  for (const r of coastalRipples) r.mesh.userData.noMerge = true;
  for (const w of coastalWaves) w.mesh.userData.noMerge = true;
  for (const s of coastalSparkles) s.mesh.userData.noMerge = true;
  panoCyl.userData.noMerge = true;
  mergeStaticMeshesByMaterial(group, (g) => {
    geos.push(g);
  });

  const update = (elapsedSec: number, isOutage: boolean) => {
    const bulbHex = isOutage ? 0x6b5b4b : isAmberPlaza ? 0xfbbf24 : 0xfef9c3;
    for (let i = 0; i < festoonBulbMats.length; i++) {
      festoonBulbMats[i].color.setHex(bulbHex);
    }
    const baseOpacity = isOutage ? 0.05 : isAmberPlaza ? 0.54 : 0.42;
    for (let i = 0; i < festoonHaloMats.length; i++) {
      festoonHaloMats[i].opacity = isOutage
        ? 0.05
        : baseOpacity + Math.sin(elapsedSec * 2.4 + i * 0.7) * 0.06;
    }
    for (let i = 0; i < exteriorGlowMats.length; i++) {
      exteriorGlowMats[i].opacity = isOutage
        ? 0.08
        : 0.44 + Math.sin(elapsedSec * 2.1 + i * 1.1) * 0.08;
    }
    for (let i = 0; i < bobbingNodes.length; i++) {
      const bNode = bobbingNodes[i];
      bNode.obj.position.y = bNode.baseY + Math.sin(elapsedSec * bNode.speed + bNode.phase) * bNode.amp;
      if (bNode.speed < 2.5) {
        bNode.obj.rotation.z = Math.sin(elapsedSec * bNode.speed * 0.8 + bNode.phase) * 0.05;
      }
    }
    for (let i = 0; i < rippleMeshes.length; i++) {
      const r = rippleMeshes[i];
      const cyc = (elapsedSec * 0.55 + r.phase) % 1;
      const sc = 0.7 + cyc * 0.9;
      r.mesh.scale.set(sc, sc, 1);
    }
    for (let i = 0; i < coastalRipples.length; i++) {
      const r = coastalRipples[i];
      const cyc = (elapsedSec * r.speed + r.phase) % 1;
      const sc = 0.65 + cyc * 1.45;
      r.mesh.scale.set(sc, sc, 1);
      r.mat.opacity = Math.sin(cyc * Math.PI) * r.maxOpacity;
    }
    for (let i = 0; i < coastalWaves.length; i++) {
      const w = coastalWaves[i];
      const cyc = (elapsedSec * w.speed + w.phase) % 1;
      w.mesh.position.z = w.baseZ + cyc * w.driftZ;
      w.mesh.position.x = w.baseX + Math.sin(elapsedSec * 0.7 + w.phase * 6.28) * 10;
      const sx = 0.85 + Math.sin(cyc * Math.PI) * 0.3;
      w.mesh.scale.set(sx, 1, 1);
      w.mat.opacity = Math.sin(cyc * Math.PI) * w.maxOpacity;
    }
    for (let i = 0; i < coastalSparkles.length; i++) {
      const s = coastalSparkles[i];
      const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * s.speed + s.phase);
      s.mat.opacity = 0.08 + pulse * 0.42;
      const sc = 0.65 + pulse * 0.55;
      s.mesh.scale.set(sc, sc, 1);
    }
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
    ownedTexs.forEach((t) => t.dispose());
  };

  return { group, update, dispose };
}
