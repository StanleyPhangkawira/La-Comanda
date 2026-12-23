import * as THREE from 'three';
import { PatioWeatherState } from '../../types/game';
import {
  WORLD11_AWNING_CRANK_COORDS,
  WORLD11_PATIO_DIVIDER_OBSTACLES,
  WORLD11_PATIO_DIVIDER_Y,
} from '../../engine/worldMechanics';
import { canonToWorld3D } from './world1CameraMath';
import {
  createRoundedBlockGeo,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import { acquireCachedCanvasTexture } from './cache/pbrTextureCache';

export interface World11PatioSyncState {
  hasIndoorPatio: boolean;
  patioWeather: PatioWeatherState;
  awningExtendedSec: number;
  awningCooldownSec: number;
  elapsedSec: number;
}

export interface World11PatioAndAwningHandle {
  group: THREE.Group;
  sync: (state: World11PatioSyncState) => void;
  dispose: () => void;
}

const EXPANDED_LEFT_X = -124;
const EXPANDED_RIGHT_X = 1280;
const EXPANDED_BOT_Y = 856;
const PATIO_WIDTH = EXPANDED_RIGHT_X - EXPANDED_LEFT_X; // 1404
const PATIO_CENTER_X = (EXPANDED_LEFT_X + EXPANDED_RIGHT_X) * 0.5; // 578

function createIndoorWoodParquetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#E6C79C';
    ctx.fillRect(0, 0, 512, 512);
    const plankH = 32;
    const tones = ['#DFBC8E', '#E8CB9F', '#D8B282', '#ECD2AA'];
    for (let row = 0; row < 512 / plankH; row++) {
      const y = row * plankH;
      const offset = (row % 2) * 64;
      for (let col = -1; col < 5; col++) {
        const x = col * 128 + offset;
        ctx.fillStyle = tones[(row * 3 + col + 4) % tones.length];
        ctx.fillRect(x + 1, y + 1, 126, plankH - 2);
        ctx.fillStyle = 'rgba(120, 72, 32, 0.14)';
        ctx.fillRect(x, y, 128, 1.5);
        ctx.fillRect(x, y, 1.5, plankH);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.needsUpdate = true;
  return tex;
}

function createHarborAwningStripeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const stripes = 16;
    const sw = canvas.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#1D4ED8' : '#F8FAFC';
      ctx.fillRect(i * sw, 0, sw, canvas.height);
    }
    // Crisp golden trim line along outer canopy edge
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(0, 0, canvas.width, 8);
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(0, canvas.height - 6, canvas.width, 6);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  tex.needsUpdate = true;
  return tex;
}

/**
 * WORLD 11 (Shifts 103–110): Indoor Harbor Lounge + Exterior Sidewalk Patio
 * architectural split at y = 295, coastal glass conservatory divider with 4 open
 * French-door archways, 3D brass awning crank, smoothly animated retractable striped
 * awning canopy, and dynamic sunburst / rain weather effects over the outdoor patio.
 */
