import * as THREE from 'three';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';
import { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import {
  getActive3DRoomDims,
  WORLD1_CANON_CX,
  WORLD1_CANON_CY,
} from './world1CameraMath';
import { World1UnlitMaterialPool } from './world1LightingAndMats';
import {
  ArchPropsBuildContext,
  buildArchWindowsAndSconces,
} from './world1ArchWindowsAndSconces';
import { buildArchPlantersAndDoor } from './world1ArchPlantersAndDoor';
import { buildArchKitchenRangeHood } from './world1ArchKitchenHood';
import {
  buildStylizedSideWallArtPlaque3D,
  createStylizedWallArtTextures,
} from './world1StylizedWallArt3D';
import {
  buildStylizedRoomLightingOverlay,
  StylizedRoomLightingOverlayHandle,
} from './world1StylizedLightingOverlay';
import { getWorldVisualDefinition } from '../../worlds/worldVisualRegistry';
import type { WorldArchPluginHandle } from '../../worlds/worldVisualTypes';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import { buildIndoorShadowRoof3D, IndoorShadowRoofHandle } from './indoorShadowRoofBuilder';
import {
  buildWorld36ExpansionFloorApron,
  ExpansionApronHandle,
  getWorld36ShellExpansion,
} from './worlds36ShellExpansion';

export interface World1ArchPropsUpdateState {
  isDecorUpgraded: boolean;
  decorTier?: number;
  doorOpen: boolean;
  isOutage: boolean;
  elapsedSec: number;
}

export interface World1ArchPropsHandle {
  group: THREE.Group;
  update: (state: World1ArchPropsUpdateState) => void;
  dispose: () => void;
}

/**
 * Builds color-faithful & Stylized PBR 3D architectural props across all 12 worlds + 5 extra themes:
 * - For INDOOR worlds: Back-Wall Windows, 8 Glowing Sconces, 4 Side-Wall Plaques,
 *   3D Wood Moldings, Porcelain Wall Plates, and COCINA Range Hood + Backsplash
 * - For ALL worlds (INDOOR & OPEN_AIR): 4 World-Themed 3D Corner Planters & Entrance Door
 */
export interface BuildWorld1ArchPropsOptions {
  roomSize?: DioramaRoomSize;
  customShape?: CustomRoomShape | null;
  customLayout?: CustomRoomLayout | null;
  experimentalWorldMode?: boolean;
}

export function buildWorld1ArchProps(
  mats: World1UnlitMaterialPool,
  theme: Diorama2DThemeSpec = getDioramaThemeForWorld(1),
  options: BuildWorld1ArchPropsOptions = {}
): World1ArchPropsHandle {
  const {
    roomSize = 'STANDARD',
    customShape = null,
    customLayout = null,
    experimentalWorldMode = true,
  } = options;
  const { worldTheme, layoutMode } = theme;
  const worldVisual = getWorldVisualDefinition(theme.id, experimentalWorldMode);
  const roomShape: CustomRoomShape = customShape ?? theme.roomShape;
  const isOpenAir = layoutMode === 'OPEN_AIR' && !worldVisual.forceIndoorCourtyardWalls;
  const isAquatic = theme.id === 'underwater';
  const dims = getActive3DRoomDims(roomSize, customLayout);
  const group = new THREE.Group();
  group.name = `arch_props_${theme.id}`;

  const geometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];
  const ownedTextures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMaterials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    ownedTextures.push(t);
    return t;
  };

  const backZ = dims.topY - WORLD1_CANON_CY;
  const frontZ = dims.botY - WORLD1_CANON_CY;
  const leftX = dims.leftX - WORLD1_CANON_CX;
  const rightX = dims.rightX - WORLD1_CANON_CX;
  const roomW = dims.width;
  const roomD = dims.depth;

  const sconceGlowMats: THREE.MeshBasicMaterial[] = [];
  const sconceBulbMats: THREE.MeshBasicMaterial[] = [];
  const sconcePointLights: THREE.PointLight[] = [];
  const windowBeamMats: THREE.MeshBasicMaterial[] = [];
  const windowHaloMats: THREE.MeshBasicMaterial[] = [];
  const upgradedNodes: THREE.Object3D[] = [];

  const frameMat = mats.getSolid(worldTheme.windowFrame);
  const leafDarkMat = mats.getSolid(worldTheme.leafDark);
  const leafMidMat = mats.getSolid(worldTheme.leafMid);
  const leafLightMat = mats.getSolid(worldTheme.leafLight);
  const berryAMat = mats.getSolid(worldTheme.berryA);
  const berryBMat = mats.getSolid(worldTheme.berryB);
  const creamMat = mats.getSolid('#FFFDF7');
  const goldMat = mats.getSolid('#F7BA55');
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.softShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );
  const budDotGeo = trackGeo(new THREE.SphereGeometry(3.4, 8, 6));

  const ctx: ArchPropsBuildContext = {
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
    roomD,
    frameMat,
    creamMat,
    goldMat,
    leafDarkMat,
    leafMidMat,
    leafLightMat,
    berryAMat,
    berryBMat,
    budDotGeo,
    shadowMat,
    sconceGlowMats,
    sconceBulbMats,
    sconcePointLights,
    windowBeamMats,
    windowHaloMats,
    trackGeo,
    trackMat,
    trackTex,
  };

  let stylizedLightingOverlay: StylizedRoomLightingOverlayHandle | null = null;
  let stylizedWallTrim: {
    group: THREE.Group;
    miniMenuGroup?: THREE.Group | null;
    dispose: () => void;
  } | null = null;
  let customArchHandle: WorldArchPluginHandle | null = null;
  let kitchenHoodDisposable: { dispose: () => void } | null = null;
  let indoorRoofHandle: IndoorShadowRoofHandle | null = null;
  const stylizedArtDisposables: Array<() => void> = [];

  // 1-5. INDOOR WALL FIXTURES (Omitted on OPEN_AIR worlds & bespoke Aquatic dome)
  interface CachedExpArchEntry {
    arch: WorldArchPluginHandle;
    apron: ExpansionApronHandle;
    container: THREE.Group;
    includeSunlitOverlay?: boolean;
    sunlitWindowXs?: number[];
  }
  const expArchCache = new Map<number, CachedExpArchEntry>();
  let activeExpStage = 0;

  const getOrBuildExpArchEntry = (decorTier?: number): CachedExpArchEntry | null => {
    if (isOpenAir || isAquatic || !worldVisual.buildCustomArch) return null;
    const exp = getWorld36ShellExpansion(
      theme.id,
      decorTier,
      experimentalWorldMode && !customLayout
    );
    const existing = expArchCache.get(exp.expStage);
    if (existing) return existing;

    const eLeftX = leftX - exp.padLeft;
    const eRightX = rightX + exp.padRight;
    const eBackZ = backZ - exp.padBack;
    const eFrontZ = frontZ + exp.padFront;
    const built = worldVisual.buildCustomArch({
      mats,
      theme,
      leftX: eLeftX,
      rightX: eRightX,
      backZ: eBackZ,
      frontZ: eFrontZ,
      roomW: eRightX - eLeftX,
      roomD: eFrontZ - eBackZ,
      usePbr: Boolean(mats.stylizedPbr),
    });
    if (!built) return null;

    const apron = buildWorld36ExpansionFloorApron({
      themeId: theme.id,
      baseLeftX: leftX,
      baseRightX: rightX,
      baseBackZ: backZ,
      baseFrontZ: frontZ,
      expansion: exp,
      usePbr: Boolean(mats.stylizedPbr),
    });

    const container = new THREE.Group();
    container.name = `w36_shell_stage_${exp.expStage}`;
    container.add(apron.group, built.arch.group);
    group.add(container);

    const entry: CachedExpArchEntry = {
      arch: built.arch,
      apron,
      container,
      includeSunlitOverlay: built.includeSunlitOverlay,
      sunlitWindowXs: built.sunlitWindowXs,
    };
    expArchCache.set(exp.expStage, entry);
    return entry;
  };

  const initialEntry = getOrBuildExpArchEntry(0);
  const customArchResult =
    initialEntry && !isOpenAir && !isAquatic
      ? {
          arch: initialEntry.arch,
          includeSunlitOverlay: initialEntry.includeSunlitOverlay,
          sunlitWindowXs: initialEntry.sunlitWindowXs,
        }
      : null;

  if (!isOpenAir && !isAquatic && customArchResult) {
    customArchHandle = customArchResult.arch;
    if (mats.stylizedPbr && customArchResult.includeSunlitOverlay) {
      stylizedLightingOverlay = buildStylizedRoomLightingOverlay({
        leftX,
        rightX,
        backZ,
        frontZ,
        winWorldXs: customArchResult.sunlitWindowXs ?? [leftX + roomW * 0.14, leftX + roomW * 0.58],
        warmGlowTex: mats.warmGlowTex,
      });
      group.add(stylizedLightingOverlay.group);
    }
  } else if (!isOpenAir && !isAquatic) {
    const { backChamfer, sidePlaqueUs, kitchenBackWx, winWorldXs } = buildArchWindowsAndSconces(ctx);

    // 3. FOUR 3D SIDE-WALL FRAMED ART PLAQUES (Stepped Mitered Frames + Painterly Art in Stylized PBR)
    const plaqueOuterGeo = trackGeo(new THREE.BoxGeometry(156, 196, 12));
    const plaqueInnerGeo = trackGeo(new THREE.PlaneGeometry(126, 152));
    const awningAMat = mats.getSolid(worldTheme.awningA);
    const awningBMat = mats.getSolid(worldTheme.awningB);
    const stylizedArtSet = mats.stylizedPbr ? createStylizedWallArtTextures(4) : null;
    if (stylizedArtSet) {
      trackTex(stylizedArtSet.left0);
      trackTex(stylizedArtSet.left1);
      trackTex(stylizedArtSet.right0);
      trackTex(stylizedArtSet.right1);
    }

    (['left', 'right'] as const).forEach((side) => {
      const wallX = side === 'left' ? leftX + 6 : rightX - 6;
      const rotY = side === 'left' ? Math.PI / 2 : -Math.PI / 2;
      const maxZSpan = side === 'left' && roomShape === 'L_LOUNGE' ? roomD * 0.68 : roomD;
      sidePlaqueUs.forEach((uMid, idx) => {
        const wz = backZ + uMid * maxZSpan;
        if (stylizedArtSet) {
          const fallbackArtTex =
            side === 'left'
              ? idx === 0
                ? stylizedArtSet.left0
                : stylizedArtSet.left1
              : idx === 0
              ? stylizedArtSet.right0
              : stylizedArtSet.right1;
          const builtArt = buildStylizedSideWallArtPlaque3D({
            name: `${side}_plaque_${idx}`,
            side,
            idx,
            wallX,
            wz,
            rotY,
            fallbackArtTex,
            shadowMat,
          });
          stylizedArtDisposables.push(builtArt.dispose);
          // Secondary side-wall art plaques unlock at x17 (isDecorUpgraded) for PBR progression parity
          if (idx === 1) upgradedNodes.push(builtArt.group);
          group.add(builtArt.group);
          return;
        }
        const pGrp = new THREE.Group();
        pGrp.name = `${side}_plaque_${idx}`;
        pGrp.position.set(wallX, 248, wz);
        pGrp.rotation.y = rotY;
        pGrp.add(new THREE.Mesh(plaqueOuterGeo, frameMat));
        const inner = new THREE.Mesh(plaqueInnerGeo, idx === 0 ? awningBMat : awningAMat);
        inner.position.set(0, 0, 6.6);
        pGrp.add(inner);
        group.add(pGrp);
      });
    });

    // Real 3D wall moldings & sunlit floor overlay in Stylized PBR mode
    if (mats.stylizedPbr) {
      stylizedWallTrim =
        worldVisual.buildIndoorWallTrim?.({
          leftX,
          rightX,
          backZ,
          frontZ,
          winWorldXs,
        }) ?? null;
      if (stylizedWallTrim) {
        if (stylizedWallTrim.miniMenuGroup) {
          upgradedNodes.push(stylizedWallTrim.miniMenuGroup);
        }
        group.add(stylizedWallTrim.group);
      }
      stylizedLightingOverlay = buildStylizedRoomLightingOverlay({
        leftX,
        rightX,
        backZ,
        frontZ,
        winWorldXs,
        warmGlowTex: mats.warmGlowTex,
      });
      group.add(stylizedLightingOverlay.group);
    }

    // 4. DECORATIVE PORCELAIN WALL PLATES (Upgraded Decor Only — x17 beat, glazed PBR in Stylized mode)
    const plateGeo = trackGeo(new THREE.CylinderGeometry(24, 24, 6, 20));
    const plateRingGeo = trackGeo(new THREE.TorusGeometry(16, 2.2, 8, 20));
    const plateOuterRimGeo = mats.stylizedPbr ? trackGeo(new THREE.TorusGeometry(23.5, 1.8, 8, 24)) : null;
    const plateCenterGeo = trackGeo(new THREE.CylinderGeometry(7, 7, 7, 14));
    const plateBaseMat = mats.stylizedPbr
      ? trackMat(
          new THREE.MeshStandardMaterial({
            color: new THREE.Color('#FFFBF2'),
            roughness: 0.18,
            metalness: 0.04,
            envMapIntensity: 0.85,
          })
        )
      : creamMat;
    const plateBrassMat = mats.stylizedPbr
      ? trackMat(
          new THREE.MeshStandardMaterial({
            color: new THREE.Color('#EAB34A'),
            roughness: 0.24,
            metalness: 0.62,
            envMapIntensity: 1.0,
          })
        )
      : goldMat;
    const backSconceLeft = leftX + backChamfer + 38;
    const plateXs =
      winWorldXs.length >= 3
        ? [(winWorldXs[0] + winWorldXs[1]) * 0.5, (winWorldXs[1] + winWorldXs[2]) * 0.5]
        : winWorldXs.length === 2
        ? [backSconceLeft + 6, (winWorldXs[0] + winWorldXs[1]) * 0.5]
        : [leftX + backChamfer + 72, rightX - backChamfer - 120];
    plateXs.forEach((px, idx) => {
      const plateGrp = new THREE.Group();
      plateGrp.name = `back_plate_${idx}`;
      plateGrp.position.set(px, 405, backZ + 5);
      const disc = new THREE.Mesh(plateGeo, plateBaseMat);
      disc.rotation.x = Math.PI / 2;
      plateGrp.add(disc);
      if (plateOuterRimGeo) {
        const outerRim = new THREE.Mesh(plateOuterRimGeo, plateBrassMat);
        outerRim.position.z = 2.8;
        plateGrp.add(outerRim);
      }
      const ring = new THREE.Mesh(plateRingGeo, awningAMat);
      ring.position.z = 3.2;
      plateGrp.add(ring);
      const ctr = new THREE.Mesh(plateCenterGeo, awningBMat);
      ctr.rotation.x = Math.PI / 2;
      ctr.position.z = 0.6;
      plateGrp.add(ctr);
      upgradedNodes.push(plateGrp);
      group.add(plateGrp);
    });

    // 5. FLAT-BOTTOMED TRAPEZOID COCINA RANGE HOOD, COPPER SKILLETS & SUBWAY BACKSPLASH
    kitchenHoodDisposable = buildArchKitchenRangeHood(ctx, kitchenBackWx);

    // 5b. Invisible shadow-casting indoor bistro roof (eaves + timber rafters) for World 1
    if (theme.id === 'world-1' && mats.stylizedPbr) {
      indoorRoofHandle = buildIndoorShadowRoof3D({
        leftX,
        rightX,
        backZ,
        frontZ,
        wallH: dims.wallH,
        style: 'bistro-rafters',
        usePbr: true,
      });
      group.add(indoorRoofHandle.group);
    }
  }

  // 6-7. CORNER PLANTERS & ENTRANCE DOOR
  const { openSignTex, closedSignTex, doorSignMat } = buildArchPlantersAndDoor(
    ctx,
    customLayout,
    Boolean(customArchHandle)
  );

  // Batch static sub-groups (planters, range hood, porcelain plates) by material to slash arch draw calls
  for (let i = 0; i < group.children.length; i++) {
    const child = group.children[i];
    if (
      child.name.startsWith('planter_3d_') ||
      child.name === 'cocina_range_hood' ||
      child.name.startsWith('back_plate_')
    ) {
      mergeStaticMeshesByMaterial(child, trackGeo);
    }
  }

  let lastDoorOpen: boolean | null = null;
  let lastDecorUpgraded: boolean | null = null;
  let lastBulbOutage: boolean | null = null;
  let lastBulbBoost = -1;

  const update = ({
    isDecorUpgraded,
    decorTier,
    doorOpen,
    isOutage,
    elapsedSec,
  }: World1ArchPropsUpdateState) => {
    if (lastDecorUpgraded !== isDecorUpgraded) {
      lastDecorUpgraded = isDecorUpgraded;
      for (let i = 0; i < upgradedNodes.length; i++) {
        upgradedNodes[i].visible = isDecorUpgraded;
      }
    }
    if (expArchCache.size > 0) {
      const exp = getWorld36ShellExpansion(
        theme.id,
        decorTier,
        experimentalWorldMode && !customLayout
      );
      if (exp.expStage !== activeExpStage) {
        const prev = expArchCache.get(activeExpStage);
        if (prev) prev.container.visible = false;
        const next = getOrBuildExpArchEntry(decorTier);
        if (next) {
          next.container.visible = true;
          customArchHandle = next.arch;
          activeExpStage = exp.expStage;
        }
      }
    }
    customArchHandle?.update?.({ isDecorUpgraded, decorTier, doorOpen, isOutage, elapsedSec });

    if (lastDoorOpen !== doorOpen) {
      lastDoorOpen = doorOpen;
      doorSignMat.map = doorOpen ? openSignTex : closedSignTex;
      doorSignMat.needsUpdate = true;
    }

    for (let idx = 0; idx < sconceGlowMats.length; idx++) {
      const m = sconceGlowMats[idx];
      if (typeof m.userData.baseOpacity !== 'number') {
        m.userData.baseOpacity = m.opacity;
      }
      const lookOverride = m.userData.lookOpacity as number | undefined;
      const baseOp = typeof lookOverride === 'number' ? lookOverride : (m.userData.baseOpacity as number);
      if (baseOp <= 0.005) {
        m.opacity = 0;
        continue;
      }
      const localBreath = Math.sin(elapsedSec * 2.1 + idx * 0.9) * 0.02;
      m.opacity = isOutage ? 0.05 : Math.max(0.02, baseOp + localBreath);
    }
    for (let idx = 0; idx < sconcePointLights.length; idx++) {
      const pt = sconcePointLights[idx];
      if (typeof pt.userData.baseIntensity !== 'number') {
        pt.userData.baseIntensity = pt.intensity;
      }
      const baseInt = pt.userData.baseIntensity as number;
      const pulse = 1 + Math.sin(elapsedSec * 2.1 + idx * 0.9) * 0.04;
      pt.intensity = isOutage ? 0.08 : baseInt * pulse;
    }
    const firstBoost =
      (sconceBulbMats[0]?.userData.lookBulbBoost as number | undefined) ?? 1.65;
    if (lastBulbOutage !== isOutage || lastBulbBoost !== firstBoost) {
      lastBulbOutage = isOutage;
      lastBulbBoost = firstBoost;
      for (let i = 0; i < sconceBulbMats.length; i++) {
        const m = sconceBulbMats[i];
        if (isOutage) {
          m.color.setHex(0x6b5b4b);
        } else if (mats.stylizedPbr) {
          const boost = (m.userData.lookBulbBoost as number | undefined) ?? 1.65;
          m.color.setRGB(boost, boost * 0.9, boost * 0.62);
        } else {
          m.color.setHex(0xfef9c3);
        }
      }
    }

    const winPulseOffset = Math.sin(elapsedSec * 0.8) * 0.018;
    for (let i = 0; i < windowHaloMats.length; i++) {
      const m = windowHaloMats[i];
      const lookOp = m.userData.lookOpacity as number | undefined;
      const baseOp = typeof lookOp === 'number' ? lookOp : mats.stylizedPbr ? 0.24 : 0.22;
      m.opacity = baseOp <= 0.005 ? 0 : Math.max(0, baseOp + winPulseOffset);
    }
    const beamPulseOffset = Math.sin(elapsedSec * 0.7) * 0.012;
    for (let i = 0; i < windowBeamMats.length; i++) {
      const m = windowBeamMats[i];
      const lookOp = m.userData.lookOpacity as number | undefined;
      const baseOp = typeof lookOp === 'number' ? lookOp : 0.14;
      m.opacity = isOutage ? 0.04 : baseOp <= 0.005 ? 0 : Math.max(0, baseOp + beamPulseOffset);
    }
  };

  const dispose = () => {
    stylizedLightingOverlay?.dispose();
    stylizedWallTrim?.dispose();
    if (expArchCache.size > 0) {
      expArchCache.forEach((entry) => {
        entry.arch.dispose();
        entry.apron.dispose();
      });
      expArchCache.clear();
    } else {
      customArchHandle?.dispose();
    }
    indoorRoofHandle?.dispose();
    kitchenHoodDisposable?.dispose();
    stylizedArtDisposables.forEach((fn) => fn());
    stylizedArtDisposables.length = 0;
    group.traverse((obj) => {
      const fn = obj.userData?.disposeContent as (() => void) | undefined;
      if (typeof fn === 'function') fn();
    });
    geometries.forEach((g) => g.dispose());
    ownedMaterials.forEach((m) => m.dispose());
    ownedTextures.forEach((t) => t.dispose());
  };

  return { group, update, dispose };
}
