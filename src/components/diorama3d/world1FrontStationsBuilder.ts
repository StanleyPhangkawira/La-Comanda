import * as THREE from 'three';
import { ActivePhoneCall, PackagingOrderState } from '../../types/game';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import { FloorTopologyContext, getFloorElevationAt } from '../../engine/floorTopology';
import { canonToWorld3D, STATION_TABLE_3D_TOP_Y } from './world1CameraMath';
import { createFloorOutline } from './world1FloorOutline';
import { createRoundedBlockGeo, World1UnlitMaterialPool } from './world1LightingAndMats';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import { buildWorld1TakeoutStations } from './world1TakeoutStationsBuilder';

export interface World1FrontStationsSyncState {
  roomSize?: DioramaRoomSize;
  layoutRev?: number;
  topology?: FloorTopologyContext;
  showAllStations: boolean;
  isFurnitureUpgraded: boolean;
  hasPodium: boolean;
  hasVinylPlayer: boolean;
  hasPhoneOrders: boolean;
  podiumActiveSec: number;
  vinylActiveSec: number;
  activePhoneCall: ActivePhoneCall | null;
  packagingSlot: PackagingOrderState | null;
  elapsedSec: number;
}

export interface World1FrontStationsHandle {
  group: THREE.Group;
  sync: (state: World1FrontStationsSyncState) => void;
  dispose: () => void;
}

/**
 * Builds sleek, compact, SVG-faithful grounded 3D front workstations matching
 * AcousticVinylStationSVG and TakeoutAndHostStationsSVGs (2x slimmer in depth & height):
 * - Host Podium (freestanding fluted lectern)
 * - Acoustic Vinyl Player (slim low-slung walnut/world console, depth ~35, top Y ~28)
 * - Packaging Station (slim curved maple butcher-block counter, depth ~36, top Y ~28)
 * - Phone Station (slim curved desk with brass trim, rotary bakelite phone & clipboard, depth ~35, top Y ~28)
 */
