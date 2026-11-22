import * as THREE from 'three';
import { World1UnlitMaterialPool } from './world1LightingAndMats';

export interface DishVisualEntry {
  root: THREE.Group;
  ringMat: THREE.ShaderMaterial;
  mealGroup: THREE.Group;
  mealFoodCluster: THREE.Group;
  mealCrumbsGroup: THREE.Group;
  coffeeGroup: THREE.Group;
  coffeeLiquidGroup: THREE.Group;
  dessertGroup: THREE.Group;
  dessertTartCluster: THREE.Group;
  dessertFinishGroup: THREE.Group;
  tapasGroup: THREE.Group;
  tapasCubes: THREE.Mesh[];
  tapasSkewer: THREE.Group;
  steamGroup: THREE.Group;
  steamPuffs: [THREE.Mesh, THREE.Mesh];
}

export interface DishSharedResources {
  geos: {
    ringPlaneGeo: THREE.PlaneGeometry;
    plateGeo: THREE.CylinderGeometry;
    plateWellGeo: THREE.CylinderGeometry;
    cutleryGeo: THREE.BoxGeometry;
    mugGeo: THREE.CylinderGeometry;
    mealMoundGeo: THREE.SphereGeometry;
    garnishDotGeo: THREE.SphereGeometry;
    coffeeDiscGeo: THREE.CylinderGeometry;
    cremaDiscGeo: THREE.CylinderGeometry;
    tartBaseGeo: THREE.CylinderGeometry;
    tartCreamGeo: THREE.CylinderGeometry;
    strawberryGeo: THREE.SphereGeometry;
    tapasCubeGeo: THREE.BoxGeometry;
    skewerStickGeo: THREE.CylinderGeometry;
    steamPuffGeo: THREE.SphereGeometry;
  };
  mats: {
    creamMat: THREE.Material;
    plateBevelMat: THREE.Material;
    plateWarmWellMat: THREE.Material;
    sauceBrownMat: THREE.Material;
    cutleryMat: THREE.Material;
    foodWarmMat: THREE.Material;
    foodCrustMat: THREE.Material;
    foodTomatoMat: THREE.Material;
    foodHerbMat: THREE.Material;
    foodButterMat: THREE.Material;
    coffeeDarkMat: THREE.Material;
    coffeeCreamMat: THREE.Material;
    dessertWellMat: THREE.Material;
    tartCrustMat: THREE.Material;
    tartGoldMat: THREE.Material;
    berryRedMat: THREE.Material;
    mintLeafMat: THREE.Material;
    tapasRimMat: THREE.Material;
    tapasOuterMat: THREE.Material;
    tapasWellMat: THREE.Material;
    tapasYellowMat: THREE.Material;
    oliveGreenMat: THREE.Material;
    salsaRedMat: THREE.Material;
    steamMat: THREE.Material;
  };
}

const PROGRESS_RING_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const PROGRESS_RING_FRAG = `
uniform float uProgress;
uniform vec3 uTrackColor;
uniform float uTrackOpacity;
uniform vec3 uArcColor;
varying vec2 vUv;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float r0 = 0.78;
  float hw = 0.072;
  float aa = max(fwidth(r), 0.015);
  float trackAlpha = (1.0 - smoothstep(hw - aa, hw + aa, abs(r - r0))) * uTrackOpacity;

  float rem = clamp(1.0 - uProgress, 0.0, 1.0);
  float arcAlpha = 0.0;
  if (rem > 0.002) {
    float cwAngle = atan(p.x, p.y);
    float frac = mod(cwAngle + 6.28318530718, 6.28318530718) / 6.28318530718;
    float ringMask = 1.0 - smoothstep(hw + 0.008 - aa, hw + 0.008 + aa, abs(r - r0));
    if (rem >= 0.998) {
      arcAlpha = ringMask;
    } else {
      float angAa = aa / max(r0, 0.1) / 6.28318530718;
      float sweepMask = 1.0 - smoothstep(rem - angAa, rem + angAa, frac);
      vec2 capStart = vec2(0.0, r0);
      float endRad = rem * 6.28318530718;
      vec2 capEnd = vec2(sin(endRad) * r0, cos(endRad) * r0);
      float dCaps = min(length(p - capStart), length(p - capEnd)) - (hw + 0.008);
      float capMask = 1.0 - smoothstep(-aa, aa, dCaps);
      arcAlpha = max(ringMask * sweepMask, capMask);
    }
  }

  float outAlpha = max(trackAlpha, arcAlpha);
  if (outAlpha <= 0.004) discard;
  vec3 trackPremul = uTrackColor * trackAlpha;
  vec3 outPremul = mix(trackPremul, uArcColor, arcAlpha);
  gl_FragColor = vec4(outPremul / outAlpha, outAlpha);
  #include <colorspace_fragment>
}
`;

