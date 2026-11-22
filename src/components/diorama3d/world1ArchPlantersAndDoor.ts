import * as THREE from 'three';
import { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';
import { canonToWorld3D } from './world1CameraMath';
import { createRoundedBlockGeo } from './world1LightingAndMats';
import type { ArchPropsBuildContext } from './world1ArchWindowsAndSconces';

function makeDoorSignTexture(label: string, bgHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.beginPath();
    ctx.roundRect(6, 6, 244, 84, 18);
    ctx.fill();
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#FFFDF7';
    ctx.font = '900 44px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 50);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface ArchPlantersAndDoorResult {
  openSignTex: THREE.CanvasTexture;
  closedSignTex: THREE.CanvasTexture;
  doorSignMat: THREE.MeshBasicMaterial;
}

/**
 * Builds 4 world-themed 3D corner planters (Section 6) and the 3D entrance door
 * threshold (Section 7).
 */
export function buildArchPlantersAndDoor(
  ctx: ArchPropsBuildContext,
  customLayout?: CustomRoomLayout | null
): ArchPlantersAndDoorResult {
  const {
    group,
    mats,
    theme,
    roomSize,
    roomShape,
    isAquatic,
    backZ,
    frontZ,
    leftX,
    rightX,
    roomW,
    creamMat,
    leafDarkMat,
    leafMidMat,
    leafLightMat,
    berryAMat,
    berryBMat,
    budDotGeo,
    shadowMat,
    trackGeo,
    trackMat,
    trackTex,
  } = ctx;

  const { worldTheme } = theme;
  const coords = getDioramaStationCoords(roomSize, customLayout);
  const potDarkMat = mats.getSolid(worldTheme.potDark);
  const potRimMat = mats.getSolid(worldTheme.potRim);
  const soilMat = mats.getSolid('#422618');
  const trunkMat = mats.getSolid('#6E4325');

  const plantStyle = worldTheme.plantStyle;
  const potBodyGeo = trackGeo(new THREE.CylinderGeometry(23, 17, 36, 18));
  const potRimGeo = trackGeo(new THREE.CylinderGeometry(26.5, 25.5, 11, 18));
  const potSoilGeo = trackGeo(new THREE.CylinderGeometry(21, 21, 3, 16));
  const leafPetalGeo = trackGeo(new THREE.SphereGeometry(13.5, 10, 8));
  const frondGeo = trackGeo(new THREE.BoxGeometry(28, 3.5, 9));
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(3.8, 5.2, 26, 8));
  const bloomGeo = trackGeo(new THREE.SphereGeometry(4.4, 8, 6));
  const planterShadowGeo = trackGeo(new THREE.PlaneGeometry(76, 56));

  coords.planters.forEach(({ pid, x, y }) => {
    let [wx, , wz] = canonToWorld3D(x, y, 0);
    // Keep front-left planter clear of L-Lounge notch when that shape is active
    if (roomShape === 'L_LOUNGE' && pid === 'bl') {
      wx = Math.max(wx, leftX + roomW * 0.22 + 52);
    }
    wx = Math.max(leftX + 48, Math.min(rightX - 48, wx));
    wz = Math.max(backZ + 44, Math.min(frontZ - 36, wz));
    const pGrp = new THREE.Group();
    pGrp.name = `planter_3d_${pid}`;
    pGrp.position.set(wx, 0, wz);

    const sh = new THREE.Mesh(planterShadowGeo, shadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(6, 0.8, 6);
    pGrp.add(sh);

    const body = new THREE.Mesh(potBodyGeo, potDarkMat);
    body.position.y = 18;
    pGrp.add(body);

    const rim = new THREE.Mesh(potRimGeo, potRimMat);
    rim.position.y = 38;
    pGrp.add(rim);

    const soil = new THREE.Mesh(potSoilGeo, soilMat);
    soil.position.y = 43.2;
    pGrp.add(soil);

    if (isAquatic) {
      const kelpBladeGeo = trackGeo(createRoundedBlockGeo(8.5, 42, 3.2, 3));
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const blade = new THREE.Mesh(
          kelpBladeGeo,
          i % 3 === 0 ? leafDarkMat : i % 3 === 1 ? leafMidMat : leafLightMat
        );
        blade.scale.y = 0.85 + (i % 3) * 0.25;
        blade.position.set(Math.cos(ang) * 7, 42, Math.sin(ang) * 7);
        blade.rotation.y = ang;
        blade.rotation.z = Math.cos(ang) * 0.16;
        pGrp.add(blade);
      }
    } else if (plantStyle === 'palm' || plantStyle === 'monstera') {
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 54;
      pGrp.add(trunk);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(frondGeo, i % 2 === 0 ? leafMidMat : leafLightMat);
        frond.position.set(Math.cos(ang) * 14, 66 + (i % 2) * 4, Math.sin(ang) * 14);
        frond.rotation.y = -ang;
        frond.rotation.z = -0.28;
        pGrp.add(frond);
      }
    } else if (plantStyle === 'topiary' || plantStyle === 'bonsai') {
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 52;
      pGrp.add(trunk);
      const lowerTier = new THREE.Mesh(leafPetalGeo, leafDarkMat);
      lowerTier.scale.set(1.5, 0.9, 1.4);
      lowerTier.position.set(plantStyle === 'bonsai' ? -6 : 0, 62, 0);
      pGrp.add(lowerTier);
      const upperTier = new THREE.Mesh(leafPetalGeo, leafLightMat);
      upperTier.scale.set(1.1, 0.85, 1.1);
      upperTier.position.set(plantStyle === 'bonsai' ? 7 : 0, 76, 2);
      pGrp.add(upperTier);
    } else {
      const crownOffsets: Array<[number, number, number, number, THREE.Material]> = [
        [-15, 51, 3, 1.0, leafDarkMat],
        [15, 51, 3, 1.0, leafDarkMat],
        [0, 52, -13, 1.05, leafDarkMat],
        [-9, 58, 10, 0.96, leafMidMat],
        [10, 57, 9, 0.94, leafMidMat],
        [0, 62, 0, 1.08, leafLightMat],
        [-7, 66, -3, 0.82, leafLightMat],
        [7, 65, -2, 0.8, leafLightMat],
      ];
      crownOffsets.forEach(([lx, ly, lz, sc, mat]) => {
        const leaf = new THREE.Mesh(leafPetalGeo, mat);
        leaf.scale.set(sc * 1.12, sc * 0.85, sc * 1.02);
        leaf.position.set(lx, ly, lz);
        pGrp.add(leaf);
      });

      const buds: Array<[number, number, number, THREE.Material]> = [
        [-11, 61, 14, berryAMat],
        [11, 63, 11, berryBMat],
        [1, 56, 17, berryAMat],
      ];
      buds.forEach(([bx, by, bz, mat]) => {
        const fl = new THREE.Mesh(bloomGeo, mat);
        fl.position.set(bx, by, bz);
        pGrp.add(fl);
        const center = new THREE.Mesh(budDotGeo, creamMat);
        center.scale.setScalar(0.55);
        center.position.set(bx, by + 1.5, bz + 2.5);
        pGrp.add(center);
      });
    }

    group.add(pGrp);
  });

  // 7. 3D ENTRANCE DOOR (Bottom-Left Carpet Threshold)
  const [doorWx, , doorWz] = canonToWorld3D(coords.doorX, coords.doorY, 0);
  const doorGrp = new THREE.Group();
  doorGrp.name = 'entrance_door_3d';
  doorGrp.position.set(doorWx, 0, doorWz);

  const doorWoodMat = mats.getSolid(worldTheme.doorWood);
  const doorGlassMat = mats.getSolid(worldTheme.doorGlass);
  const openSignTex = trackTex(makeDoorSignTexture('OPEN', '#10B981'));
  const closedSignTex = trackTex(makeDoorSignTexture('CLOSED', '#E11D48'));
  const doorSignMat = trackMat(new THREE.MeshBasicMaterial({ map: openSignTex }));

  doorGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(138, 12, 22, 6)), doorWoodMat));
  const doorGlassStrip = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(108, 6, 12, 4)),
    doorGlassMat
  );
  doorGlassStrip.position.set(0, 11, 0);
  doorGrp.add(doorGlassStrip);

  const doorSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(66, 26)), doorSignMat);
  doorSign.rotation.x = -Math.PI / 2;
  doorSign.position.set(0, 17.8, 2);
  doorGrp.add(doorSign);

  group.add(doorGrp);

  return { openSignTex, closedSignTex, doorSignMat };
}
