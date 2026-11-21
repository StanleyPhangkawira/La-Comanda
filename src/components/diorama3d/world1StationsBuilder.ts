import * as THREE from 'three';
import {
  ActivePhoneCall,
  CookingTicket,
  PackagingOrderState,
} from '../../types/game';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import { FloorTopologyContext, getFloorElevationAt } from '../../engine/floorTopology';
import { canonToWorld3D, PASS_3D_DECK_Y } from './world1CameraMath';
import {
  createRoundedBlockGeo,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';
import { buildWorld1FrontStations } from './world1FrontStationsBuilder';

export interface World1StationsSyncState {
  roomSize?: DioramaRoomSize;
  layoutRev?: number;
  topology?: FloorTopologyContext;
  showAllStations: boolean;
  isFurnitureUpgraded: boolean;
  hasPodium: boolean;
  hasDrinkCooler: boolean;
  hasDessertStand: boolean;
  hasTapasStand: boolean;
  hasVinylPlayer: boolean;
  hasPhoneOrders: boolean;
  hasElectricityPanel: boolean;
  isChefCooking: boolean;
  passSlots: Array<CookingTicket | null>;
  selectedTrayId: string | null;
  podiumActiveSec: number;
  coolerReady: boolean;
  isDrinkArmed: boolean;
  isDessertArmed: boolean;
  isTapasArmed: boolean;
  vinylActiveSec: number;
  activePhoneCall: ActivePhoneCall | null;
  packagingSlot: PackagingOrderState | null;
  electricityOutage: boolean;
  elapsedSec: number;
}

export interface World1StationsHandle {
  group: THREE.Group;
  sync: (state: World1StationsSyncState) => void;
  dispose: () => void;
}

/**
 * Builds SVG-faithful, grounded 3D workstations across all 12 worlds + 5 extra themes:
 * - 4-bay Pass Counter (`PASS_3D_DECK_Y = 26`) + Brass Bell + Live 3D Cloche Trays
 * - Kitchen Stove Alcove + Striped Awning + Cooking Burner Ring
 * - Detailed Drink Cooler, Dessert Stand, Tapas Warmer
 * - Wall/Pedestal Breaker Panel (grounded pedestal post on OPEN_AIR worlds; sparks ONLY during outage!)
 * - Composes buildWorld1FrontStations (Host Podium, Vinyl Player, Packaging Table, Rotary Phone)
 */
export function buildWorld1Stations(
  mats: World1UnlitMaterialPool,
  theme: Diorama2DThemeSpec = getDioramaThemeForWorld(1)
): World1StationsHandle {
  const { worldTheme, layoutMode } = theme;
  const isOpenAir = layoutMode === 'OPEN_AIR';
  const coords = getDioramaStationCoords('STANDARD');
  const group = new THREE.Group();
  group.name = `stations_group_${theme.id}`;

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

  // Exact theme station palette
  const passShadowMat = mats.getSolid(worldTheme.passShadow);
  const passOuterMat = mats.getSolid(worldTheme.passOuter);
  const passInnerMat = mats.getSolid(worldTheme.passInner);
  const passAccentMat = mats.getSolid(worldTheme.passAccent);
  const alcoveOuterMat = mats.getSolid(worldTheme.alcoveOuter);
  const alcoveInnerMat = mats.getSolid(worldTheme.alcoveInner);
  const awningAMat = mats.getSolid(worldTheme.awningA);
  const awningBMat = mats.getSolid(worldTheme.awningB);
  const tableSideMat = mats.getSolid(worldTheme.tableSide);
  const tableTopMat = mats.getSolid(worldTheme.tableTop);
  const chairLegMat = mats.getSolid(worldTheme.chairLeg);
  const creamMat = mats.getSolid('#FFFDF7');
  const goldMat = mats.getSolid('#F7BA55');
  const darkIronMat = mats.getSolid('#1E141C');
  const stoveTopMat = mats.getSolid('#33202D');
  const panBodyMat = mats.getSolid('#475569');
  const panInsideMat = trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color('#334155') }));
  const burnerRingMat = trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color('#4B3646') }));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.softShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );

  // =========================================================================
  // 1. 4-BAY PASS COUNTER + BRASS BELL + LIVE 3D CLOCHE TRAYS (GROUNDED AT CANONICAL XZ)
  // =========================================================================
  const passW = coords.passRightX - coords.passLeftX;
  const passD = coords.passBotY - coords.passTopY;
  const passCenterX = (coords.passLeftX + coords.passRightX) * 0.5;
  const passCenterY = (coords.passTopY + coords.passBotY) * 0.5;
  const [passWx, , passWz] = canonToWorld3D(passCenterX, passCenterY, 0);

  const passGrp = new THREE.Group();
  passGrp.name = 'pass_counter_3d';
  passGrp.position.set(passWx, 0, passWz);

  const passFloorShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(passW + 34, passD + 34)),
    shadowMat
  );
  passFloorShadow.rotation.x = -Math.PI / 2;
  passFloorShadow.position.set(6, 0.8, 6);
  passGrp.add(passFloorShadow);

  passGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(passW, 20.5, passD, 14)), passShadowMat));
  const passTop = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(passW - 2, 5.5, passD - 2, 14)),
    passOuterMat
  );
  passTop.position.y = 20.5;
  passGrp.add(passTop);

  const passInner = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(passW - 14, 1.8, passD - 18, 10)),
    passInnerMat
  );
  passInner.position.y = PASS_3D_DECK_Y - 0.8;
  passGrp.add(passInner);

  const passAccent = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(passW - 28, 2.2, 10, 4)),
    passAccentMat
  );
  passAccent.position.set(0, PASS_3D_DECK_Y + 0.5, -passD * 0.5 + 18);
  passGrp.add(passAccent);
  group.add(passGrp);

  // Golden Brass Order Bell aligned with pass top
  const [bellWx, , bellWz] = canonToWorld3D(coords.bellX, coords.bellY, 0);
  const bellGrp = new THREE.Group();
  bellGrp.position.set(bellWx, PASS_3D_DECK_Y + 2, bellWz);
  bellGrp.add(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(14, 15, 4, 16)), mats.getSolid('#8D4B28'))
  );
  const bellDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(11.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    goldMat
  );
  bellDome.position.y = 1.6;
  bellGrp.add(bellDome);
  const bellBtn = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.6, 8, 6)), creamMat);
  bellBtn.position.y = 13;
  bellGrp.add(bellBtn);
  group.add(bellGrp);

  // 4 Recessed Tray Wells & Synced 3D Silver Cloche Trays (dead-center in SVG rings!)
  const wellOuterGeo = trackGeo(createRoundedBlockGeo(82, 4.5, 54, 10));
  const wellInnerGeo = trackGeo(createRoundedBlockGeo(68, 2, 40, 7));
  const trayBaseGeo = trackGeo(new THREE.CylinderGeometry(23, 21, 3.6, 18));
  const clocheGeo = trackGeo(
    new THREE.SphereGeometry(16.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)
  );
  const clocheKnobGeo = trackGeo(new THREE.SphereGeometry(3.2, 8, 6));
  const trayGlowGeo = trackGeo(new THREE.PlaneGeometry(76, 56));
  const silverBaseMat = mats.getSolid('#F8FAFC');
  const clocheMat = mats.getSolid('#CBD5E1');
  const trayGlowMat = mats.getAdditive('#FDE047', 0.34, mats.warmGlowTex);

  const passTrayNodes: Array<{
    wellGroup: THREE.Group;
    trayGroup: THREE.Group;
    rimMesh: THREE.Mesh;
    glowMesh: THREE.Mesh;
  }> = [];

  coords.passSlotYs.forEach((slotY, idx) => {
    const [sx, , sz] = canonToWorld3D(coords.passSlotCenterX, slotY, 0);
    const wellGrp = new THREE.Group();
    wellGrp.position.set(sx, PASS_3D_DECK_Y, sz);

    wellGrp.add(new THREE.Mesh(wellOuterGeo, passOuterMat));
    const wInner = new THREE.Mesh(wellInnerGeo, passShadowMat);
    wInner.position.y = 3.5;
    wellGrp.add(wInner);

    const trayGroup = new THREE.Group();
    trayGroup.position.y = 6;
    const glowMesh = new THREE.Mesh(trayGlowGeo, trayGlowMat);
    glowMesh.rotation.x = -Math.PI / 2;
    glowMesh.position.y = 0.5;
    trayGroup.add(glowMesh);

    const rimMesh = new THREE.Mesh(trayBaseGeo, mats.getSolid('#2E856E'));
    rimMesh.scale.set(1.06, 0.75, 1.06);
    trayGroup.add(rimMesh);

    const platter = new THREE.Mesh(trayBaseGeo, silverBaseMat);
    platter.position.y = 2.2;
    trayGroup.add(platter);

    const dome = new THREE.Mesh(clocheGeo, clocheMat);
    dome.position.y = 4;
    trayGroup.add(dome);

    const knob = new THREE.Mesh(clocheKnobGeo, goldMat);
    knob.position.y = 20.5;
    trayGroup.add(knob);

    trayGroup.visible = false;
    wellGrp.add(trayGroup);
    group.add(wellGrp);
    passTrayNodes.push({ wellGroup: wellGrp, trayGroup, rimMesh, glowMesh });
    wellGrp.name = `pass_slot_3d_${idx}`;
  });

  // =========================================================================
  // 2. KITCHEN STOVE ALCOVE WITH STRIPED AWNING
  // =========================================================================
  const [alcWx, , alcWz] = canonToWorld3D(coords.alcoveX, coords.alcoveY, 0);
  const alcoveGrp = new THREE.Group();
  alcoveGrp.name = 'kitchen_alcove_3d';
  alcoveGrp.position.set(alcWx, 0, alcWz);

  alcoveGrp.add(
    new THREE.Mesh(trackGeo(createRoundedBlockGeo(224, 24, 82, 16)), alcoveOuterMat)
  );
  const alcoveDeck = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(206, 5, 64, 12)),
    alcoveInnerMat
  );
  alcoveDeck.position.y = 22;
  alcoveGrp.add(alcoveDeck);

  const stripeGeo = trackGeo(createRoundedBlockGeo(31, 6, 16, 4));
  for (let i = 0; i < 6; i++) {
    const stripe = new THREE.Mesh(stripeGeo, i % 2 === 0 ? awningAMat : awningBMat);
    stripe.position.set(-83 + i * 33.2, 24.5, -22);
    alcoveGrp.add(stripe);
  }
  group.add(alcoveGrp);

  const [stWx, , stWz] = canonToWorld3D(coords.stoveX, coords.stoveY, 0);
  const stoveGrp = new THREE.Group();
  stoveGrp.name = 'kitchen_stove_3d';
  stoveGrp.position.set(stWx, 0, stWz);

  stoveGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(62, 24, 54, 12)), darkIronMat));
  const stoveTop = new THREE.Mesh(trackGeo(createRoundedBlockGeo(60, 5, 50, 11)), stoveTopMat);
  stoveTop.position.y = 23;
  stoveGrp.add(stoveTop);

  const burnerRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(15.5, 2.6, 8, 22)),
    burnerRingMat
  );
  burnerRing.rotation.x = Math.PI / 2;
  burnerRing.position.set(0, 29, -4);
  stoveGrp.add(burnerRing);

  const skilletBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(13, 12, 5.5, 16)),
    panBodyMat
  );
  skilletBody.position.set(0, 31.5, -4);
  stoveGrp.add(skilletBody);
  const skilletIn = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(9.6, 9.6, 2, 14)),
    panInsideMat
  );
  skilletIn.position.set(0, 33.8, -4);
  stoveGrp.add(skilletIn);
  const skilletHandle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(15, 3.4, 4.2)),
    mats.getSolid('#9E512B')
  );
  skilletHandle.position.set(-18, 32.5, -4);
  stoveGrp.add(skilletHandle);
  group.add(stoveGrp);

  // =========================================================================
  // 3. DETAILED DRINK COOLER (Bottles w/ Necks & Gold Caps, Glass Sheen, Handle, Header)
  // =========================================================================
  const [coolWx, , coolWz] = canonToWorld3D(coords.coolerX, coords.coolerY, 0);
  const coolerGrp = new THREE.Group();
  coolerGrp.name = 'cooler_3d';
  coolerGrp.position.set(coolWx, 0, coolWz);

  coolerGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(96, 22, 92, 18)), passShadowMat));
  const coolTop = new THREE.Mesh(trackGeo(createRoundedBlockGeo(94, 5, 90, 18)), passOuterMat);
  coolTop.position.y = 20;
  coolerGrp.add(coolTop);

  // Cream header plaque + accent stripe
  const coolHeader = new THREE.Mesh(trackGeo(createRoundedBlockGeo(80, 3.2, 13, 6)), creamMat);
  coolHeader.position.set(0, 24.5, -34);
  coolerGrp.add(coolHeader);
  const coolHeaderBar = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(64, 3.6, 6, 3)),
    passAccentMat
  );
  coolHeaderBar.position.set(0, 24.8, -34);
  coolerGrp.add(coolHeaderBar);

  // Dark insulated chilled bottle well + glass lid sheen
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

  // Gold side handle + cooldown indicator bar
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

  // =========================================================================
  // 4. DETAILED DESSERT STAND (Lace Doily + Brass Pedestal + 2-Layer Strawberry Cake + Glass Dome)
  // =========================================================================
  const [desWx, , desWz] = canonToWorld3D(coords.dessertX, coords.dessertY, 0);
  const dessertGrp = new THREE.Group();
  dessertGrp.name = 'dessert_stand_3d';
  dessertGrp.position.set(desWx, 0, desWz);

  dessertGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(64, 17, 46, 10)), tableSideMat));
  const desTop = new THREE.Mesh(trackGeo(createRoundedBlockGeo(64, 5, 46, 10)), tableTopMat);
  desTop.position.y = 16;
  dessertGrp.add(desTop);

  // Cream lace doily + brass cake pedestal + gold tray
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

  // Two-layer frosted strawberry cake + cherry crown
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

  // Translucent glass cloche dome + golden finial knob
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

  // =========================================================================
  // 5. DETAILED TAPAS WARMER (Spanish Mosaic Tile Front + Marble Slab + Cazuela + Baguette)
  // =========================================================================
  const [tapWx, , tapWz] = canonToWorld3D(coords.tapasX, coords.tapasY, 0);
  const tapasGrp = new THREE.Group();
  tapasGrp.name = 'tapas_stand_3d';
  tapasGrp.position.set(tapWx, 0, tapWz);

  tapasGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(66, 17, 46, 10)), chairLegMat));
  // Spanish mosaic accent tile dots along the front face
  const tileColors = ['#38BDF8', '#FACC15', '#FB7185', '#34D399'];
  for (let i = 0; i < 4; i++) {
    const tile = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(10, 7, 1.8)),
      mats.getSolid(tileColors[i])
    );
    tile.position.set(-21 + i * 14, 9, 23.2);
    tapasGrp.add(tile);
  }

  // Warm marble counter top
  const tapSlab = new THREE.Mesh(trackGeo(createRoundedBlockGeo(68, 4.5, 48, 9)), creamMat);
  tapSlab.position.y = 17;
  tapasGrp.add(tapSlab);

  // Terracotta cazuela bowl filled with patatas bravas + olive skewer + sliced baguette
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

  // Baguette slices & green olive skewer on right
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

  // =========================================================================
  // 6. FRONT WORKSTATIONS (Host Podium, Vinyl Player, Packaging Table, Phone Station)
  // =========================================================================
  const frontStations = buildWorld1FrontStations(mats, theme);
  group.add(frontStations.group);

  // =========================================================================
  // 7. WALL / PEDESTAL BREAKER PANEL (Sparks STRICTLY ONLY when electricityOutage === true!)
  // =========================================================================
  const [panWx, , panWz] = canonToWorld3D(coords.panelX, coords.panelY, 0);
  const panelGrp = new THREE.Group();
  panelGrp.name = 'breaker_panel_3d';
  panelGrp.position.set(panWx + 6, 0, panWz);

  const panelYShift = isOpenAir ? -18 : 0;
  const conduitMat = mats.getSolid('#B45309');
  if (isOpenAir) {
    // Grounded steel utility pedestal post for OPEN_AIR worlds (no floating ceiling conduit!)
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

  // Steel hinges & latch handle
  [72, 112].forEach((hy) => {
    const hinge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 8, 4)), mats.getSolid('#94A3B8'));
    hinge.position.set(-17, hy + panelYShift, -25);
    panelGrp.add(hinge);
  });
  const latch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 14, 4)), mats.getSolid('#CBD5E1'));
  latch.position.set(-18.5, 92 + panelYShift, 18);
  panelGrp.add(latch);

  // Yellow lightning emblem on door face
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

  // Electric current sparks & halo — hidden by default until electricityOutage is active!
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

  group.add(panelGrp);

  let lastStationLayoutKey = '';

  const sync = (state: World1StationsSyncState) => {
    const {
      roomSize = 'STANDARD',
      layoutRev = 0,
      topology,
      showAllStations,
      isFurnitureUpgraded,
      hasPodium,
      hasDrinkCooler,
      hasDessertStand,
      hasTapasStand,
      hasVinylPlayer,
      hasPhoneOrders,
      hasElectricityPanel,
      isChefCooking,
      passSlots,
      podiumActiveSec,
      coolerReady,
      vinylActiveSec,
      activePhoneCall,
      packagingSlot,
      electricityOutage,
      elapsedSec,
    } = state;

    const layoutKey = `${roomSize}|${layoutRev}`;
    if (layoutKey !== lastStationLayoutKey) {
      lastStationLayoutKey = layoutKey;
      const liveCoords = getDioramaStationCoords(roomSize);
      const setPos = (grp: THREE.Group, cx: number, cy: number, yOffset = 0, xOffset = 0) => {
        const elev = topology ? getFloorElevationAt(cx, cy, topology) : 0;
        const [wx, , wz] = canonToWorld3D(cx, cy, 0);
        grp.position.set(wx + xOffset, elev + yOffset, wz);
      };
      const pCx = (liveCoords.passLeftX + liveCoords.passRightX) * 0.5;
      const pCy = (liveCoords.passTopY + liveCoords.passBotY) * 0.5;
      setPos(passGrp, pCx, pCy);
      setPos(bellGrp, liveCoords.bellX, liveCoords.bellY, PASS_3D_DECK_Y + 2);
      passTrayNodes.forEach((node, idx) => {
        const sy = liveCoords.passSlotYs[idx] ?? liveCoords.passTopY + 52 + idx * 80;
        setPos(node.wellGroup, liveCoords.passSlotCenterX, sy, PASS_3D_DECK_Y);
      });
      setPos(alcoveGrp, liveCoords.alcoveX, liveCoords.alcoveY);
      setPos(stoveGrp, liveCoords.stoveX, liveCoords.stoveY);
      setPos(coolerGrp, liveCoords.coolerX, liveCoords.coolerY);
      setPos(dessertGrp, liveCoords.dessertX, liveCoords.dessertY);
      setPos(tapasGrp, liveCoords.tapasX, liveCoords.tapasY);
      setPos(panelGrp, liveCoords.panelX, liveCoords.panelY, 0, 6);
    }

    burnerRingMat.color.setHex(isChefCooking ? 0xf97316 : 0x4b3646);
    panInsideMat.color.setHex(isChefCooking ? 0xf59e0b : 0x334155);

    passTrayNodes.forEach((node, idx) => {
      const ticket = passSlots[idx] ?? null;
      node.trayGroup.visible = ticket !== null;
      if (ticket) {
        const isTakeout = ticket.targetType === 'PACKAGING' || ticket.tableNumber === 0;
        const rimHex = isTakeout
          ? '#0F766E'
          : BISTRO_COLOR_THEMES[ticket.colorId]?.clothHex ?? '#2E856E';
        node.rimMesh.material = mats.getSolid(rimHex);
        node.trayGroup.position.y = 6 + Math.sin(elapsedSec * 4 + idx) * 1.4;
      }
    });

    frontStations.sync({
      roomSize,
      layoutRev,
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
    });

    coolerGrp.visible = showAllStations || hasDrinkCooler;
    coolerBarMat.color.setHex(coolerReady ? 0x34d399 : 0x38bdf8);

    dessertGrp.visible = showAllStations || hasDessertStand;
    tapasGrp.visible = showAllStations || hasTapasStand;

    // Breaker panel: NEVER spark when power is healthy! Sparks ONLY during active outage!
    panelGrp.visible = showAllStations || hasElectricityPanel;
    if (panelGrp.visible) {
      panelFaceMat.color.setHex(electricityOutage ? 0x7f1d1d : 0x475569);
      ledMat.color.setHex(electricityOutage ? 0xf43f5e : 0x34d399);
      sparkHalo.visible = electricityOutage;

      if (electricityOutage) {
        sparkHaloMat.opacity = 0.52 + Math.abs(Math.sin(elapsedSec * 16)) * 0.28;
      }

      arcLines.forEach((line, ai) => {
        line.visible = electricityOutage;
        if (!electricityOutage) return;
        const attr = line.geometry.getAttribute('position') as THREE.BufferAttribute;
        const seed = Math.floor(elapsedSec * 28) + ai * 17;
        for (let i = 0; i < 7; i++) {
          const t = i / 6;
          const y = 62 + t * 68;
          const jitter =
            i === 0 || i === 6 ? 0 : Math.sin(seed * 3.7 + i * 9.3 + ai * 5.1) * 14;
          const z = (ai === 0 ? -12 : 10) + Math.cos(seed * 2.9 + i * 7.1) * 16;
          attr.setXYZ(i, jitter * 0.4, y, z);
        }
        attr.needsUpdate = true;
      });
    }
  };

  const dispose = () => {
    frontStations.dispose();
    geos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
  };

  return { group, sync, dispose };
}
