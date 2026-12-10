import * as THREE from 'three';
import type { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import { canonToWorld3D, STATION_TABLE_3D_TOP_Y } from './world1CameraMath';
import { createFloorOutline, FloorOutlineHandle } from './world1FloorOutline';
import {
  createRoundedBlockGeo,
  World1SolidMaterial,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';

export interface TakeoutStationsBuildParams {
  group: THREE.Group;
  mats: World1UnlitMaterialPool;
  coords: ReturnType<typeof getDioramaStationCoords>;
  trimMeshes: THREE.Mesh[];
  addShadow: (parent: THREE.Group, w: number, d: number) => void;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  walnutLightMat: World1SolidMaterial;
  brassMat: World1SolidMaterial;
  creamMat: World1SolidMaterial;
  butcherTopMat: World1SolidMaterial;
  butcherSideMat: World1SolidMaterial;
  paperMat: World1SolidMaterial;
  inkLineMat: World1SolidMaterial;
  crimsonMat: World1SolidMaterial;
  tealMat: World1SolidMaterial;
  tealDarkMat: World1SolidMaterial;
  plumBakeliteMat: World1SolidMaterial;
  plumDarkMat: World1SolidMaterial;
  velvetBlotterMat: World1SolidMaterial;
  kraftMat: World1SolidMaterial;
  kraftLightMat: World1SolidMaterial;
  kraftDarkMat: World1SolidMaterial;
  twineMat: World1SolidMaterial;
  orangeKnobMat: World1SolidMaterial;
  tableSideMat: World1SolidMaterial;
  tableTopMat: World1SolidMaterial;
  chairLegMat: World1SolidMaterial;
  goldMat: World1SolidMaterial;
}

export interface TakeoutStationsHandles {
  packagingGrp: THREE.Group;
  activeBag: THREE.Group;
  phoneGrp: THREE.Group;
  phoneBody: THREE.Group;
  handsetGrp: THREE.Group;
  phoneBeacon: THREE.Mesh;
  phoneRingWaves: THREE.Mesh[];
  phoneOutline: FloorOutlineHandle;
  PHONE_BASE_Y: number;
}

/**
 * Builds the Packaging Station and Phone Station 3D groups for takeout worlds.
 */
export function buildWorld1TakeoutStations({
  group,
  mats,
  coords,
  trimMeshes,
  addShadow,
  trackGeo,
  walnutLightMat,
  brassMat,
  creamMat,
  butcherTopMat,
  butcherSideMat,
  paperMat,
  inkLineMat,
  crimsonMat,
  tealMat,
  tealDarkMat,
  plumBakeliteMat,
  plumDarkMat,
  velvetBlotterMat,
  kraftMat,
  kraftLightMat,
  kraftDarkMat,
  twineMat,
  orangeKnobMat,
  tableSideMat,
  tableTopMat,
  chairLegMat,
  goldMat,
}: TakeoutStationsBuildParams): TakeoutStationsHandles {
  const DECK_Y = STATION_TABLE_3D_TOP_Y;

  // 3. SLIM PACKAGING STATION
  const [packWx, , packWz] = canonToWorld3D(coords.packagingX, coords.packagingY, 0);
  const packagingGrp = new THREE.Group();
  packagingGrp.name = 'packaging_station_3d';
  packagingGrp.position.set(packWx, 0, packWz);
  addShadow(packagingGrp, 132, 50);

  const packPlinth = new THREE.Mesh(trackGeo(createRoundedBlockGeo(96, 6.5, 28, 8)), chairLegMat);
  packPlinth.position.y = 0.5;
  packagingGrp.add(packPlinth);
  const packSillGlow = new THREE.Mesh(trackGeo(createRoundedBlockGeo(74, 1.8, 3.2, 1.4)), twineMat);
  packSillGlow.position.set(0, 1.5, 16.5);
  packagingGrp.add(packSillGlow);

  const packBody = new THREE.Mesh(trackGeo(createRoundedBlockGeo(116, 16, 36, 11)), tableSideMat);
  packBody.position.y = 6.5;
  packagingGrp.add(packBody);
  const packTopRim = new THREE.Mesh(trackGeo(createRoundedBlockGeo(116, 4.0, 36, 11)), tableTopMat);
  packTopRim.position.y = 22.0;
  packagingGrp.add(packTopRim);

  const butcherSide = new THREE.Mesh(trackGeo(createRoundedBlockGeo(104, 2.4, 29, 8)), butcherSideMat);
  butcherSide.position.y = 25.0;
  packagingGrp.add(butcherSide);
  const butcherTop = new THREE.Mesh(trackGeo(createRoundedBlockGeo(104, 2.0, 28, 8)), butcherTopMat);
  butcherTop.position.y = 26.8;
  packagingGrp.add(butcherTop);

  const packTrim = new THREE.Mesh(trackGeo(createRoundedBlockGeo(112, 1.6, 37.2, 11)), goldMat);
  packTrim.position.y = 21.8;
  packTrim.visible = false;
  packagingGrp.add(packTrim);
  trimMeshes.push(packTrim);

  const wrapMat = new THREE.Mesh(trackGeo(createRoundedBlockGeo(44, 1.2, 22, 4)), creamMat);
  wrapMat.position.set(0, DECK_Y + 0.6, 0);
  packagingGrp.add(wrapMat);

  const kraftLayers = [kraftDarkMat, kraftMat, kraftLightMat];
  for (let i = 0; i < 3; i++) {
    const flatBox = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(19 - i * 0.6, 1.8, 16 - i * 0.4, 2)),
      kraftLayers[i]
    );
    flatBox.position.set(-37, DECK_Y + 0.8 + i * 1.9, -2.5);
    packagingGrp.add(flatBox);
  }
  const spoolBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.4, 4.4, 1.6, 12)), walnutLightMat);
  spoolBase.position.set(-33, DECK_Y + 1.6, 8);
  packagingGrp.add(spoolBase);
  const spoolBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.6, 3.6, 5.2, 12)), creamMat);
  spoolBody.position.set(-33, DECK_Y + 4.4, 8);
  packagingGrp.add(spoolBody);
  const spoolStripe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.8, 3.8, 1.4, 12)), crimsonMat);
  spoolStripe.position.set(-33, DECK_Y + 4.4, 8);
  packagingGrp.add(spoolStripe);
  const spoolTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.4, 4.4, 1.4, 12)), walnutLightMat);
  spoolTop.position.set(-33, DECK_Y + 7.2, 8);
  packagingGrp.add(spoolTop);

  const tapeBase = new THREE.Mesh(trackGeo(createRoundedBlockGeo(15, 5.2, 9.5, 2.8)), tealMat);
  tapeBase.position.set(37, DECK_Y + 0.8, -4.5);
  packagingGrp.add(tapeBase);
  const tapeSide = new THREE.Mesh(trackGeo(createRoundedBlockGeo(15.4, 1.8, 9.8, 2.8)), tealDarkMat);
  tapeSide.position.set(37, DECK_Y + 0.6, -4.5);
  packagingGrp.add(tapeSide);
  const tapeRoll = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 4.2, 3.2, 14)), twineMat);
  tapeRoll.rotation.x = Math.PI / 2;
  tapeRoll.position.set(36, DECK_Y + 5.8, -4.5);
  packagingGrp.add(tapeRoll);
  const tapeCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 1.8, 3.6, 10)), tealMat);
  tapeCore.rotation.x = Math.PI / 2;
  tapeCore.position.set(36, DECK_Y + 5.8, -4.5);
  packagingGrp.add(tapeCore);

  const stampBase = new THREE.Mesh(trackGeo(createRoundedBlockGeo(13, 2.4, 7.5, 2)), plumDarkMat);
  stampBase.position.set(37, DECK_Y + 0.8, 7.5);
  packagingGrp.add(stampBase);
  const stampPad = new THREE.Mesh(trackGeo(createRoundedBlockGeo(10.5, 1.6, 5.5, 1.4)), crimsonMat);
  stampPad.position.set(37, DECK_Y + 2.8, 7.5);
  packagingGrp.add(stampPad);

  const activeBag = new THREE.Group();
  activeBag.position.set(0, DECK_Y + 1.6, 0);
  activeBag.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(26, 15, 18, 3)), kraftMat));
  const twineA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(27, 15.6, 2.2)), creamMat);
  twineA.position.y = 7.8;
  activeBag.add(twineA);
  const twineB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 15.6, 19)), creamMat);
  twineB.position.y = 7.8;
  activeBag.add(twineB);
  const waxSeal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.8, 3.8, 1.6, 12)), crimsonMat);
  waxSeal.position.set(0, 15.8, 0);
  activeBag.add(waxSeal);
  activeBag.visible = false;
  packagingGrp.add(activeBag);
  group.add(packagingGrp);

  // 4. SLIM PHONE STATION
  const [phWx, , phWz] = canonToWorld3D(coords.phoneX, coords.phoneY, 0);
  const phoneGrp = new THREE.Group();
  phoneGrp.name = 'phone_station_3d';
  phoneGrp.position.set(phWx, 0, phWz);
  addShadow(phoneGrp, 108, 48);

  const phPlinth = new THREE.Mesh(trackGeo(createRoundedBlockGeo(76, 6.5, 26, 8)), chairLegMat);
  phPlinth.position.y = 0.5;
  phoneGrp.add(phPlinth);
  const phBody = new THREE.Mesh(trackGeo(createRoundedBlockGeo(94, 16, 35, 10)), tableSideMat);
  phBody.position.y = 6.5;
  phoneGrp.add(phBody);
  const phTop = new THREE.Mesh(trackGeo(createRoundedBlockGeo(94, 4.5, 35, 10)), tableTopMat);
  phTop.position.y = 22.0;
  phoneGrp.add(phTop);
  const phBrassBar = new THREE.Mesh(trackGeo(createRoundedBlockGeo(70, 2.4, 2.2, 1.1)), brassMat);
  phBrassBar.position.set(0, 13.5, 17.5);
  phoneGrp.add(phBrassBar);

  const phTrim = new THREE.Mesh(trackGeo(createRoundedBlockGeo(90, 1.6, 36.2, 10)), goldMat);
  phTrim.position.y = 21.8;
  phTrim.visible = false;
  phoneGrp.add(phTrim);
  trimMeshes.push(phTrim);

  const blotter = new THREE.Mesh(trackGeo(createRoundedBlockGeo(74, 1.6, 25, 6)), velvetBlotterMat);
  blotter.position.set(0, 26.2, 0);
  phoneGrp.add(blotter);

  const notepadGrp = new THREE.Group();
  notepadGrp.position.set(22, DECK_Y + 0.2, 1);
  notepadGrp.rotation.y = -0.09;
  notepadGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(20, 2.0, 21, 2.2)), paperMat));
  const clipTop = new THREE.Mesh(trackGeo(createRoundedBlockGeo(20, 2.3, 4.2, 1.4)), walnutLightMat);
  clipTop.position.set(0, 0.2, -8.4);
  notepadGrp.add(clipTop);
  const brassClip = new THREE.Mesh(trackGeo(createRoundedBlockGeo(9, 2.8, 2.8, 1)), brassMat);
  brassClip.position.set(0, 0.6, -9.8);
  notepadGrp.add(brassClip);
  [-2.5, 2.0, 6.2].forEach((lz, i) => {
    const line = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13 - i * 1.5, 0.5, 1.3)), inkLineMat);
    line.position.set(-1, 2.1, lz);
    notepadGrp.add(line);
  });
  const pencil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 16, 6)), orangeKnobMat);
  pencil.rotation.x = Math.PI / 2;
  pencil.rotation.z = 0.26;
  pencil.position.set(12, 2.0, 1);
  notepadGrp.add(pencil);
  phoneGrp.add(notepadGrp);

  const PHONE_BASE_Y = DECK_Y + 0.2;
  const phoneBody = new THREE.Group();
  phoneBody.position.set(-15, PHONE_BASE_Y, -1);
  phoneBody.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(34, 9.5, 21, 5.5)), plumBakeliteMat));
  const dialRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7.2, 7.2, 1.8, 16)), brassMat);
  dialRing.position.set(0, 8.2, 5.5);
  dialRing.rotation.x = 0.45;
  phoneBody.add(dialRing);
  const dialFace = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.6, 5.6, 2.0, 16)), creamMat);
  dialFace.position.set(0, 8.5, 5.7);
  dialFace.rotation.x = 0.45;
  phoneBody.add(dialFace);
  const dialCenter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.2, 2.2, 2.2, 10)), plumBakeliteMat);
  dialCenter.position.set(0, 8.8, 5.8);
  dialCenter.rotation.x = 0.45;
  phoneBody.add(dialCenter);

  ([-10, 10] as const).forEach((bx) => {
    const bell = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(5.0, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      brassMat
    );
    bell.position.set(bx, 9.2, -4.5);
    phoneBody.add(bell);
  });

  const handsetGrp = new THREE.Group();
  handsetGrp.position.set(0, 15.2, -4);
  handsetGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(34, 4.4, 6.2, 2.6)), plumDarkMat));
  ([-15, 15] as const).forEach((ex) => {
    const ear = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.0, 4.0, 5.4, 10)), plumBakeliteMat);
    ear.position.set(ex, 0.4, 0);
    handsetGrp.add(ear);
  });
  phoneBody.add(handsetGrp);
  const ringWaveGeo = trackGeo(new THREE.TorusGeometry(34, 3.6, 8, 28));
  const phoneRingWaves: THREE.Mesh[] = [0, 1, 2, 3].map((wIdx) => {
    const waveMat = new THREE.MeshBasicMaterial({
      color: wIdx % 2 === 0 ? '#FEF08A' : '#F59E0B',
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const wave = new THREE.Mesh(ringWaveGeo, waveMat);
    wave.rotation.x = -Math.PI * 0.42;
    wave.position.set(0, 18, -2);
    wave.visible = false;
    phoneBody.add(wave);
    return wave;
  });
  const beaconMat = new THREE.MeshBasicMaterial({
    map: mats.warmGlowTex,
    color: '#FDE047',
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const phoneBeacon = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(118, 118)), beaconMat);
  phoneBeacon.rotation.x = -Math.PI * 0.36;
  phoneBeacon.position.set(0, 32, 0);
  phoneBeacon.visible = false;
  phoneBody.add(phoneBeacon);
  phoneGrp.add(phoneBody);

  const phoneOutline = createFloorOutline({
    width: 122,
    height: 60,
    radius: 16,
    fillHex: '#FACC15',
    strokeHex: '#FDE047',
    y: 1.4,
    z: 1,
  });
  trackGeo(phoneOutline.geo);
  phoneGrp.add(phoneOutline.mesh);

  group.add(phoneGrp);

  return {
    packagingGrp,
    activeBag,
    phoneGrp,
    phoneBody,
    handsetGrp,
    phoneBeacon,
    phoneRingWaves,
    phoneOutline,
    PHONE_BASE_Y,
  };
}
