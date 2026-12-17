import * as THREE from 'three';
import type { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import { canonToWorld3D } from './world1CameraMath';
import {
  createRoundedBlockGeo,
  World1SolidMaterial,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';

export interface StationsExtrasBuildParams {
  group: THREE.Group;
  mats: World1UnlitMaterialPool;
  coords: ReturnType<typeof getDioramaStationCoords>;
  isOpenAir: boolean;
  passShadowMat: World1SolidMaterial;
  passOuterMat: World1SolidMaterial;
  passAccentMat: World1SolidMaterial;
  alcoveOuterMat: World1SolidMaterial;
  tableSideMat: World1SolidMaterial;
  tableTopMat: World1SolidMaterial;
  chairLegMat: World1SolidMaterial;
  creamMat: World1SolidMaterial;
  goldMat: World1SolidMaterial;
  shadowMat: THREE.MeshBasicMaterial;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
}

export interface StationsExtrasHandles {
  coolerGrp: THREE.Group;
  coolerBarMat: THREE.MeshBasicMaterial;
  dessertGrp: THREE.Group;
  tapasGrp: THREE.Group;
  panelGrp: THREE.Group;
  panelFaceMat: THREE.MeshBasicMaterial;
  ledMat: THREE.MeshBasicMaterial;
  sparkHalo: THREE.Mesh;
  sparkHaloMat: THREE.MeshBasicMaterial;
  arcLines: THREE.Line[];
  panelYShift: number;
}

/**
 * Builds secondary service stations: Drink Cooler, Dessert Stand,
 * Tapas Warmer, and Wall/Pedestal Breaker Panel.
 */
export function buildWorld1StationsExtras({
  group,
  mats,
  coords,
  isOpenAir,
  passShadowMat,
  passOuterMat,
  passAccentMat,
  alcoveOuterMat,
  tableSideMat,
  tableTopMat,
  chairLegMat,
  creamMat,
  goldMat,
  shadowMat,
  trackGeo,
  trackMat,
}: StationsExtrasBuildParams): StationsExtrasHandles {
  const addStationShadow = (parent: THREE.Group, w: number, d: number) => {
    const sh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, d)), shadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(3, 0.8, 4);
    parent.add(sh);
  };

  // 3. DETAILED DRINK COOLER
  const [coolWx, , coolWz] = canonToWorld3D(coords.coolerX, coords.coolerY, 0);
  const coolerGrp = new THREE.Group();
  coolerGrp.name = 'cooler_3d';
  coolerGrp.position.set(coolWx, 0, coolWz);
  addStationShadow(coolerGrp, 126, 120);

  coolerGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(96, 22, 92, 18)), passShadowMat));
  const coolTop = new THREE.Mesh(trackGeo(createRoundedBlockGeo(94, 5, 90, 18)), passOuterMat);
  coolTop.position.y = 20;
  coolerGrp.add(coolTop);

  const coolHeader = new THREE.Mesh(trackGeo(createRoundedBlockGeo(80, 3.2, 13, 6)), creamMat);
  coolHeader.position.set(0, 24.5, -34);
  coolerGrp.add(coolHeader);
  const coolHeaderBar = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(64, 3.6, 6, 3)),
    passAccentMat
  );
  coolHeaderBar.position.set(0, 24.8, -34);
  coolerGrp.add(coolHeaderBar);

  const coolRim = new THREE.Mesh(trackGeo(createRoundedBlockGeo(80, 3.5, 44, 10)), alcoveOuterMat);
  coolRim.position.set(0, 23.6, -2);
  coolerGrp.add(coolRim);
  const coolWell = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(72, 2.5, 36, 7)),
    mats.getSolid('#173842')
  );
  coolWell.position.set(0, 25.4, -2);
  coolerGrp.add(coolWell);

  const bottleBodyGeo = trackGeo(new THREE.CylinderGeometry(5.2, 5.2, 13, 10));
  const bottleNeckGeo = trackGeo(new THREE.CylinderGeometry(2.4, 3.2, 5.5, 10));
  const bottleCapGeo = trackGeo(new THREE.CylinderGeometry(3.0, 3.0, 2.0, 10));
  const bottleSpecs = [
    { x: -24, body: '#FB7185', neck: '#FFE4E6' },
    { x: -8, body: '#F59E0B', neck: '#FEF3C7' },
    { x: 8, body: '#34D399', neck: '#D1FAE5' },
    { x: 24, body: '#38BDF8', neck: '#E0F2FE' },
  ];
  bottleSpecs.forEach((b) => {
    const body = new THREE.Mesh(bottleBodyGeo, mats.getSolid(b.body));
    body.position.set(b.x, 31, -2);
    coolerGrp.add(body);
    const neck = new THREE.Mesh(bottleNeckGeo, mats.getSolid(b.neck));
    neck.position.set(b.x, 39.5, -2);
    coolerGrp.add(neck);
    const cap = new THREE.Mesh(bottleCapGeo, goldMat);
    cap.position.set(b.x, 42.8, -2);
    coolerGrp.add(cap);
  });

  const coolHandle = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(4.5, 3, 20, 2)),
    mats.getSolid('#FDE68A')
  );
  coolHandle.position.set(39, 25.5, -2);
  coolerGrp.add(coolHandle);

  const coolerBarMat = trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color('#34D399') }));
  const coolerBar = new THREE.Mesh(trackGeo(createRoundedBlockGeo(68, 3, 7, 3)), coolerBarMat);
  coolerBar.position.set(0, 25.5, 29);
  coolerGrp.add(coolerBar);
  group.add(coolerGrp);

  // 4. DETAILED DESSERT STAND
  const [desWx, , desWz] = canonToWorld3D(coords.dessertX, coords.dessertY, 0);
  const dessertGrp = new THREE.Group();
  dessertGrp.name = 'dessert_stand_3d';
  dessertGrp.position.set(desWx, 0, desWz);
  addStationShadow(dessertGrp, 92, 74);

  dessertGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(64, 17, 46, 10)), tableSideMat));
  const desTop = new THREE.Mesh(trackGeo(createRoundedBlockGeo(64, 5, 46, 10)), tableTopMat);
  desTop.position.y = 16;
  dessertGrp.add(desTop);

  const doily = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(24, 24, 1.4, 20)), creamMat);
  doily.position.y = 21.8;
  dessertGrp.add(doily);
  const pedStem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(4.5, 6.5, 6, 12)),
    mats.getSolid('#D97706')
  );
  pedStem.position.y = 25;
  dessertGrp.add(pedStem);
  const goldTray = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(19, 17.5, 2.6, 18)), goldMat);
  goldTray.position.y = 28.8;
  dessertGrp.add(goldTray);

  const cakeBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(12.5, 13, 6.5, 16)),
    mats.getSolid('#F472B6')
  );
  cakeBase.position.y = 33;
  dessertGrp.add(cakeBase);
  const frosting = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(12.8, 12.6, 2.4, 16)),
    creamMat
  );
  frosting.position.y = 37;
  dessertGrp.add(frosting);
  const berryTop = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(3.2, 8, 6)),
    mats.getSolid('#E11D48')
  );
  berryTop.position.y = 40;
  dessertGrp.add(berryTop);

  const desDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(18.5, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    mats.getSolid('#E0F2FE', 0.34)
  );
  desDome.position.y = 29.8;
  dessertGrp.add(desDome);
  const desKnob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(3.2, 8, 6)), goldMat);
  desKnob.position.y = 49.5;
  dessertGrp.add(desKnob);
  group.add(dessertGrp);

  // 5. DETAILED TAPAS WARMER
  const [tapWx, , tapWz] = canonToWorld3D(coords.tapasX, coords.tapasY, 0);
  const tapasGrp = new THREE.Group();
  tapasGrp.name = 'tapas_stand_3d';
  tapasGrp.position.set(tapWx, 0, tapWz);
  addStationShadow(tapasGrp, 94, 74);

  tapasGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(66, 17, 46, 10)), chairLegMat));
  const tileColors = ['#38BDF8', '#FACC15', '#FB7185', '#34D399'];
  for (let i = 0; i < 4; i++) {
    const tile = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(10, 7, 1.8)),
      mats.getSolid(tileColors[i])
    );
    tile.position.set(-21 + i * 14, 9, 23.2);
    tapasGrp.add(tile);
  }

  const tapSlab = new THREE.Mesh(trackGeo(createRoundedBlockGeo(68, 4.5, 48, 9)), creamMat);
  tapSlab.position.y = 17;
  tapasGrp.add(tapSlab);

  const cazuela = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(14, 11.5, 6, 16)),
    mats.getSolid('#C2410C')
  );
  cazuela.position.set(-10, 24, 0);
  tapasGrp.add(cazuela);
  const bravasSauce = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(11.6, 11.6, 1.4, 14)),
    mats.getSolid('#EA580C')
  );
  bravasSauce.position.set(-10, 27, 0);
  tapasGrp.add(bravasSauce);
  [
    [-14, -3],
    [-8, 3],
    [-5, -4],
  ].forEach(([bx, bz]) => {
    const potato = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.6, 3.6, 4.6)),
      mats.getSolid('#FDE68A')
    );
    potato.position.set(bx, 28.8, bz);
    tapasGrp.add(potato);
  });

  const baguette = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(5, 5, 18, 10)),
    mats.getSolid('#D97706')
  );
  baguette.rotation.z = Math.PI / 2;
  baguette.position.set(16, 25, -7);
  tapasGrp.add(baguette);
  [10, 17, 24].forEach((ox) => {
    const olive = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(2.8, 8, 6)),
      mats.getSolid('#65A30D')
    );
    olive.position.set(ox, 25, 9);
    tapasGrp.add(olive);
  });
  group.add(tapasGrp);

  // 7. WALL / PEDESTAL BREAKER PANEL
  const [panWx, , panWz] = canonToWorld3D(coords.panelX, coords.panelY, 0);
  const panelGrp = new THREE.Group();
  panelGrp.name = 'breaker_panel_3d';
  panelGrp.position.set(panWx + 6, 0, panWz);

  const panelYShift = isOpenAir ? -18 : 0;
  const conduitMat = mats.getSolid('#B45309');
  if (isOpenAir) {
    const pedBase = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(34, 8, 42, 5)),
      mats.getSolid('#334155')
    );
    pedBase.position.set(0, 0, 0);
    panelGrp.add(pedBase);
    const pedPost = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(7, 8, 42, 10)),
      mats.getSolid('#475569')
    );
    pedPost.position.set(0, 21, 0);
    panelGrp.add(pedPost);
  } else {
    const conduitTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4, 4, 150, 8)), conduitMat);
    conduitTop.position.set(0, 148, 0);
    panelGrp.add(conduitTop);
    const conduitBot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4, 4, 68, 8)), conduitMat);
    conduitBot.position.set(0, 34, 0);
    panelGrp.add(conduitBot);
  }

  const boxBack = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(26, 76, 56, 7)),
    mats.getSolid('#1E293B')
  );
  boxBack.position.set(0, 54 + panelYShift, 0);
  panelGrp.add(boxBack);

  const panelFaceMat = trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color('#475569') }));
  const boxFace = new THREE.Mesh(trackGeo(createRoundedBlockGeo(28, 70, 50, 6)), panelFaceMat);
  boxFace.position.set(-4, 57 + panelYShift, 0);
  panelGrp.add(boxFace);

  [72, 112].forEach((hy) => {
    const hinge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 8, 4)), mats.getSolid('#94A3B8'));
    hinge.position.set(-17, hy + panelYShift, -25);
    panelGrp.add(hinge);
  });
  const latch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 14, 4)), mats.getSolid('#CBD5E1'));
  latch.position.set(-18.5, 92 + panelYShift, 18);
  panelGrp.add(latch);

  const boltTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2, 13, 6)), goldMat);
  boltTop.position.set(-18.5, 97 + panelYShift, -2);
  boltTop.rotation.x = 0.32;
  panelGrp.add(boltTop);
  const boltBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2, 13, 6)), goldMat);
  boltBot.position.set(-18.5, 86 + panelYShift, 2);
  boltBot.rotation.x = 0.32;
  panelGrp.add(boltBot);

  const ledMat = trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color('#34D399') }));
  const ledMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(4.8, 10, 8)), ledMat);
  ledMesh.position.set(-19, 114 + panelYShift, 0);
  panelGrp.add(ledMesh);

  const sparkHaloMat = mats.getAdditive('#FACC15', 0.55, mats.sparkGlowTex);
  const sparkHalo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(122, 122)), sparkHaloMat);
  sparkHalo.rotation.y = -Math.PI / 2;
  sparkHalo.position.set(-22, 92 + panelYShift, 0);
  sparkHalo.visible = false;
  panelGrp.add(sparkHalo);

  const arcLineMats = [
    trackMat(new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 })),
    trackMat(new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.96 })),
  ];
  const arcLines = arcLineMats.map((mat, ai) => {
    const pts = new Float32Array(7 * 3);
    const lineGeo = trackGeo(new THREE.BufferGeometry());
    lineGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const line = new THREE.Line(lineGeo, mat);
    line.position.set(-21 - ai * 2, panelYShift, 0);
    line.visible = false;
    panelGrp.add(line);
    return line;
  });

  // Batch static sub-meshes per station while preserving animated/mutable indicators
  coolerGrp.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material === coolerBarMat) o.userData.noMerge = true;
  });
  panelGrp.traverse((o) => {
    if (
      o === ledMesh ||
      o === sparkHalo ||
      o instanceof THREE.Line ||
      (o instanceof THREE.Mesh && o.material === panelFaceMat)
    ) {
      o.userData.noMerge = true;
    }
  });
  mergeStaticMeshesByMaterial(coolerGrp, trackGeo);
  mergeStaticMeshesByMaterial(dessertGrp, trackGeo);
  mergeStaticMeshesByMaterial(tapasGrp, trackGeo);
  mergeStaticMeshesByMaterial(panelGrp, trackGeo);

  group.add(panelGrp);

  return {
    coolerGrp,
    coolerBarMat,
    dessertGrp,
    tapasGrp,
    panelGrp,
    panelFaceMat,
    ledMat,
    sparkHalo,
    sparkHaloMat,
    arcLines,
    panelYShift,
  };
}
