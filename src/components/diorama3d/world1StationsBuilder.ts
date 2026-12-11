import * as THREE from 'three';
import { ActivePhoneCall, CookingTicket, PackagingOrderState } from '../../types/game';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import { FloorTopologyContext, getFloorElevationAt } from '../../engine/floorTopology';
import { canonToWorld3D } from './world1CameraMath';
import { createRoundedBlockGeo, World1UnlitMaterialPool } from './world1LightingAndMats';
import { buildWorld1FrontStations } from './world1FrontStationsBuilder';
import { buildWorld1PassCounter } from './world1PassCounterBuilder';
import { buildWorld1StationsExtras } from './world1StationsExtrasBuilder';
import { createWorld1StoveCookingFx } from './world1StoveCookingFx';
import { getWorldVisualDefinition } from '../../worlds/worldVisualRegistry';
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
  unlockedPassSlots?: number;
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

  // Classic world-theme station palette (consistent across PBR & non-PBR, with optional PBR palette overrides)
  const isStylized = Boolean(mats.stylizedPbr);
  const pbrPal = isStylized
    ? getWorldVisualDefinition(theme.id, mats.experimentalWorldMode ?? true).pbrPalette
    : undefined;
  const passShadowMat = mats.getSolid(worldTheme.passShadow);
  const passOuterMat = mats.getSolid(worldTheme.passOuter);
  const passInnerMat = mats.getSolid(worldTheme.passInner);
  const passAccentMat = mats.getSolid(worldTheme.passAccent);
  const alcoveOuterMat = mats.getSolid(worldTheme.alcoveOuter);
  const alcoveInnerMat = mats.getSolid(worldTheme.alcoveInner);
  const awningAMat = mats.getSolid(worldTheme.awningA);
  const awningBMat = mats.getSolid(worldTheme.awningB);
  const tableSideMat = mats.getSolid(pbrPal?.tableSide ?? worldTheme.tableSide);
  const tableTopMat = mats.getSolid(pbrPal?.tableTop ?? worldTheme.tableTop);
  const chairLegMat = mats.getSolid(pbrPal?.chairLeg ?? worldTheme.chairLeg);
  const creamMat = mats.getSolid('#FFFDF7');
  const goldMat = mats.getSolid('#F7BA55');
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.softShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );

  // =========================================================================
  // 1. PASS COUNTER + BRASS BELL + LIVE 3D CLOCHE TRAYS (DYNAMIC BOUNDS)
  // =========================================================================
  const passCounter = buildWorld1PassCounter({
    group,
    mats,
    coords,
    passShadowMat,
    passOuterMat,
    passInnerMat,
    passAccentMat,
    creamMat,
    goldMat,
    shadowMat,
    trackGeo,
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
  mergeStaticMeshesByMaterial(alcoveGrp, trackGeo);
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

  stoveGrp.userData.editorKey = 'station:stove';
  coolerGrp.userData.editorKey = 'station:cooler';
  dessertGrp.userData.editorKey = 'station:dessert';
  tapasGrp.userData.editorKey = 'station:tapas';
  panelGrp.userData.editorKey = 'station:breaker';

  let lastRoomSize: DioramaRoomSize | null = null;
  let lastLayoutRev = -1;
  let lastTopology: FloorTopologyContext | undefined = undefined;
  let cachedLiveCoords = coords;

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
      unlockedPassSlots = 4,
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

    if (roomSize !== lastRoomSize || layoutRev !== lastLayoutRev || topology !== lastTopology) {
      lastRoomSize = roomSize;
      lastLayoutRev = layoutRev;
      lastTopology = topology;
      cachedLiveCoords = getDioramaStationCoords(roomSize, topology?.customLayout);

      const setPos = (grp: THREE.Group, cx: number, cy: number, yOffset = 0, xOffset = 0) => {
        const elev = topology ? getFloorElevationAt(cx, cy, topology) : 0;
        const [wx, , wz] = canonToWorld3D(cx, cy, 0);
        grp.position.set(wx + xOffset, elev + yOffset, wz);
      };
      setPos(alcoveGrp, cachedLiveCoords.alcoveX, cachedLiveCoords.alcoveY);
      setPos(stoveGrp, cachedLiveCoords.stoveX, cachedLiveCoords.stoveY);
      setPos(coolerGrp, cachedLiveCoords.coolerX, cachedLiveCoords.coolerY);
      setPos(dessertGrp, cachedLiveCoords.dessertX, cachedLiveCoords.dessertY);
      setPos(tapasGrp, cachedLiveCoords.tapasX, cachedLiveCoords.tapasY);
      setPos(panelGrp, cachedLiveCoords.panelX, cachedLiveCoords.panelY, 0, 6);
    }

    passCounter.sync({
      liveCoords: cachedLiveCoords,
      topology,
      passSlots,
      unlockedPassSlots,
      selectedTrayId,
      dt,
      elapsedSec,
    });

    stoveCookingFx.update(isChefCooking, elapsedSec);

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
    passCounter.dispose();
    geos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
  };

  return { group, breakerGroup: panelGrp, sync, dispose };
}
