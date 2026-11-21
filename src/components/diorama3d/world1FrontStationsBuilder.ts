import * as THREE from 'three';
import { ActivePhoneCall, PackagingOrderState } from '../../types/game';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import { FloorTopologyContext, getFloorElevationAt } from '../../engine/floorTopology';
import { canonToWorld3D, STATION_TABLE_3D_TOP_Y } from './world1CameraMath';
import { createFloorOutline } from './world1FloorOutline';
import { createRoundedBlockGeo, World1UnlitMaterialPool } from './world1LightingAndMats';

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

  const walnutDarkMat = mats.getSolid('#4A2511');
  const walnutMidMat = mats.getSolid('#6E3B1E');
  const walnutLightMat = mats.getSolid('#8C4E28');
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
  const tableSideMat = mats.getSolid(worldTheme.tableSide);
  const tableTopMat = mats.getSolid(worldTheme.tableTop);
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

  // =========================================================================
  // 3. SLIM PACKAGING STATION (2x slimmer depth=36, sleek rounded counter top Y=28)
  // =========================================================================
  const [packWx, , packWz] = canonToWorld3D(coords.packagingX, coords.packagingY, 0);
  const packagingGrp = new THREE.Group();
  packagingGrp.name = 'packaging_station_3d';
  packagingGrp.position.set(packWx, 0, packWz);
  addShadow(packagingGrp, 132, 50);

  // Recessed kick-plinth base + sleek rounded cabinet body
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

  // Raised warm cream maple butcher-block slab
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

  // Crisp center butcher-paper wrapping mat
  const wrapMat = new THREE.Mesh(trackGeo(createRoundedBlockGeo(44, 1.2, 22, 4)), creamMat);
  wrapMat.position.set(0, DECK_Y + 0.6, 0);
  packagingGrp.add(wrapMat);

  // Left stack of flat kraft boxes + cream/crimson baker's twine spool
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

  // Right teal tape dispenser with yellow tape wheel + crimson wax stamp pad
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

  // Active twine-wrapped & wax-sealed takeout box (shown when packagingSlot is occupied)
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

  // =========================================================================
  // 4. SLIM PHONE STATION (2x slimmer depth=35, sleek rounded console top Y=28)
  // =========================================================================
  const [phWx, , phWz] = canonToWorld3D(coords.phoneX, coords.phoneY, 0);
  const phoneGrp = new THREE.Group();
  phoneGrp.name = 'phone_station_3d';
  phoneGrp.position.set(phWx, 0, phWz);
  addShadow(phoneGrp, 108, 48);

  // Compact tapered pedestal foot + slim rounded desk body + brass front accent bar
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

  // Recessed dark-plum velvet desk blotter
  const blotter = new THREE.Mesh(trackGeo(createRoundedBlockGeo(74, 1.6, 25, 6)), velvetBlotterMat);
  blotter.position.set(0, 26.2, 0);
  phoneGrp.add(blotter);

  // Right-side order clipboard notepad + ruled lines + yellow pencil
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

  // Vintage plum bakelite rotary phone with twin brass bells & animated handset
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

  // Twin brass bells on top of body
  ([-10, 10] as const).forEach((bx) => {
    const bell = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(5.0, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      brassMat
    );
    bell.position.set(bx, 9.2, -4.5);
    phoneBody.add(bell);
  });

  // Curved handset (lifts when ANSWERED, chatters when RINGING)
  const handsetGrp = new THREE.Group();
  handsetGrp.position.set(0, 15.2, -4);
  handsetGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(34, 4.4, 6.2, 2.6)), plumDarkMat));
  ([-15, 15] as const).forEach((ex) => {
    const ear = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.0, 4.0, 5.4, 10)), plumBakeliteMat);
    ear.position.set(ex, 0.4, 0);
    handsetGrp.add(ear);
  });
  phoneBody.add(handsetGrp);
  phoneGrp.add(phoneBody);

  const phoneOutline = createFloorOutline({
    width: 114,
    height: 54,
    radius: 16,
    fillHex: '#FACC15',
    strokeHex: '#FDE047',
    y: 1.4,
    z: 1,
  });
  trackGeo(phoneOutline.geo);
  phoneGrp.add(phoneOutline.mesh);

  group.add(phoneGrp);

  let lastLayoutKey = '';
  let lastElapsedSec = 0;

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

    const layoutKey = `${roomSize}|${layoutRev}`;
    if (layoutKey !== lastLayoutKey) {
      lastLayoutKey = layoutKey;
      const liveCoords = getDioramaStationCoords(roomSize);
      const setPos = (grp: THREE.Group, cx: number, cy: number) => {
        const elev = topology ? getFloorElevationAt(cx, cy, topology) : 0;
        const [wx, , wz] = canonToWorld3D(cx, cy, 0);
        grp.position.set(wx, elev, wz);
      };
      setPos(podiumGrp, liveCoords.podiumX, liveCoords.podiumY);
      setPos(vinylGrp, liveCoords.vinylX, liveCoords.vinylY);
      setPos(packagingGrp, liveCoords.packagingX, liveCoords.packagingY);
      setPos(phoneGrp, liveCoords.phoneX, liveCoords.phoneY);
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
      solid: false,
      fillHex: '#FACC15',
      strokeHex: '#FDE047',
      fillOpacity: 0.22,
      strokeWidth: 3.2,
    });
    if (isRinging) {
      phoneBody.rotation.z = Math.sin(elapsedSec * 38) * 0.14;
      phoneBody.position.y = PHONE_BASE_Y + Math.abs(Math.sin(elapsedSec * 19)) * 4;
      handsetGrp.position.y = 16.5;
    } else if (activePhoneCall?.stage === 'ANSWERED') {
      phoneBody.rotation.z = 0;
      phoneBody.position.y = PHONE_BASE_Y;
      handsetGrp.position.y = 22;
    } else {
      phoneBody.rotation.z = 0;
      phoneBody.position.y = PHONE_BASE_Y;
      handsetGrp.position.y = 15.2;
    }
  };

  const dispose = () => {
    phoneOutline.mat.dispose();
    geos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
  };

  return { group, sync, dispose };
}
