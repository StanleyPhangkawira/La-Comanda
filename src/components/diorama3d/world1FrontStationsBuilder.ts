import * as THREE from 'three';
import { ActivePhoneCall, PackagingOrderState } from '../../types/game';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import { canonToWorld3D } from './world1CameraMath';
import { createRoundedBlockGeo, World1UnlitMaterialPool } from './world1LightingAndMats';

export interface World1FrontStationsSyncState {
  showAllStations: boolean;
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
 * Builds high-detail, SVG-faithful grounded 3D front workstations matching
 * TakeoutAndHostStationsSVGs.tsx at exact canonical (wx, 0, wz):
 * - Host Podium, Acoustic Vinyl Player, Packaging Table, and Phone Station.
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

  const walnutDarkMat = mats.getSolid('#4A2511');
  const walnutMidMat = mats.getSolid('#6E3B1E');
  const walnutLightMat = mats.getSolid('#8C4E28');
  const mapleSlabMat = mats.getSolid('#E8B982');
  const mapleEdgeMat = mats.getSolid('#C48A4D');
  const brassMat = mats.getSolid('#F7BA55');
  const brassDarkMat = mats.getSolid('#B45309');
  const chromeMat = mats.getSolid('#CBD5E1');
  const creamMat = mats.getSolid('#FFFDF7');
  const paperMat = mats.getSolid('#FEF9E7');
  const crimsonMat = mats.getSolid('#E11D48');
  const emeraldMat = mats.getSolid('#34D399');
  const tealMat = mats.getSolid('#0F766E');
  const plumBakeliteMat = mats.getSolid('#4C1D46');
  const plumDarkMat = mats.getSolid('#2D102A');
  const velvetBlotterMat = mats.getSolid('#5B2349');
  const vinylBlackMat = mats.getSolid('#18151E');
  const vinylGrooveMat = mats.getSolid('#332E3E');
  const kraftMat = mats.getSolid('#D9A066');
  const kraftDarkMat = mats.getSolid('#B47B44');
  const twineMat = mats.getSolid('#FDE68A');
  const tableSideMat = mats.getSolid(worldTheme.tableSide);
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
    sh.position.set(3, 0.7, 5);
    parent.add(sh);
  };

  // =========================================================================
  // 1. HOST PODIUM (Stepped Plinth + Brass Footrest + Fluted Cabinet + Open Ledger + Lamp)
  // =========================================================================
  const [podWx, , podWz] = canonToWorld3D(coords.podiumX, coords.podiumY, 0);
  const podiumGrp = new THREE.Group();
  podiumGrp.name = 'podium_3d';
  podiumGrp.position.set(podWx, 0, podWz);
  addShadow(podiumGrp, 96, 72);

  // Stepped wood plinth + brass footrest rail
  podiumGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(62, 5, 44, 8)), walnutDarkMat));
  const brassRail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 1.8, 48, 8)), brassMat);
  brassRail.rotation.z = Math.PI / 2;
  brassRail.position.set(0, 6.5, 22);
  podiumGrp.add(brassRail);

  // Fluted pedestal cabinet
  const podCabinet = new THREE.Mesh(trackGeo(createRoundedBlockGeo(52, 22, 36, 7)), walnutMidMat);
  podCabinet.position.y = 4;
  podiumGrp.add(podCabinet);
  [-14, 0, 14].forEach((fx) => {
    const flute = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 16, 2)), walnutDarkMat);
    flute.position.set(fx, 15, 18.2);
    podiumGrp.add(flute);
  });

  // Slanted mahogany lectern top with brass rim
  const podDesk = new THREE.Mesh(trackGeo(createRoundedBlockGeo(64, 6, 46, 8)), walnutLightMat);
  podDesk.position.y = 24;
  podiumGrp.add(podDesk);
  const deskLip = new THREE.Mesh(trackGeo(createRoundedBlockGeo(58, 2.5, 3, 1.5)), brassMat);
  deskLip.position.set(0, 29.8, 19);
  podiumGrp.add(deskLip);

  // Open 2-page reservation ledger + crimson bookmark ribbon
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

  // Miniature brass reception bell + white quill + glowing brass desk lamp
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

  // Mini glowing desk lamp on back-left corner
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
  // 2. ACOUSTIC VINYL PLAYER (Brass Legs + Walnut Cabinet + Grille + Grooved LP + S-Tonearm)
  // =========================================================================
  const [vinWx, , vinWz] = canonToWorld3D(coords.vinylX, coords.vinylY, 0);
  const vinylGrp = new THREE.Group();
  vinylGrp.name = 'vinyl_station_3d';
  vinylGrp.position.set(vinWx, 0, vinWz);
  addShadow(vinylGrp, 102, 76);

  // Tapered brass legs
  const legGeo = trackGeo(new THREE.CylinderGeometry(2.6, 1.5, 9, 8));
  [
    [-28, -18],
    [28, -18],
    [-28, 18],
    [28, 18],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, brassMat);
    leg.position.set(lx, 4.5, lz);
    vinylGrp.add(leg);
  });

  // Walnut cabinet body + cream turntable deck
  const vinCab = new THREE.Mesh(trackGeo(createRoundedBlockGeo(74, 15, 52, 8)), walnutMidMat);
  vinCab.position.y = 7;
  vinylGrp.add(vinCab);
  const vinDeck = new THREE.Mesh(trackGeo(createRoundedBlockGeo(66, 2.5, 44, 6)), creamMat);
  vinDeck.position.y = 21.5;
  vinylGrp.add(vinDeck);

  // Front speaker grille slats + 2 emerald status pips
  const grilleBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(44, 9, 2)), walnutDarkMat);
  grilleBack.position.set(-8, 14.5, 25.8);
  vinylGrp.add(grilleBack);
  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 8, 2.5)), brassMat);
    slat.position.set(-8 + i * 6, 14.5, 26.2);
    vinylGrp.add(slat);
  }
  [21, 28].forEach((px) => {
    const pip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.2, 8, 6)), emeraldMat);
    pip.position.set(px, 14.5, 26.5);
    vinylGrp.add(pip);
  });

  // Spinning grooved LP platter with crimson/gold center label
  const vinylPlatter = new THREE.Group();
  vinylPlatter.position.set(-8, 24.4, 0);
  vinylPlatter.add(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(19, 19, 2.2, 24)), vinylBlackMat)
  );
  const grooveRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(13.5, 0.9, 6, 24)),
    vinylGrooveMat
  );
  grooveRing.rotation.x = Math.PI / 2;
  grooveRing.position.y = 1.2;
  vinylPlatter.add(grooveRing);
  const lpLabel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(6.8, 6.8, 2.6, 16)),
    crimsonMat
  );
  vinylPlatter.add(lpLabel);
  const lpSpindle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.6, 1.6, 3.6, 10)),
    brassMat
  );
  vinylPlatter.add(lpSpindle);
  const spinNotch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10, 2.8, 1.8)), chromeMat);
  spinNotch.position.x = 12;
  vinylPlatter.add(spinNotch);
  vinylGrp.add(vinylPlatter);

  // Pivoting chrome S-tonearm
  const tonearmPivot = new THREE.Group();
  tonearmPivot.position.set(22, 25.5, -13);
  tonearmPivot.add(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 4.6, 3.5, 12)), brassMat));
  const armBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 2.0, 26)), chromeMat);
  armBar.position.set(0, 2, 12);
  tonearmPivot.add(armBar);
  const cartridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 3, 6)), walnutDarkMat);
  cartridge.position.set(-1.5, 1.5, 25);
  tonearmPivot.add(cartridge);
  vinylGrp.add(tonearmPivot);
  group.add(vinylGrp);

  // =========================================================================
  // 3. PACKAGING TABLE (Walnut Base + Maple Slab + Mat + Flat Kraft Stack + Twine + Tape + Active Box)
  // =========================================================================
  const [packWx, , packWz] = canonToWorld3D(coords.packagingX, coords.packagingY, 0);
  const packagingGrp = new THREE.Group();
  packagingGrp.name = 'packaging_station_3d';
  packagingGrp.position.set(packWx, 0, packWz);
  addShadow(packagingGrp, 114, 78);

  // Walnut base + maple butcher-block slab
  packagingGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(88, 17, 52, 8)), tableSideMat));
  const mapleEdge = new THREE.Mesh(trackGeo(createRoundedBlockGeo(92, 4.5, 56, 8)), mapleEdgeMat);
  mapleEdge.position.y = 16;
  packagingGrp.add(mapleEdge);
  const mapleTop = new THREE.Mesh(trackGeo(createRoundedBlockGeo(90, 2.4, 54, 8)), mapleSlabMat);
  mapleTop.position.y = 20;
  packagingGrp.add(mapleTop);

  // White wrapping mat in center
  const wrapMat = new THREE.Mesh(trackGeo(createRoundedBlockGeo(44, 1.0, 38, 4)), creamMat);
  wrapMat.position.set(2, 22.3, 1);
  packagingGrp.add(wrapMat);

  // Left stack of flat kraft boxes + twine spool
  for (let i = 0; i < 3; i++) {
    const flatBox = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(22, 2.4, 24, 2)),
      i % 2 === 0 ? kraftMat : kraftDarkMat
    );
    flatBox.position.set(-30, 22.5 + i * 2.5, -5);
    packagingGrp.add(flatBox);
  }
  const spool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.5, 5.5, 9, 12)), twineMat);
  spool.position.set(-30, 27, 15);
  packagingGrp.add(spool);

  // Right teal tape dispenser + crimson wax stamp pad
  const tapeDisp = new THREE.Mesh(trackGeo(createRoundedBlockGeo(14, 7, 9, 3)), tealMat);
  tapeDisp.position.set(32, 22.5, -12);
  packagingGrp.add(tapeDisp);
  const stampPad = new THREE.Mesh(trackGeo(createRoundedBlockGeo(13, 3.2, 11, 2.5)), crimsonMat);
  stampPad.position.set(32, 22.5, 11);
  packagingGrp.add(stampPad);

  // Active twine-wrapped & wax-sealed takeout box (shown when packagingSlot is occupied)
  const activeBag = new THREE.Group();
  activeBag.position.set(2, 23, 1);
  activeBag.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(30, 19, 24, 3)), kraftMat));
  const twineA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(31, 19.6, 2.6)), twineMat);
  twineA.position.y = 9.8;
  activeBag.add(twineA);
  const twineB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 19.6, 25)), twineMat);
  twineB.position.y = 9.8;
  activeBag.add(twineB);
  const waxSeal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 4.2, 1.8, 12)), crimsonMat);
  waxSeal.position.set(0, 20, 0);
  activeBag.add(waxSeal);
  activeBag.visible = false;
  packagingGrp.add(activeBag);
  group.add(packagingGrp);

  // =========================================================================
  // 4. PHONE STATION (Walnut Desk + Plum Velvet Blotter + Vintage Plum Rotary Phone + Notepad)
  // =========================================================================
  const [phWx, , phWz] = canonToWorld3D(coords.phoneX, coords.phoneY, 0);
  const phoneGrp = new THREE.Group();
  phoneGrp.name = 'phone_station_3d';
  phoneGrp.position.set(phWx, 0, phWz);
  addShadow(phoneGrp, 98, 76);

  phoneGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(72, 17, 52, 8)), walnutDarkMat));
  const phTop = new THREE.Mesh(trackGeo(createRoundedBlockGeo(74, 5.5, 54, 8)), walnutLightMat);
  phTop.position.y = 17;
  phoneGrp.add(phTop);

  // Dark-plum velvet desk blotter
  const blotter = new THREE.Mesh(trackGeo(createRoundedBlockGeo(58, 1.4, 38, 5)), velvetBlotterMat);
  blotter.position.set(0, 22.2, 1);
  phoneGrp.add(blotter);

  // Right-side order notepad + yellow pencil
  const notepad = new THREE.Mesh(trackGeo(createRoundedBlockGeo(15, 2.2, 20, 1.5)), paperMat);
  notepad.position.set(20, 23.4, 2);
  phoneGrp.add(notepad);
  const pencil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 16, 6)), brassMat);
  pencil.rotation.x = Math.PI / 2;
  pencil.rotation.z = 0.25;
  pencil.position.set(22, 26.2, 4);
  phoneGrp.add(pencil);

  // Vintage plum bakelite rotary phone with twin brass bells & animated handset
  const phoneBody = new THREE.Group();
  phoneBody.position.set(-8, 22.5, 0);
  phoneBody.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(28, 11, 24, 6)), plumBakeliteMat));
  const dialFace = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.8, 6.8, 2.2, 16)), creamMat);
  dialFace.position.set(0, 9.5, 7);
  dialFace.rotation.x = 0.42;
  phoneBody.add(dialFace);
  const dialCenter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.8, 2.8, 2.5, 10)), brassMat);
  dialCenter.position.set(0, 9.8, 7.2);
  dialCenter.rotation.x = 0.42;
  phoneBody.add(dialCenter);

  // Twin brass bells on top of body
  ([-8, 8] as const).forEach((bx) => {
    const bell = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(5.2, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      brassMat
    );
    bell.position.set(bx, 10.5, -5);
    phoneBody.add(bell);
  });

  // Curved handset (lifts when ANSWERED, chatters when RINGING)
  const handsetGrp = new THREE.Group();
  handsetGrp.position.set(0, 17, -4);
  handsetGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(34, 5, 7, 3)), plumDarkMat));
  ([-15, 15] as const).forEach((ex) => {
    const ear = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.4, 4.4, 6, 10)), plumBakeliteMat);
    ear.position.set(ex, 0.5, 0);
    handsetGrp.add(ear);
  });
  phoneBody.add(handsetGrp);
  phoneGrp.add(phoneBody);
  group.add(phoneGrp);

  const sync = (state: World1FrontStationsSyncState) => {
    const {
      showAllStations,
      hasPodium,
      hasVinylPlayer,
      hasPhoneOrders,
      podiumActiveSec,
      vinylActiveSec,
      activePhoneCall,
      packagingSlot,
      elapsedSec,
    } = state;

    podiumGrp.visible = showAllStations || hasPodium;
    podiumGlow.visible = podiumActiveSec > 0;

    vinylGrp.visible = showAllStations || hasVinylPlayer;
    if (vinylGrp.visible) {
      const isPlaying = vinylActiveSec > 0;
      if (isPlaying || showAllStations) {
        vinylPlatter.rotation.y = elapsedSec * (isPlaying ? 4.4 : 1.0);
      }
      tonearmPivot.rotation.y = isPlaying ? 0.56 : 0.14;
    }

    const showPhone = showAllStations || hasPhoneOrders;
    packagingGrp.visible = showPhone;
    activeBag.visible = Boolean(packagingSlot);

    phoneGrp.visible = showPhone;
    if (activePhoneCall?.stage === 'RINGING') {
      phoneBody.rotation.z = Math.sin(elapsedSec * 38) * 0.14;
      phoneBody.position.y = 22.5 + Math.abs(Math.sin(elapsedSec * 19)) * 4;
      handsetGrp.position.y = 18.5;
    } else if (activePhoneCall?.stage === 'ANSWERED') {
      phoneBody.rotation.z = 0;
      phoneBody.position.y = 22.5;
      handsetGrp.position.y = 24;
    } else {
      phoneBody.rotation.z = 0;
      phoneBody.position.y = 22.5;
      handsetGrp.position.y = 17;
    }
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
  };

  return { group, sync, dispose };
}