const MAIN_TRACK_COLOR = new THREE.Color('#E5DAC8');
const MAIN_ARC_COLOR = new THREE.Color('#2E9E6B');
const DESSERT_TRACK_COLOR = new THREE.Color('#FBCFE8');
const DESSERT_ARC_COLOR = new THREE.Color('#EC4899');
const TAPAS_TRACK_COLOR = new THREE.Color('#FED7AA');
const TAPAS_ARC_COLOR = new THREE.Color('#EA580C');

export function createDishSharedResources(
  mats: World1UnlitMaterialPool,
  trackShared: <T extends THREE.BufferGeometry>(g: T) => T,
  sharedGeos: {
    plateGeo: THREE.CylinderGeometry;
    plateWellGeo: THREE.CylinderGeometry;
    cutleryGeo: THREE.BoxGeometry;
    mugGeo: THREE.CylinderGeometry;
  }
): DishSharedResources {
  return {
    geos: {
      ringPlaneGeo: trackShared(new THREE.PlaneGeometry(40, 40)),
      plateGeo: sharedGeos.plateGeo,
      plateWellGeo: sharedGeos.plateWellGeo,
      cutleryGeo: sharedGeos.cutleryGeo,
      mugGeo: sharedGeos.mugGeo,
      mealMoundGeo: trackShared(new THREE.SphereGeometry(6.8, 10, 8)),
      garnishDotGeo: trackShared(new THREE.SphereGeometry(2.1, 8, 6)),
      coffeeDiscGeo: trackShared(new THREE.CylinderGeometry(4.5, 4.5, 0.9, 12)),
      cremaDiscGeo: trackShared(new THREE.CylinderGeometry(2.2, 2.2, 0.9, 10)),
      tartBaseGeo: trackShared(new THREE.CylinderGeometry(6.0, 7.2, 5.2, 12)),
      tartCreamGeo: trackShared(new THREE.CylinderGeometry(5.6, 5.6, 1.5, 12)),
      strawberryGeo: trackShared(new THREE.SphereGeometry(2.5, 8, 6)),
      tapasCubeGeo: trackShared(new THREE.BoxGeometry(4.4, 3.2, 4.0)),
      skewerStickGeo: trackShared(new THREE.CylinderGeometry(0.5, 0.5, 11, 6)),
      steamPuffGeo: trackShared(new THREE.SphereGeometry(1.75, 7, 6)),
    },
    mats: {
      creamMat: mats.getSolid('#FFFDF7'),
      plateBevelMat: mats.getSolid('#D5C8B2'),
      plateWarmWellMat: mats.getSolid('#F3EBDD'),
      sauceBrownMat: mats.getSolid('#92400E'),
      cutleryMat: mats.getSolid('#94A3B8'),
      foodWarmMat: mats.getSolid('#F29F3D'),
      foodCrustMat: mats.getSolid('#C26D1F'),
      foodTomatoMat: mats.getSolid('#E04D2E'),
      foodHerbMat: mats.getSolid('#59A852'),
      foodButterMat: mats.getSolid('#FDE68A'),
      coffeeDarkMat: mats.getSolid('#6F4E37'),
      coffeeCreamMat: mats.getSolid('#E6CCB2'),
      dessertWellMat: mats.getSolid('#FCE7F3'),
      tartCrustMat: mats.getSolid('#D97706'),
      tartGoldMat: mats.getSolid('#F59E0B'),
      berryRedMat: mats.getSolid('#E11D48'),
      mintLeafMat: mats.getSolid('#16A34A'),
      tapasRimMat: mats.getSolid('#C2410C'),
      tapasOuterMat: mats.getSolid('#7C2D12'),
      tapasWellMat: mats.getSolid('#FFF7ED'),
      tapasYellowMat: mats.getSolid('#FBBF24'),
      oliveGreenMat: mats.getSolid('#65A30D'),
      salsaRedMat: mats.getSolid('#DC2626'),
      steamMat: mats.getSolid('#FFFDF7', 0.78),
    },
  };
}