export function buildWorld11PatioAndAwning3D(
  mats: World1UnlitMaterialPool
): World11PatioAndAwningHandle {
  const group = new THREE.Group();
  group.name = 'world11_patio_and_awning_3d';
  group.visible = false;

  const geos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const ownedTexs: THREE.Texture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };

  const whiteTrimMat = mats.getSolid('#F8FAFC');
  const creamStoneMat = mats.getSolid('#E2E8F0');
  const navyFrameMat = mats.getSolid('#1E3A8A');
  const brassMat = mats.getSolid('#F59E0B');
  const brassDarkMat = mats.getSolid('#B45309');
  const glassMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#BAE6FD',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  // 1. Warm Indoor Hardwood Overlay (y = 295..856) contrasting with White Stone Exterior Patio (y = 16..295)
  const indoorDepth = EXPANDED_BOT_Y - WORLD11_PATIO_DIVIDER_Y;
  const indoorCenterY = WORLD11_PATIO_DIVIDER_Y + indoorDepth * 0.5;
  const [inWx, , inWz] = canonToWorld3D(PATIO_CENTER_X, indoorCenterY, 0);
  const parquetTex = acquireCachedCanvasTexture('w11_indoor_parquet_v1', createIndoorWoodParquetTexture);
  ownedTexs.push(parquetTex);
  const indoorFloorMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: parquetTex,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    })
  );
  const indoorFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(PATIO_WIDTH - 4, indoorDepth - 4)),
    indoorFloorMat
  );
  indoorFloor.rotation.x = -Math.PI / 2;
  indoorFloor.position.set(inWx, 0.52, inWz);
  group.add(indoorFloor);

  // Crisp coastal blue-and-white threshold strip right along y = 295
  const [divCx, , divZ] = canonToWorld3D(PATIO_CENTER_X, WORLD11_PATIO_DIVIDER_Y, 0);
  const threshold = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(PATIO_WIDTH, 2.2, 16)),
    creamStoneMat
  );
  threshold.position.set(divCx, 1.1, divZ);
  group.add(threshold);

  const thresholdStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(PATIO_WIDTH, 2.5, 4.5)),
    navyFrameMat
  );
  thresholdStripe.position.set(divCx, 1.25, divZ);
  group.add(thresholdStripe);

  // 2. Glass Conservatory Divider Partitions aligned 1:1 to WORLD11_PATIO_DIVIDER_OBSTACLES
  const potMat = mats.getSolid('#E2E8F0');
  const leafMat = mats.getSolid('#15803D');
  const hydrangeaMat = mats.getSolid('#E0F2FE');
  const potGeo = trackGeo(new THREE.CylinderGeometry(8.5, 6.8, 14, 10));
  const bushGeo = trackGeo(new THREE.SphereGeometry(10.5, 10, 8));
  const bloomGeo = trackGeo(new THREE.SphereGeometry(5.5, 8, 6));

  const dividerStaticGrp = new THREE.Group();
  WORLD11_PATIO_DIVIDER_OBSTACLES.forEach((obs) => {
    const segW = obs.right - obs.left;
    const segCxCanon = (obs.left + obs.right) * 0.5;
    const [sx, , sz] = canonToWorld3D(segCxCanon, WORLD11_PATIO_DIVIDER_Y, 0);

    const segGrp = new THREE.Group();
    segGrp.position.set(sx, 0, sz);

    const dado = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(segW, 46, 14)),
      whiteTrimMat
    );
    dado.position.y = 23;
    segGrp.add(dado);

    const sill = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(segW + 4, 5, 18)),
      navyFrameMat
    );
    sill.position.y = 48;
    segGrp.add(sill);

    const glass = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(segW - 14, 98)),
      glassMat
    );
    glass.position.y = 99;
    segGrp.add(glass);

    const postGeo = trackGeo(new THREE.BoxGeometry(9, 152, 16));
    const postL = new THREE.Mesh(postGeo, whiteTrimMat);
    postL.position.set(-segW * 0.5 + 4.5, 76, 0);
    segGrp.add(postL);
    const postR = new THREE.Mesh(postGeo, whiteTrimMat);
    postR.position.set(segW * 0.5 - 4.5, 76, 0);
    segGrp.add(postR);

    const midMullion = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.5, 98, 9)),
      navyFrameMat
    );
    midMullion.position.set(0, 99, 0);
    segGrp.add(midMullion);

    if (segW >= 140) {
      const pot = new THREE.Mesh(potGeo, potMat);
      pot.position.set(0, 7, -11);
      segGrp.add(pot);
      const bush = new THREE.Mesh(bushGeo, leafMat);
      bush.position.set(0, 19, -11);
      segGrp.add(bush);
      const bloom = new THREE.Mesh(bloomGeo, hydrangeaMat);
      bloom.position.set(0, 26, -11);
      segGrp.add(bloom);
    }

    dividerStaticGrp.add(segGrp);
  });
  mergeStaticMeshesByMaterial(dividerStaticGrp, trackGeo);
  group.add(dividerStaticGrp);

  // Overhead continuous conservatory beam spanning all 4 walkable French-door archways
  const headerBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(PATIO_WIDTH, 18, 22)),
    whiteTrimMat
  );
  headerBeam.position.set(divCx, 159, divZ);
  group.add(headerBeam);

  const headerTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(PATIO_WIDTH, 5, 25)),
    navyFrameMat
  );
  headerTrim.position.set(divCx, 170, divZ);
  group.add(headerTrim);

  // 3. Interactive 3D Brass Awning Crank mounted on the central pillar at (640, 295)
  const [crankX, , crankZ] = canonToWorld3D(
    WORLD11_AWNING_CRANK_COORDS.x,
    WORLD11_AWNING_CRANK_COORDS.y,
    0
  );
  const crankRoot = new THREE.Group();
  crankRoot.position.set(crankX, 66, crankZ + 11);

  const crankPlate = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(22, 26, 6, 5)),
    navyFrameMat
  );
  crankPlate.position.set(0, -13, 0);
  crankRoot.add(crankPlate);

  const crankGear = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(7.5, 7.5, 6, 12)),
    brassMat
  );
  crankGear.rotation.x = Math.PI / 2;
  crankGear.position.set(0, 0, 4);
  crankRoot.add(crankGear);

  const crankHandleGroup = new THREE.Group();
  crankHandleGroup.position.set(0, 0, 7);
  const crankArm = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4, 15, 3)),
    brassDarkMat
  );
  crankArm.position.set(0, 6.5, 0);
  crankHandleGroup.add(crankArm);
  const crankKnob = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 8, 10)),
    mats.getSolid('#7C2D12')
  );
  crankKnob.rotation.x = Math.PI / 2;
  crankKnob.position.set(0, 13.5, 4);
  crankHandleGroup.add(crankKnob);
  crankRoot.add(crankHandleGroup);

  const statusGemMat = trackMat(new THREE.MeshBasicMaterial({ color: '#10B981' }));
  const statusGem = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(4.2, 10, 8)), statusGemMat);
  statusGem.position.set(0, 17, 4);
  crankRoot.add(statusGem);
  group.add(crankRoot);

  // 4. Retractable Navy & White Striped 3D Harbor Awning (extends backwards over patio y = 295 -> 44)
  const awningTex = acquireCachedCanvasTexture('w11_harbor_awning_v1', createHarborAwningStripeTexture);
  ownedTexs.push(awningTex);
  const awningCanopyMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: awningTex,
      side: THREE.DoubleSide,
    })
  );

  const awningFullDepth = 248;
  const awningPivot = new THREE.Group();
  awningPivot.position.set(divCx, 166, divZ - 8);
  group.add(awningPivot);

  // Roller drum housed along the conservatory beam
  const rollerDrum = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(8.5, 8.5, PATIO_WIDTH - 24, 14)),
    brassMat
  );
  rollerDrum.rotation.z = Math.PI / 2;
  awningPivot.add(rollerDrum);

  const awningExtendGroup = new THREE.Group();
  awningPivot.add(awningExtendGroup);

  const canopyPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(PATIO_WIDTH - 36, awningFullDepth)),
    awningCanopyMat
  );
  canopyPlane.rotation.x = -Math.PI / 2 + 0.085;
  canopyPlane.position.set(0, -10.5, -awningFullDepth * 0.5);
  awningExtendGroup.add(canopyPlane);

  const frontValance = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(PATIO_WIDTH - 36, 14, 3.5)),
    navyFrameMat
  );
  frontValance.position.set(0, -24, -awningFullDepth);
  awningExtendGroup.add(frontValance);

  const armGeo = trackGeo(new THREE.CylinderGeometry(2.6, 2.6, awningFullDepth, 8));
  [-480, -160, 160, 480].forEach((ax) => {
    const arm = new THREE.Mesh(armGeo, brassDarkMat);
    arm.rotation.x = Math.PI / 2 + 0.085;
    arm.position.set(ax, -14, -awningFullDepth * 0.5);
    awningExtendGroup.add(arm);
  });

  // 5. Dynamic Weather FX over Exterior Patio (y = 26..286)
  const sunburstGroup = new THREE.Group();
  const sunbeamMat = mats.getAdditive('#FEF08A', 0.24, mats.sunbeamTex);
  const sunbeamGeo = trackGeo(new THREE.PlaneGeometry(210, 260));
  for (let i = 0; i < 5; i++) {
    const bx = EXPANDED_LEFT_X + 180 + i * 260;
    const [wx, , wz] = canonToWorld3D(bx, 152, 0);
    const beam = new THREE.Mesh(sunbeamGeo, sunbeamMat);
    beam.position.set(wx, 128, wz);
    beam.rotation.z = -0.26;
    sunburstGroup.add(beam);
  }
  sunburstGroup.visible = false;
  group.add(sunburstGroup);

  const RAIN_COUNT = 56;
  const rainMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#BAE6FD',
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    })
  );
  const rainDropGeo = trackGeo(new THREE.BoxGeometry(2.4, 34, 2.4));
  const rainInstanced = new THREE.InstancedMesh(rainDropGeo, rainMat, RAIN_COUNT);
  rainInstanced.frustumCulled = false;
  rainInstanced.visible = false;
  const rainDummy = new THREE.Object3D();
  rainDummy.rotation.z = 0.22;
  const rainDrops: Array<{ baseX: number; baseZ: number; phase: number; speed: number }> = [];
  for (let i = 0; i < RAIN_COUNT; i++) {
    const rx = EXPANDED_LEFT_X + 36 + ((i * 97) % (PATIO_WIDTH - 72));
    const ry = 28 + ((i * 61) % 248);
    const [wx, , wz] = canonToWorld3D(rx, ry, 0);
    rainDummy.position.set(wx, 120, wz);
    rainDummy.updateMatrix();
    rainInstanced.setMatrixAt(i, rainDummy.matrix);
    rainDrops.push({
      baseX: wx,
      baseZ: wz,
      phase: (i * 0.19) % 1,
      speed: 1.55 + (i % 4) * 0.22,
    });
  }
  rainInstanced.instanceMatrix.needsUpdate = true;
  group.add(rainInstanced);

  let currentExtend = 0.12;
  let lastElapsed = 0;

  const sync = (state: World11PatioSyncState) => {
    group.visible = state.hasIndoorPatio;
    if (!state.hasIndoorPatio) return;

    const dt =
      lastElapsed > 0 ? Math.min(0.05, Math.max(0.001, state.elapsedSec - lastElapsed)) : 0.016;
    lastElapsed = state.elapsedSec;

    const isExtended = state.awningExtendedSec > 0;
    const targetExtend = isExtended ? 1.0 : 0.11;
    currentExtend = THREE.MathUtils.damp(currentExtend, targetExtend, 6.2, dt);
    awningExtendGroup.scale.set(1, 1, currentExtend);

    // Spin crank handle smoothly while deploying/retracting
    const movingDelta = Math.abs(targetExtend - currentExtend);
    if (movingDelta > 0.015) {
      crankHandleGroup.rotation.z += dt * (isExtended ? -12 : 10);
    }

    // Status jewel feedback color
    if (isExtended) {
      statusGemMat.color.set('#38BDF8');
    } else if (state.patioWeather === 'RAIN' && state.awningCooldownSec <= 0) {
      const pulse = 0.5 + 0.5 * Math.sin(state.elapsedSec * 9);
      statusGemMat.color.set(pulse > 0.5 ? '#F59E0B' : '#EF4444');
    } else if (state.awningCooldownSec > 0) {
      statusGemMat.color.set('#94A3B8');
    } else {
      statusGemMat.color.set('#10B981');
    }

    // Sunburst golden rays (only when SUNBURST and awning retracted)
    const showSunburst = state.patioWeather === 'SUNBURST' && currentExtend < 0.55;
    sunburstGroup.visible = showSunburst;
    if (showSunburst) {
      sunburstGroup.position.x = Math.sin(state.elapsedSec * 0.7) * 14;
    }

    // Diagonal rain streaks (1 InstancedMesh draw call instead of 56)
    const isRaining = state.patioWeather === 'RAIN';
    rainInstanced.visible = isRaining;
    if (isRaining) {
      const floorMinY = currentExtend > 0.65 ? 168 : 16;
      const spanY = 300 - floorMinY;
      for (let i = 0; i < rainDrops.length; i++) {
        const d = rainDrops[i];
        const t = (d.phase + state.elapsedSec * d.speed) % 1;
        const y = 300 - t * spanY;
        const driftX = (t - 0.5) * 44;
        rainDummy.position.set(d.baseX - driftX, y, d.baseZ);
        rainDummy.updateMatrix();
        rainInstanced.setMatrixAt(i, rainDummy.matrix);
      }
      rainInstanced.instanceMatrix.needsUpdate = true;
    }
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
    ownedTexs.forEach((t) => t.dispose());
  };

  return { group, sync, dispose };
}