export function buildWorld1FrontStations(
  mats: World1UnlitMaterialPool,
  theme: Diorama2DThemeSpec = getDioramaThemeForWorld(1)
): World1FrontStationsHandle {
  const { worldTheme } = theme;
  const coords = getDioramaStationCoords('STANDARD');
  const group = new THREE.Group();
  group.name = `front_stations_${theme.id}`;

  const geos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };

  const isStylized = Boolean(mats.stylizedPbr);
  const walnutDarkMat = mats.getSolid(isStylized ? '#6E3F22' : '#4A2511');
  const walnutMidMat = mats.getSolid(isStylized ? '#8E5632' : '#6E3B1E');
  const walnutLightMat = mats.getSolid(isStylized ? '#B07244' : '#8C4E28');
  const brassMat = mats.getSolid('#F7BA55');
  const brassDarkMat = mats.getSolid('#B45309');
  const chromeMat = mats.getSolid('#CBD5E1');
  const creamMat = mats.getSolid('#FFFDF7');
  const butcherTopMat = mats.getSolid('#F2DEC0');
  const butcherSideMat = mats.getSolid('#D5B890');
  const paperMat = mats.getSolid('#FEF9E7');
  const inkLineMat = mats.getSolid('#CBD5E1');
  const crimsonMat = mats.getSolid('#E11D48');
  const emeraldMat = mats.getSolid('#34D399');
  const tealMat = mats.getSolid('#2E856E');
  const tealDarkMat = mats.getSolid('#17473B');
  const plumBakeliteMat = mats.getSolid('#5A2A3E');
  const plumDarkMat = mats.getSolid('#2A1824');
  const velvetBlotterMat = mats.getSolid('#3D2432');
  const vinylBlackMat = mats.getSolid('#1E293B');
  const vinylGrooveMat = mats.getSolid('#334155');
  const kraftMat = mats.getSolid('#D99B58');
  const kraftLightMat = mats.getSolid('#EAC18D');
  const kraftDarkMat = mats.getSolid('#B87A3D');
  const twineMat = mats.getSolid('#FDE68A');
  const orangeKnobMat = mats.getSolid('#F59E0B');

  // Current-world console materials
  const tableSideMat = mats.getSolid(isStylized ? '#8C532E' : worldTheme.tableSide);
  const tableTopMat = mats.getSolid(isStylized ? '#B07244' : worldTheme.tableTop);
  const chairLegMat = mats.getSolid(isStylized ? '#754322' : worldTheme.chairLeg);
  const goldMat = mats.getSolid('#F7BA55');

  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.softShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );

  const addShadow = (parent: THREE.Group, w: number, d: number) => {
    const sh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, d)), shadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(2, 0.7, 3);
    parent.add(sh);
  };

  const DECK_Y = STATION_TABLE_3D_TOP_Y; // 28 — 2x slimmer than previous 60
  const trimMeshes: THREE.Mesh[] = [];

  // =========================================================================
  // 1. HOST PODIUM (Stepped Plinth + Brass Footrest + Fluted Cabinet + Open Ledger + Lamp)
  // =========================================================================
  const [podWx, , podWz] = canonToWorld3D(coords.podiumX, coords.podiumY, 0);
  const podiumGrp = new THREE.Group();
  podiumGrp.name = 'podium_3d';
  podiumGrp.position.set(podWx, 0, podWz);
  addShadow(podiumGrp, 96, 72);

  podiumGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(62, 5, 44, 8)), walnutDarkMat));
  const brassRail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 1.8, 48, 8)), brassMat);
  brassRail.rotation.z = Math.PI / 2;
  brassRail.position.set(0, 6.5, 22);
  podiumGrp.add(brassRail);

  const podCabinet = new THREE.Mesh(trackGeo(createRoundedBlockGeo(52, 22, 36, 7)), walnutMidMat);
  podCabinet.position.y = 4;
  podiumGrp.add(podCabinet);
  [-14, 0, 14].forEach((fx) => {
    const flute = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 16, 2)), walnutDarkMat);
    flute.position.set(fx, 15, 18.2);
    podiumGrp.add(flute);
  });

  const podDesk = new THREE.Mesh(trackGeo(createRoundedBlockGeo(64, 6, 46, 8)), walnutLightMat);
  podDesk.position.y = 24;
  podiumGrp.add(podDesk);
  const deskLip = new THREE.Mesh(trackGeo(createRoundedBlockGeo(58, 2.5, 3, 1.5)), brassMat);
  deskLip.position.set(0, 29.8, 19);
  podiumGrp.add(deskLip);

  const ledgerCover = new THREE.Mesh(trackGeo(createRoundedBlockGeo(34, 2, 22, 2)), walnutDarkMat);
  ledgerCover.position.set(-4, 30, 1);
  podiumGrp.add(ledgerCover);
  const pageL = new THREE.Mesh(trackGeo(createRoundedBlockGeo(14.5, 2.2, 19, 1.5)), paperMat);
  pageL.position.set(-11.5, 31.2, 1);
  podiumGrp.add(pageL);
  const pageR = new THREE.Mesh(trackGeo(createRoundedBlockGeo(14.5, 2.2, 19, 1.5)), creamMat);
  pageR.position.set(3.5, 31.2, 1);
  podiumGrp.add(pageR);
  const ribbon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 2.6, 23)), crimsonMat);
  ribbon.position.set(-4, 31.4, 3);
  podiumGrp.add(ribbon);

  const podBell = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(4.8, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    brassMat
  );
  podBell.position.set(20, 30, 10);
  podiumGrp.add(podBell);
  const quill = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.2, 14, 6)), creamMat);
  quill.position.set(17, 36, -2);
  quill.rotation.z = -0.35;
  podiumGrp.add(quill);

  const lampPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.5, 2.2, 11, 8)), brassDarkMat);
  lampPost.position.set(-22, 35, -13);
  podiumGrp.add(lampPost);
  const lampShade = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.5, 7, 5, 10)), emeraldMat);
  lampShade.position.set(-19, 41, -11);
  podiumGrp.add(lampShade);
  const lampGlow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(34, 34)),
    mats.getAdditive('#FEF08A', 0.45, mats.warmGlowTex)
  );
  lampGlow.rotation.x = -Math.PI / 2;
  lampGlow.position.set(-18, 34, -9);
  podiumGrp.add(lampGlow);

  const podiumGlowMat = mats.getAdditive('#FDE047', 0.42, mats.warmGlowTex);
  const podiumGlow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(110, 92)), podiumGlowMat);
  podiumGlow.rotation.x = -Math.PI / 2;
  podiumGlow.position.y = 1.4;
  podiumGlow.visible = false;
  podiumGrp.add(podiumGlow);
  group.add(podiumGrp);

  // =========================================================================
  // 2. SLIM ACOUSTIC VINYL PLAYER (2x slimmer depth=36, total cabinet top Y=28)
  // =========================================================================
  const [vinWx, , vinWz] = canonToWorld3D(coords.vinylX, coords.vinylY, 0);
  const vinylGrp = new THREE.Group();
  vinylGrp.name = 'vinyl_station_3d';
  vinylGrp.position.set(vinWx, 0, vinWz);
  addShadow(vinylGrp, 96, 48);

  // Tapered mid-century brass legs + recessed lower plinth shelf with teal status bar
  const vinylLegGeo = trackGeo(new THREE.CylinderGeometry(2.4, 1.8, 10, 8));
  [
    [-31, -11],
    [31, -11],
    [-31, 11],
    [31, 11],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(vinylLegGeo, brassDarkMat);
    leg.position.set(lx, 5, lz);
    vinylGrp.add(leg);
  });

  // Lower compact shelf under cabinet (matches SVG under-bar)
  const vinShelf = new THREE.Mesh(trackGeo(createRoundedBlockGeo(68, 4.5, 28, 7)), tableSideMat);
  vinShelf.position.y = 4;
  vinylGrp.add(vinShelf);
  const vinStatusBarMat = trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color('#34D399') }));
  const vinStatusBar = new THREE.Mesh(trackGeo(createRoundedBlockGeo(44, 2.4, 3, 1.2)), vinStatusBarMat);
  vinStatusBar.position.set(0, 6.0, 14.2);
  vinylGrp.add(vinStatusBar);

  // Sleek rounded mid-century console body (w=82, h=14, d=36)
  const vinCab = new THREE.Mesh(trackGeo(createRoundedBlockGeo(82, 14, 36, 9)), tableSideMat);
  vinCab.position.y = 10;
  vinylGrp.add(vinCab);
  const vinRim = new THREE.Mesh(trackGeo(createRoundedBlockGeo(82, 4.5, 36, 9)), walnutMidMat);
  vinRim.position.y = 22.5;
  vinylGrp.add(vinRim);
  const vinDeck = new THREE.Mesh(trackGeo(createRoundedBlockGeo(72, 2.2, 28, 6.5)), creamMat);
  vinDeck.position.y = 26.2;
  vinylGrp.add(vinDeck);

  // Optional upgraded gold accent bar along front edge
  const vinTrim = new THREE.Mesh(trackGeo(createRoundedBlockGeo(74, 1.6, 37.2, 8)), goldMat);
  vinTrim.position.y = 22.2;
  vinTrim.visible = false;
  vinylGrp.add(vinTrim);
  trimMeshes.push(vinTrim);

  // Front speaker grille + 2 emerald charge pips
  const grilleBack = new THREE.Mesh(trackGeo(createRoundedBlockGeo(38, 6.2, 2.2, 2)), plumDarkMat);
  grilleBack.position.set(-11, 14.5, 17.6);
  vinylGrp.add(grilleBack);
  for (let i = -2; i <= 2; i++) {
    const dot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.2, 1.4)), butcherSideMat);
    dot.position.set(-11 + i * 6.5, 17.6, 18.7);
    vinylGrp.add(dot);
  }
  [18, 27].forEach((px) => {
    const pip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.6, 10, 8)), emeraldMat);
    pip.position.set(px, 17.5, 18.2);
    vinylGrp.add(pip);
  });

  // Spinning grooved LP platter with crimson/gold center label
  const vinylPlatter = new THREE.Group();
  vinylPlatter.position.set(-9, DECK_Y + 1.4, -1);
  vinylPlatter.add(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(12.8, 13.2, 1.8, 24)), vinylBlackMat)
  );
  const grooveRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(9.2, 0.65, 6, 24)),
    vinylGrooveMat
  );
  grooveRing.rotation.x = Math.PI / 2;
  grooveRing.position.y = 1.0;
  vinylPlatter.add(grooveRing);
  const lpLabel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(4.6, 4.6, 2.1, 16)),
    crimsonMat
  );
  vinylPlatter.add(lpLabel);
  const lpGold = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.4, 2.4, 2.3, 12)),
    twineMat
  );
  vinylPlatter.add(lpGold);
  const lpSpindle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.0, 1.0, 3.0, 10)),
    chromeMat
  );
  vinylPlatter.add(lpSpindle);
  const spinNotch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.5, 2.1, 1.2)), chromeMat);
  spinNotch.position.x = 7.8;
  vinylPlatter.add(spinNotch);
  vinylGrp.add(vinylPlatter);

  // Pivoting chrome S-tonearm + amber & emerald control knobs
  const tonearmPivot = new THREE.Group();
  tonearmPivot.position.set(22, DECK_Y + 1.8, -8);
  tonearmPivot.add(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.4, 3.8, 2.6, 12)), chromeMat));
  const armBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 1.5, 16)), vinylGrooveMat);
  armBar.position.set(0, 1.5, 7.5);
  tonearmPivot.add(armBar);
  const cartridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 2.2, 4.4)), vinylBlackMat);
  cartridge.position.set(-1, 1.2, 15.5);
  tonearmPivot.add(cartridge);
  vinylGrp.add(tonearmPivot);

  const knobOrange = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.0, 2.0, 2.2, 10)), orangeKnobMat);
  knobOrange.position.set(18, DECK_Y + 1.1, 7);
  vinylGrp.add(knobOrange);
  const knobEmerald = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.4, 2.4, 2.2, 10)), emeraldMat);
  knobEmerald.position.set(25, DECK_Y + 1.1, 6);
  vinylGrp.add(knobEmerald);
  group.add(vinylGrp);

  // 3-4. Packaging & Phone Takeout Stations
  const {
    packagingGrp,
    activeBag,
    phoneGrp,
    phoneBody,
    handsetGrp,
    phoneBeacon,
    phoneRingWaves,
    phoneOutline,
    PHONE_BASE_Y,
  } = buildWorld1TakeoutStations({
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
  });

  // Mark animated/dynamic sub-objects noMerge, then merge static station parts to slash draw calls
  podiumGlow.userData.noMerge = true;
  vinylPlatter.traverse((o) => { o.userData.noMerge = true; });
  tonearmPivot.traverse((o) => { o.userData.noMerge = true; });
  phoneBody.traverse((o) => { o.userData.noMerge = true; });
  handsetGrp.traverse((o) => { o.userData.noMerge = true; });
  phoneBeacon.userData.noMerge = true;
  phoneOutline.mesh.userData.noMerge = true;
  phoneRingWaves.forEach((w) => { w.userData.noMerge = true; });
  activeBag.traverse((o) => { o.userData.noMerge = true; });
  trimMeshes.forEach((m) => { m.userData.noMerge = true; });
  mergeStaticMeshesByMaterial(podiumGrp, trackGeo);
  mergeStaticMeshesByMaterial(vinylGrp, trackGeo);
  mergeStaticMeshesByMaterial(packagingGrp, trackGeo);
  mergeStaticMeshesByMaterial(phoneGrp, trackGeo);

  let lastLayoutKey = '';
  let lastElapsedSec = 0;
  let lastTopologyRef: FloorTopologyContext | undefined = undefined;

  const sync = (state: World1FrontStationsSyncState) => {
    const {
      roomSize = 'STANDARD',
      layoutRev = 0,
      topology,
      showAllStations,
      isFurnitureUpgraded,
      hasPodium,
      hasVinylPlayer,
      hasPhoneOrders,
      podiumActiveSec,
      vinylActiveSec,
      activePhoneCall,
      packagingSlot,
      elapsedSec,
    } = state;

    const dt =
      lastElapsedSec > 0
        ? Math.min(0.05, Math.max(0.001, elapsedSec - lastElapsedSec))
        : 0.016;
    lastElapsedSec = elapsedSec;

    const nextLayoutKey = `${roomSize}|${layoutRev}`;
    if (nextLayoutKey !== lastLayoutKey || topology !== lastTopologyRef) {
      lastLayoutKey = nextLayoutKey;
      lastTopologyRef = topology;
      const liveCoords = getDioramaStationCoords(roomSize, topology?.customLayout);
      const setPos = (grp: THREE.Group, cx: number, cy: number) => {
        const elev = topology ? getFloorElevationAt(cx, cy, topology) : 0;
        const [wx, , wz] = canonToWorld3D(cx, cy, 0);
        grp.position.set(wx, elev, wz);
      };
      setPos(podiumGrp, liveCoords.podiumX, liveCoords.podiumY);
      podiumGrp.userData.editorKey = 'station:podium';
      setPos(vinylGrp, liveCoords.vinylX, liveCoords.vinylY);
      vinylGrp.userData.editorKey = 'station:vinyl';
      setPos(packagingGrp, liveCoords.packagingX, liveCoords.packagingY);
      packagingGrp.userData.editorKey = 'station:packaging';
      setPos(phoneGrp, liveCoords.phoneX, liveCoords.phoneY);
      phoneGrp.userData.editorKey = 'station:phone';
    }

    trimMeshes.forEach((trim) => {
      trim.visible = isFurnitureUpgraded;
    });

    podiumGrp.visible = showAllStations || hasPodium;
    podiumGlow.visible = podiumActiveSec > 0;

    vinylGrp.visible = showAllStations || hasVinylPlayer;
    if (vinylGrp.visible) {
      const isPlaying = vinylActiveSec > 0;
      vinStatusBarMat.color.setHex(isPlaying ? 0x818cf8 : 0x34d399);
      if (isPlaying || showAllStations) {
        vinylPlatter.rotation.y = elapsedSec * (isPlaying ? 4.4 : 1.0);
      }
      tonearmPivot.rotation.y = isPlaying ? 0.56 : 0.14;
    }

    const showPhone = showAllStations || hasPhoneOrders;
    packagingGrp.visible = showPhone;
    activeBag.visible = Boolean(packagingSlot);

    phoneGrp.visible = showPhone;
    const isRinging = activePhoneCall?.stage === 'RINGING';
    phoneOutline.update({
      active: showPhone && isRinging,
      dt,
      elapsedSec,
      solid: true,
      fillHex: '#FACC15',
      strokeHex: '#FEF08A',
      fillOpacity: 0.36,
      strokeWidth: 6.5,
    });
    if (isRinging) {
      phoneBody.rotation.z = 0;
      phoneBody.position.y = PHONE_BASE_Y;
      handsetGrp.position.y = 15.2;
      handsetGrp.rotation.z = 0;
      phoneBeacon.visible = true;
      const pulse = 1.08 + Math.sin(elapsedSec * 5.2) * 0.28;
      phoneBeacon.scale.setScalar(pulse);
      (phoneBeacon.material as THREE.MeshBasicMaterial).opacity = 0.72 + Math.sin(elapsedSec * 5.2) * 0.24;
    } else if (activePhoneCall?.stage === 'ANSWERED') {
      phoneBody.rotation.z = 0;
      phoneBody.position.y = PHONE_BASE_Y;
      handsetGrp.position.y = 22;
      handsetGrp.rotation.z = 0;
      phoneBeacon.visible = false;
    } else {
      phoneBody.rotation.z = 0;
      phoneBody.position.y = PHONE_BASE_Y;
      handsetGrp.position.y = 15.2;
      handsetGrp.rotation.z = 0;
      phoneBeacon.visible = false;
    }

    phoneRingWaves.forEach((wave, wIdx) => {
      const mat = wave.material as THREE.MeshBasicMaterial;
      if (!showPhone || !isRinging) {
        wave.visible = false;
        return;
      }
      wave.visible = true;
      const phase = ((elapsedSec * 1.55 + wIdx * 0.25) % 1 + 1) % 1;
      const sc = 0.85 + phase * 2.35;
      wave.scale.setScalar(sc);
      wave.position.y = 18 + phase * 34;
      mat.opacity = Math.max(0, (1 - phase) * 0.95);
    });
  };

  const dispose = () => {
    (phoneBeacon.material as THREE.Material).dispose();
    phoneRingWaves.forEach((w) => (w.material as THREE.Material).dispose());
    phoneOutline.mat.dispose();
    geos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
  };

  return { group, sync, dispose };
}