export function buildSeatDish3D(
  res: DishSharedResources,
  trackLocalMat: <T extends THREE.Material>(m: T) => T,
  posX: number,
  posY: number,
  posZ: number
): DishVisualEntry {
  const { geos, mats } = res;
  const dGrp = new THREE.Group();
  dGrp.position.set(posX, posY, posZ);

  const ringMat = trackLocalMat(
    new THREE.ShaderMaterial({
      vertexShader: PROGRESS_RING_VERT,
      fragmentShader: PROGRESS_RING_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uTrackColor: { value: MAIN_TRACK_COLOR.clone() },
        uTrackOpacity: { value: 0.65 },
        uArcColor: { value: MAIN_ARC_COLOR.clone() },
      },
      transparent: true,
      depthWrite: false,
    })
  );
  const ringMesh = new THREE.Mesh(geos.ringPlaneGeo, ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.25;
  dGrp.add(ringMesh);

  // A. Main Plated Entree
  const mealGroup = new THREE.Group();
  const mShadowPlate = new THREE.Mesh(geos.plateGeo, mats.plateBevelMat);
  mShadowPlate.scale.set(1.02, 0.65, 1.02);
  mShadowPlate.position.y = 0.7;
  mealGroup.add(mShadowPlate);
  const mPlate = new THREE.Mesh(geos.plateGeo, mats.creamMat);
  mPlate.position.y = 1.3;
  mealGroup.add(mPlate);
  const mWell = new THREE.Mesh(geos.plateWellGeo, mats.plateWarmWellMat);
  mWell.position.y = 2.1;
  mealGroup.add(mWell);

  const mealFoodCluster = new THREE.Group();
  const entreeCrust = new THREE.Mesh(geos.mealMoundGeo, mats.foodCrustMat);
  entreeCrust.scale.set(1.12, 0.52, 0.92);
  entreeCrust.position.set(0, 3.0, 0.5);
  mealFoodCluster.add(entreeCrust);
  const entreeBody = new THREE.Mesh(geos.mealMoundGeo, mats.foodWarmMat);
  entreeBody.scale.set(1.08, 0.55, 0.88);
  entreeBody.position.set(0, 3.6, 0);
  mealFoodCluster.add(entreeBody);
  const tomato = new THREE.Mesh(geos.garnishDotGeo, mats.foodTomatoMat);
  tomato.scale.set(0.95, 0.7, 0.95);
  tomato.position.set(-2.5, 5.2, -1.2);
  mealFoodCluster.add(tomato);
  const herb = new THREE.Mesh(geos.garnishDotGeo, mats.foodHerbMat);
  herb.scale.set(0.85, 0.65, 0.85);
  herb.position.set(2.8, 5.1, 0.2);
  mealFoodCluster.add(herb);
  const butter = new THREE.Mesh(geos.garnishDotGeo, mats.foodButterMat);
  butter.scale.set(0.65, 0.55, 0.65);
  butter.position.set(0.2, 5.4, 2.0);
  mealFoodCluster.add(butter);
  mealGroup.add(mealFoodCluster);

  const mealCrumbsGroup = new THREE.Group();
  const c1 = new THREE.Mesh(geos.garnishDotGeo, mats.foodCrustMat);
  c1.scale.set(0.42, 0.35, 0.42);
  c1.position.set(-2.5, 2.8, -1.2);
  mealCrumbsGroup.add(c1);
  const c2 = new THREE.Mesh(geos.garnishDotGeo, mats.sauceBrownMat);
  c2.scale.set(0.38, 0.32, 0.38);
  c2.position.set(2.8, 2.8, 1.4);
  mealCrumbsGroup.add(c2);
  const mealFork = new THREE.Mesh(geos.cutleryGeo, mats.cutleryMat);
  mealFork.scale.set(0.92, 0.85, 0.85);
  mealFork.position.set(0, 3.2, 0);
  mealFork.rotation.y = 0.62;
  mealCrumbsGroup.add(mealFork);
  mealCrumbsGroup.visible = false;
  mealGroup.add(mealCrumbsGroup);
  dGrp.add(mealGroup);

  // B. Coffee / Drink Mug Variant
  const coffeeGroup = new THREE.Group();
  const cSaucer = new THREE.Mesh(geos.plateGeo, mats.creamMat);
  cSaucer.scale.set(0.9, 0.7, 0.9);
  cSaucer.position.y = 0.9;
  coffeeGroup.add(cSaucer);
  const cMug = new THREE.Mesh(geos.mugGeo, mats.creamMat);
  cMug.scale.set(1.05, 0.68, 1.05);
  cMug.position.y = 3.6;
  coffeeGroup.add(cMug);
  const coffeeLiquidGroup = new THREE.Group();
  coffeeLiquidGroup.position.y = 6.2;
  coffeeLiquidGroup.add(new THREE.Mesh(geos.coffeeDiscGeo, mats.coffeeDarkMat));
  const cCrema = new THREE.Mesh(geos.cremaDiscGeo, mats.coffeeCreamMat);
  cCrema.position.set(-0.9, 0.25, -0.8);
  coffeeLiquidGroup.add(cCrema);
  coffeeGroup.add(coffeeLiquidGroup);
  coffeeGroup.visible = false;
  dGrp.add(coffeeGroup);

  // C. Berry Tart Dessert
  const dessertGroup = new THREE.Group();
  const dSaucer = new THREE.Mesh(geos.plateGeo, mats.creamMat);
  dSaucer.scale.set(0.98, 0.8, 0.98);
  dSaucer.position.y = 1.1;
  dessertGroup.add(dSaucer);
  const dWell = new THREE.Mesh(geos.plateWellGeo, mats.dessertWellMat);
  dWell.position.y = 2.0;
  dessertGroup.add(dWell);
  const dessertTartCluster = new THREE.Group();
  const tartBase = new THREE.Mesh(geos.tartBaseGeo, mats.tartCrustMat);
  tartBase.position.y = 4.6;
  dessertTartCluster.add(tartBase);
  const tartTop = new THREE.Mesh(geos.tartBaseGeo, mats.tartGoldMat);
  tartTop.scale.set(0.9, 0.85, 0.9);
  tartTop.position.y = 5.0;
  dessertTartCluster.add(tartTop);
  const tartCream = new THREE.Mesh(geos.tartCreamGeo, mats.creamMat);
  tartCream.position.y = 7.4;
  dessertTartCluster.add(tartCream);
  const berry = new THREE.Mesh(geos.strawberryGeo, mats.berryRedMat);
  berry.scale.set(0.95, 1.15, 0.95);
  berry.position.set(0, 9.6, 0);
  dessertTartCluster.add(berry);
  const mint = new THREE.Mesh(geos.garnishDotGeo, mats.mintLeafMat);
  mint.scale.set(1.15, 0.45, 0.72);
  mint.position.set(3.2, 9.0, -0.6);
  dessertTartCluster.add(mint);
  dessertGroup.add(dessertTartCluster);
  const dessertFinishGroup = new THREE.Group();
  const dCrumb = new THREE.Mesh(geos.garnishDotGeo, mats.berryRedMat);
  dCrumb.scale.set(0.45, 0.35, 0.45);
  dCrumb.position.set(-1.5, 2.7, 1.0);
  dessertFinishGroup.add(dCrumb);
  const dFork = new THREE.Mesh(geos.cutleryGeo, mats.cutleryMat);
  dFork.scale.set(0.85, 0.8, 0.8);
  dFork.position.set(0.4, 3.0, 0);
  dFork.rotation.y = -0.58;
  dessertFinishGroup.add(dFork);
  dessertFinishGroup.visible = false;
  dessertGroup.add(dessertFinishGroup);
  dessertGroup.visible = false;
  dGrp.add(dessertGroup);

  // D. Savory Tapas Cazuela
  const tapasGroup = new THREE.Group();
  const tOuter = new THREE.Mesh(geos.plateGeo, mats.tapasOuterMat);
  tOuter.scale.set(1.04, 0.7, 0.9);
  tOuter.position.y = 0.8;
  tapasGroup.add(tOuter);
  const tRim = new THREE.Mesh(geos.plateGeo, mats.tapasRimMat);
  tRim.scale.set(1.02, 0.85, 0.88);
  tRim.position.y = 1.5;
  tapasGroup.add(tRim);
  const tWell = new THREE.Mesh(geos.plateWellGeo, mats.tapasWellMat);
  tWell.scale.set(1.05, 1.0, 0.9);
  tWell.position.y = 2.3;
  tapasGroup.add(tWell);
  const tSalsa = new THREE.Mesh(geos.garnishDotGeo, mats.salsaRedMat);
  tSalsa.scale.set(1.4, 0.3, 0.9);
  tSalsa.position.set(0, 2.9, 0.4);
  tapasGroup.add(tSalsa);

  const tapasCubes: THREE.Mesh[] = [];
  const cubeSpecs: Array<[number, number, THREE.Material]> = [
    [-3.8, -2.0, mats.tartGoldMat],
    [1.4, -2.4, mats.tapasYellowMat],
    [3.6, 1.4, mats.tartCrustMat],
    [-2.2, 2.0, mats.tartGoldMat],
  ];
  cubeSpecs.forEach(([cx, cz, cMat]) => {
    const cube = new THREE.Mesh(geos.tapasCubeGeo, cMat);
    cube.position.set(cx, 4.1, cz);
    tapasGroup.add(cube);
    tapasCubes.push(cube);
  });
  const tapasSkewer = new THREE.Group();
  const stick = new THREE.Mesh(geos.skewerStickGeo, mats.tapasOuterMat);
  stick.rotation.z = Math.PI / 2;
  stick.rotation.y = 0.22;
  stick.position.set(-0.5, 6.2, -1.8);
  tapasSkewer.add(stick);
  const olive = new THREE.Mesh(geos.garnishDotGeo, mats.oliveGreenMat);
  olive.position.set(-1.6, 6.4, -1.6);
  tapasSkewer.add(olive);
  const manchego = new THREE.Mesh(geos.garnishDotGeo, mats.foodButterMat);
  manchego.scale.set(0.85, 0.85, 0.85);
  manchego.position.set(2.2, 6.2, -2.1);
  tapasSkewer.add(manchego);
  tapasGroup.add(tapasSkewer);
  tapasGroup.visible = false;
  dGrp.add(tapasGroup);

  // E. Animated Rising Steam Wisps
  const steamGroup = new THREE.Group();
  const steamA = new THREE.Mesh(geos.steamPuffGeo, mats.steamMat);
  const steamB = new THREE.Mesh(geos.steamPuffGeo, mats.steamMat);
  steamGroup.add(steamA, steamB);
  steamGroup.visible = false;
  dGrp.add(steamGroup);

  dGrp.visible = false;
  return {
    root: dGrp,
    ringMat,
    mealGroup,
    mealFoodCluster,
    mealCrumbsGroup,
    coffeeGroup,
    coffeeLiquidGroup,
    dessertGroup,
    dessertTartCluster,
    dessertFinishGroup,
    tapasGroup,
    tapasCubes,
    tapasSkewer,
    steamGroup,
    steamPuffs: [steamA, steamB],
  };
}

