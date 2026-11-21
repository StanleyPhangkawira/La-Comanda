import * as THREE from 'three';
import { ActivePhoneCall, PackagingOrderState } from '../../types/game';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import {
  canonToWorld3D,
  STATION_TABLE_3D_SKIRT_BOTTOM_Y,
  STATION_TABLE_3D_TOP_Y,
} from './world1CameraMath';
import { createRoundedBlockGeo, World1UnlitMaterialPool } from './world1LightingAndMats';

export interface World1FrontStationsSyncState {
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
 * Builds high-detail, SVG-faithful grounded 3D front workstations matching
 * TakeoutAndHostStationsSVGs.tsx at exact canonical (wx, 0, wz):
 * - Host Podium (freestanding fluted lectern)
 * - Acoustic Vinyl Player, Packaging Station, and Phone Station each mounted on top of a
 *   world-styled table (matching world1TablesBuilder.ts legs, skirt lip, apron, slab & cloth).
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

  // Current-world table materials matching world1TablesBuilder.ts
  const tableSideMat = mats.getSolid(worldTheme.tableSide);
  const tableTopMat = mats.getSolid(worldTheme.tableTop);
  const clothShadowMat = mats.getSolid(worldTheme.clothShadow);
  const clothTopMat = mats.getSolid(worldTheme.clothTop);
  const clothInnerMat = mats.getSolid(worldTheme.clothInner);
  const chairLegMat = mats.getSolid(worldTheme.chairLeg);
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
    sh.position.set(3, 0.7, 5);
    parent.add(sh);
  };

  const stationLegGeo = trackGeo(new THREE.CylinderGeometry(4.2, 3.5, 22, 12));
  const TABLE_SURFACE_Y = STATION_TABLE_3D_TOP_Y + 0.2;
  const trimMeshes: THREE.Mesh[] = [];

  /**
   * Builds a world-styled 3D support table under a front station using the exact
   * leg, beveled skirt lip, apron, tabletop slab, and 3-layer tablecloth style
   * of world1TablesBuilder.ts.
   */
  const addWorldTableStand = (parent: THREE.Group, tw: number, th: number) => {
    addShadow(parent, tw + 34, th + 28);

    const legOffX = tw * 0.5 - 16;
    const legOffZ = th * 0.5 - 8.5;
    [
      [-legOffX, -legOffZ],
      [legOffX, -legOffZ],
      [-legOffX, legOffZ],
      [legOffX, legOffZ],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(stationLegGeo, chairLegMat);
      leg.position.set(lx, 11, lz);
      parent.add(leg);
    });

    const skirtLip = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(tw - 2, 6.5, th - 2, 14)),
      chairLegMat
    );
    skirtLip.position.y = STATION_TABLE_3D_SKIRT_BOTTOM_Y;
    parent.add(skirtLip);

    const skirt = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(tw, 32.0, th, 15)),
      tableSideMat
    );
    skirt.position.y = 17.5;
    parent.add(skirt);

    const topSlab = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(tw, 8.5, th, 15)),
      tableTopMat
    );
    topSlab.position.y = 47.5;
    parent.add(topSlab);

    const clothW = tw - 14;
    const clothH = th - 12;
    const clothShadow = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(clothW, 4.0, clothH, 11)),
      clothShadowMat
    );
    clothShadow.position.y = 53.6;
    parent.add(clothShadow);

    const clothTop = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(clothW - 4, 3.2, clothH - 4, 10)),
      clothTopMat
    );
    clothTop.position.y = 56.2;
    parent.add(clothTop);

    const clothInner = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(clothW - 12, 1.6, clothH - 12, 8)),
      clothInnerMat
    );
    clothInner.position.y = 58.6;
    parent.add(clothInner);

    const trim = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(clothW + 3, 2.4, clothH + 3, 12)),
      goldMat
    );
    trim.position.y = 55.0;
    trim.visible = false;
    parent.add(trim);
    trimMeshes.push(trim);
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
  // 2. ACOUSTIC VINYL PLAYER (Mounted on World-Styled Table + Isolation Feet + Walnut Deck)
  // =========================================================================
  const [vinWx, , vinWz] = canonToWorld3D(coords.vinylX, coords.vinylY, 0);
  const vinylGrp = new THREE.Group();
  vinylGrp.name = 'vinyl_station_3d';
  vinylGrp.position.set(vinWx, 0, vinWz);
  addWorldTableStand(vinylGrp, 104, 70);

  // Short brass isolation feet resting on top of the world-styled table
  const footGeo = trackGeo(new THREE.CylinderGeometry(2.2, 1.8, 2.2, 8));
  [
    [-28, -18],
    [28, -18],
    [-28, 18],
    [28, 18],
  ].forEach(([lx, lz]) => {
    const foot = new THREE.Mesh(footGeo, brassMat);
    foot.position.set(lx, TABLE_SURFACE_Y + 1.1, lz);
    vinylGrp.add(foot);
  });

  // Walnut cabinet body + cream turntable deck
  const vinCab = new THREE.Mesh(trackGeo(createRoundedBlockGeo(74, 13, 50, 7)), walnutMidMat);
  vinCab.position.y = TABLE_SURFACE_Y + 1.6;
  vinylGrp.add(vinCab);
  const vinDeck = new THREE.Mesh(trackGeo(createRoundedBlockGeo(66, 2.4, 42, 5)), creamMat);
  vinDeck.position.y = TABLE_SURFACE_Y + 14.3;
  vinylGrp.add(vinDeck);

  // Front speaker grille slats + 2 emerald status pips
  const grilleBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(44, 8, 2)), walnutDarkMat);
  grilleBack.position.set(-8, TABLE_SURFACE_Y + 8.1, 24.8);
  vinylGrp.add(grilleBack);
  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 7.2, 2.5)), brassMat);
    slat.position.set(-8 + i * 6, TABLE_SURFACE_Y + 8.1, 25.2);
    vinylGrp.add(slat);
  }
  [21, 28].forEach((px) => {
    const pip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.0, 8, 6)), emeraldMat);
    pip.position.set(px, TABLE_SURFACE_Y + 8.1, 25.5);
    vinylGrp.add(pip);
  });

  // Spinning grooved LP platter with crimson/gold center label
  const vinylPlatter = new THREE.Group();
  vinylPlatter.position.set(-8, TABLE_SURFACE_Y + 17.2, 0);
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
  tonearmPivot.position.set(22, TABLE_SURFACE_Y + 18.2, -13);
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
  // 3. PACKAGING STATION (Mounted on World-Styled Table + Wrapping Mat + Kraft Stack + Active Box)
  // =========================================================================
  const [packWx, , packWz] = canonToWorld3D(coords.packagingX, coords.packagingY, 0);
  const packagingGrp = new THREE.Group();
  packagingGrp.name = 'packaging_station_3d';
  packagingGrp.position.set(packWx, 0, packWz);
  addWorldTableStand(packagingGrp, 114, 70);

  // White wrapping mat in center on the tablecloth
  const wrapMat = new THREE.Mesh(trackGeo(createRoundedBlockGeo(44, 1.0, 38, 4)), creamMat);
  wrapMat.position.set(2, TABLE_SURFACE_Y + 0.1, 1);
  packagingGrp.add(wrapMat);

  // Left stack of flat kraft boxes + twine spool
  for (let i = 0; i < 3; i++) {
    const flatBox = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(22, 2.4, 24, 2)),
      i % 2 === 0 ? kraftMat : kraftDarkMat
    );
    flatBox.position.set(-30, TABLE_SURFACE_Y + 0.2 + i * 2.5, -5);
    packagingGrp.add(flatBox);
  }
  const spool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.5, 5.5, 9, 12)), twineMat);
  spool.position.set(-30, TABLE_SURFACE_Y + 4.7, 15);
  packagingGrp.add(spool);

  // Right teal tape dispenser + crimson wax stamp pad
  const tapeDisp = new THREE.Mesh(trackGeo(createRoundedBlockGeo(14, 7, 9, 3)), tealMat);
  tapeDisp.position.set(32, TABLE_SURFACE_Y + 0.2, -12);
  packagingGrp.add(tapeDisp);
  const stampPad = new THREE.Mesh(trackGeo(createRoundedBlockGeo(13, 3.2, 11, 2.5)), crimsonMat);
  stampPad.position.set(32, TABLE_SURFACE_Y + 0.2, 11);
  packagingGrp.add(stampPad);

  // Active twine-wrapped & wax-sealed takeout box (shown when packagingSlot is occupied)
  const activeBag = new THREE.Group();
  activeBag.position.set(2, TABLE_SURFACE_Y + 0.8, 1);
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
  // 4. PHONE STATION (Mounted on World-Styled Table + Velvet Blotter + Rotary Phone + Notepad)
  // =========================================================================
  const [phWx, , phWz] = canonToWorld3D(coords.phoneX, coords.phoneY, 0);
  const phoneGrp = new THREE.Group();
  phoneGrp.name = 'phone_station_3d';
  phoneGrp.position.set(phWx, 0, phWz);
  addWorldTableStand(phoneGrp, 104, 70);

  // Dark-plum velvet desk blotter sitting cleanly on tablecloth
  const blotter = new THREE.Mesh(trackGeo(createRoundedBlockGeo(58, 1.4, 38, 5)), velvetBlotterMat);
  blotter.position.set(0, TABLE_SURFACE_Y + 0.1, 1);
  phoneGrp.add(blotter);

  // Right-side order notepad + yellow pencil
  const notepad = new THREE.Mesh(trackGeo(createRoundedBlockGeo(15, 2.2, 20, 1.5)), paperMat);
  notepad.position.set(20, TABLE_SURFACE_Y + 1.2, 2);
  phoneGrp.add(notepad);
  const pencil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 16, 6)), brassMat);
  pencil.rotation.x = Math.PI / 2;
  pencil.rotation.z = 0.25;
  pencil.position.set(22, TABLE_SURFACE_Y + 4.0, 4);
  phoneGrp.add(pencil);

  // Vintage plum bakelite rotary phone with twin brass bells & animated handset
  const PHONE_BASE_Y = TABLE_SURFACE_Y + 1.4;
  const phoneBody = new THREE.Group();
  phoneBody.position.set(-8, PHONE_BASE_Y, 0);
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

    trimMeshes.forEach((trim) => {
      trim.visible = isFurnitureUpgraded;
    });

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
      phoneBody.position.y = PHONE_BASE_Y + Math.abs(Math.sin(elapsedSec * 19)) * 4;
      handsetGrp.position.y = 18.5;
    } else if (activePhoneCall?.stage === 'ANSWERED') {
      phoneBody.rotation.z = 0;
      phoneBody.position.y = PHONE_BASE_Y;
      handsetGrp.position.y = 24;
    } else {
      phoneBody.rotation.z = 0;
      phoneBody.position.y = PHONE_BASE_Y;
      handsetGrp.position.y = 17;
    }
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
  };

  return { group, sync, dispose };
}
