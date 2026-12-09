import * as THREE from 'three';
import { ActivePhoneCall, CookingTicket, PackagingOrderState } from '../../types/game';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import { FloorTopologyContext, getFloorElevationAt } from '../../engine/floorTopology';
import { canonToWorld3D, PASS_3D_DECK_Y } from './world1CameraMath';
import { createRoundedBlockGeo, World1UnlitMaterialPool } from './world1LightingAndMats';
import { createFloorOutline, FloorOutlineHandle } from './world1FloorOutline';
import { buildWorld1FrontStations } from './world1FrontStationsBuilder';
import { buildWorld1StationsExtras } from './world1StationsExtrasBuilder';
import { createWorld1StoveCookingFx } from './world1StoveCookingFx';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';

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
  dt?: number;
  elapsedSec: number;
}

export interface World1StationsHandle {
  group: THREE.Group;
  breakerGroup: THREE.Group;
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

  // Exact theme station palette (or bright brushed stainless-steel kitchen line in Stylized 3D mode)
  const isStylized = Boolean(mats.stylizedPbr);
  const passShadowMat = mats.getSolid(isStylized ? '#94A3B8' : worldTheme.passShadow);
  const passOuterMat = mats.getSolid(isStylized ? '#E2E8F0' : worldTheme.passOuter);
  const passInnerMat = mats.getSolid(isStylized ? '#CBD5E1' : worldTheme.passInner);
  const passAccentMat = mats.getSolid(isStylized ? '#F8FAFC' : worldTheme.passAccent);
  const alcoveOuterMat = mats.getSolid(isStylized ? '#94A3B8' : worldTheme.alcoveOuter);
  const alcoveInnerMat = mats.getSolid(isStylized ? '#CBD5E1' : worldTheme.alcoveInner);
  const awningAMat = mats.getSolid(worldTheme.awningA);
  const awningBMat = mats.getSolid(worldTheme.awningB);
  const tableSideMat = mats.getSolid(isStylized ? '#8C532E' : worldTheme.tableSide);
  const tableTopMat = mats.getSolid(isStylized ? '#B07244' : worldTheme.tableTop);
  const chairLegMat = mats.getSolid(isStylized ? '#754322' : worldTheme.chairLeg);
  const creamMat = mats.getSolid('#FFFDF7');
  const goldMat = mats.getSolid('#F7BA55');
  const darkIronMat = mats.getSolid('#1E141C');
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