export function syncSeatDish3D(
  entry: DishVisualEntry,
  params: {
    dishMode: 'TAPAS' | 'DESSERT' | 'MAIN';
    progress: number;
    avatarVariant: number;
    seatIdx: number;
    slotIndex: number;
    elapsedSec: number;
  }
) {
  const { dishMode, progress, avatarVariant, seatIdx, slotIndex, elapsedSec } = params;
  const stage = progress < 0.28 ? 0 : progress < 0.62 ? 1 : progress < 0.88 ? 2 : 3;

  entry.ringMat.uniforms.uProgress.value = progress;
  if (dishMode === 'DESSERT') {
    entry.ringMat.uniforms.uTrackColor.value.copy(DESSERT_TRACK_COLOR);
    entry.ringMat.uniforms.uArcColor.value.copy(DESSERT_ARC_COLOR);
    entry.ringMat.uniforms.uTrackOpacity.value = 0.65;
  } else if (dishMode === 'TAPAS') {
    entry.ringMat.uniforms.uTrackColor.value.copy(TAPAS_TRACK_COLOR);
    entry.ringMat.uniforms.uArcColor.value.copy(TAPAS_ARC_COLOR);
    entry.ringMat.uniforms.uTrackOpacity.value = 0.68;
  } else {
    entry.ringMat.uniforms.uTrackColor.value.copy(MAIN_TRACK_COLOR);
    entry.ringMat.uniforms.uArcColor.value.copy(MAIN_ARC_COLOR);
    entry.ringMat.uniforms.uTrackOpacity.value = 0.65;
  }

  const isDrink = (avatarVariant + seatIdx) % 3 === 0;
  entry.mealGroup.visible = dishMode === 'MAIN' && !isDrink;
  entry.coffeeGroup.visible = dishMode === 'MAIN' && isDrink;
  entry.dessertGroup.visible = dishMode === 'DESSERT';
  entry.tapasGroup.visible = dishMode === 'TAPAS';

  if (entry.mealGroup.visible) {
    if (stage < 3) {
      entry.mealFoodCluster.visible = true;
      entry.mealCrumbsGroup.visible = false;
      const foodScale = stage === 0 ? 1.0 : stage === 1 ? 0.72 : 0.44;
      entry.mealFoodCluster.scale.set(foodScale, foodScale, foodScale);
      entry.mealFoodCluster.position.set(stage === 1 ? 1.4 : stage === 2 ? 2.4 : 0, 0, 0);
    } else {
      entry.mealFoodCluster.visible = false;
      entry.mealCrumbsGroup.visible = true;
    }
  } else if (entry.coffeeGroup.visible) {
    const drinkScale = stage === 0 ? 1.0 : stage === 1 ? 0.74 : stage === 2 ? 0.44 : 0.22;
    entry.coffeeLiquidGroup.scale.set(drinkScale, 1, drinkScale);
    entry.coffeeLiquidGroup.position.y = 6.2 - stage * 0.45;
  } else if (entry.dessertGroup.visible) {
    if (stage < 3) {
      entry.dessertTartCluster.visible = true;
      entry.dessertFinishGroup.visible = false;
      const tartScale = stage === 0 ? 1.0 : stage === 1 ? 0.74 : 0.46;
      entry.dessertTartCluster.scale.set(tartScale, tartScale, tartScale);
    } else {
      entry.dessertTartCluster.visible = false;
      entry.dessertFinishGroup.visible = true;
    }
  } else if (entry.tapasGroup.visible) {
    entry.tapasCubes.forEach((cube, cIdx) => {
      cube.visible = cIdx < 4 - stage;
    });
    entry.tapasSkewer.visible = stage <= 1;
  }

  const showSteam = dishMode === 'MAIN' && stage <= 1;
  entry.steamGroup.visible = showSteam;
  if (showSteam) {
    const baseScale = stage === 0 ? 1.0 : 0.68;
    entry.steamPuffs.forEach((puff, pIdx) => {
      const cycle = (elapsedSec * 1.15 + seatIdx * 0.37 + slotIndex * 0.23 + pIdx * 0.5) % 1;
      const riseY = 7.5 + cycle * 11.0;
      const swayX = (pIdx === 0 ? -2.6 : 2.6) + Math.sin(cycle * Math.PI * 2) * 1.4;
      const s = Math.sin(cycle * Math.PI) * baseScale;
      puff.position.set(swayX, riseY, pIdx === 0 ? -1.5 : 1.0);
      puff.scale.setScalar(Math.max(0.01, s));
    });
  }
}