  // Stylized stainless-steel prep edge: colorful ingredient bins + wooden cutting board
  if (isStylized) {
    const binFrameGeo = trackGeo(createRoundedBlockGeo(16, 4.5, 22, 2.5));
    const binFillGeo = trackGeo(createRoundedBlockGeo(12.5, 2.2, 18, 2));
    const binColors = ['#22C55E', '#EF4444', '#F97316', '#FACC15', '#84CC16'];
    const binSteelMat = mats.getSolid('#475569');
    binColors.forEach((hex, idx) => {
      const bz = -passD * 0.36 + idx * 30;
      const frame = new THREE.Mesh(binFrameGeo, binSteelMat);
      frame.position.set(passW * 0.5 - 11, PASS_3D_DECK_Y + 0.4, bz);
      passGrp.add(frame);
      const fill = new THREE.Mesh(binFillGeo, mats.getSolid(hex));
      fill.position.set(passW * 0.5 - 11, PASS_3D_DECK_Y + 3.1, bz);
      passGrp.add(fill);
    });
    const board = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(18, 2.6, 32, 3)),
      mats.getSolid('#B46936')
    );
    board.position.set(passW * 0.5 - 12, PASS_3D_DECK_Y + 0.6, passD * 0.3);
    passGrp.add(board);
  }
  mergeStaticMeshesByMaterial(passGrp, trackGeo);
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
    slotOutline: FloorOutlineHandle;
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

    const slotOutline = createFloorOutline({
      width: 78,
      height: 64,
      radius: 14,
      fillHex: '#FDE047',
      strokeHex: '#FFFBEB',
      y: 5.8,
      animDurationSec: 0.16,
    });
    slotOutline.mesh.name = `pass_slot_outline_3d_${idx}`;
    wellGrp.add(slotOutline.mesh);

    trayGroup.visible = false;
    wellGrp.add(trayGroup);
    group.add(wellGrp);
    passTrayNodes.push({ wellGroup: wellGrp, trayGroup, rimMesh, glowMesh, slotOutline });
    wellGrp.name = `pass_slot_3d_${idx}`;
  });

  // =========================================================================
  // 2. KITCHEN STOVE ALCOVE WITH STRIPED AWNING
  // =========================================================================
  const [alcWx, , alcWz] = canonToWorld3D(coords.alcoveX, coords.alcoveY, 0);
  const alcoveGrp = new THREE.Group();
  alcoveGrp.name = 'kitchen_alcove_3d';
  alcoveGrp.position.set(alcWx, 0, alcWz);

  const alcoveFloorShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(256, 114)),
    shadowMat
  );
  alcoveFloorShadow.rotation.x = -Math.PI / 2;
  alcoveFloorShadow.position.set(4, 0.85, 5);
  alcoveGrp.add(alcoveFloorShadow);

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

  const stoveCookingFx = createWorld1StoveCookingFx({
    stoveX: coords.stoveX,
    stoveY: coords.stoveY,
    mats,
    trackGeo,
    trackMat,
  });
  const { stoveGrp } = stoveCookingFx;
  group.add(stoveGrp);

  // 3-5 & 7. Secondary stations (Cooler, Dessert, Tapas, Breaker Panel) + 6. Front stations
  const {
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
  } = buildWorld1StationsExtras({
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
  });

  const frontStations = buildWorld1FrontStations(mats, theme);
  group.add(frontStations.group);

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
      selectedTrayId,
      podiumActiveSec,
      coolerReady,
      vinylActiveSec,
      activePhoneCall,
      packagingSlot,
      electricityOutage,
      dt = 0.016,
      elapsedSec,
    } = state;

    {
      const liveCoords = getDioramaStationCoords(roomSize, topology?.customLayout);
      const setPos = (grp: THREE.Group, cx: number, cy: number, yOffset = 0, xOffset = 0) => {
        const elev = topology ? getFloorElevationAt(cx, cy, topology) : 0;
        const [wx, , wz] = canonToWorld3D(cx, cy, 0);
        grp.position.set(wx + xOffset, elev + yOffset, wz);
      };
      const pCx = (liveCoords.passLeftX + liveCoords.passRightX) * 0.5;
      const pCy = (liveCoords.passTopY + liveCoords.passBotY) * 0.5;
      setPos(passGrp, pCx, pCy);
      passGrp.userData.editorKey = 'station:pass';
      setPos(bellGrp, liveCoords.bellX, liveCoords.bellY, PASS_3D_DECK_Y + 2);
      passTrayNodes.forEach((node, idx) => {
        const sy = liveCoords.passSlotYs[idx] ?? liveCoords.passTopY + 52 + idx * 80;
        setPos(node.wellGroup, liveCoords.passSlotCenterX, sy, PASS_3D_DECK_Y);
      });
      setPos(alcoveGrp, liveCoords.alcoveX, liveCoords.alcoveY);
      setPos(stoveGrp, liveCoords.stoveX, liveCoords.stoveY);
      stoveGrp.userData.editorKey = 'station:stove';
      setPos(coolerGrp, liveCoords.coolerX, liveCoords.coolerY);
      coolerGrp.userData.editorKey = 'station:cooler';
      setPos(dessertGrp, liveCoords.dessertX, liveCoords.dessertY);
      dessertGrp.userData.editorKey = 'station:dessert';
      setPos(tapasGrp, liveCoords.tapasX, liveCoords.tapasY);
      tapasGrp.userData.editorKey = 'station:tapas';
      setPos(panelGrp, liveCoords.panelX, liveCoords.panelY, 0, 6);
      panelGrp.userData.editorKey = 'station:breaker';
    }

    stoveCookingFx.update(isChefCooking, elapsedSec);

    passTrayNodes.forEach((node, idx) => {
      const ticket = passSlots[idx] ?? null;
      node.trayGroup.visible = ticket !== null;
      if (ticket) {
        const isTakeout = ticket.targetType === 'PACKAGING' || ticket.tableNumber === 0;
        const isSelected = selectedTrayId === ticket.id;
        const rimHex = isTakeout
          ? '#0F766E'
          : BISTRO_COLOR_THEMES[ticket.colorId]?.clothHex ?? '#2E856E';
        node.rimMesh.material = mats.getSolid(rimHex);
        node.trayGroup.position.y = isSelected
          ? 9.5 + Math.sin(elapsedSec * 7 + idx) * 2.0
          : 6 + Math.sin(elapsedSec * 4 + idx) * 1.4;
        node.slotOutline.update({
          active: true,
          dt,
          elapsedSec,
          solid: isSelected,
          fillHex: isSelected ? '#FDE047' : rimHex,
          strokeHex: isSelected ? '#FFFBEB' : '#FDE047',
          fillOpacity: isSelected ? 0.28 : 0.16,
          strokeWidth: isSelected ? 5.8 : 4.6,
        });
      } else {
        node.slotOutline.update({
          active: false,
          dt,
          elapsedSec,
        });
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
    passTrayNodes.forEach((node) => {
      node.slotOutline.geo.dispose();
      node.slotOutline.mat.dispose();
    });
    geos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
  };

  return { group, breakerGroup: panelGrp, sync, dispose };
}
