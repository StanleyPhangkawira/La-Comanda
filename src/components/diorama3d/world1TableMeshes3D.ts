import * as THREE from 'three';
import { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import { TABLE_3D_SKIRT_BOTTOM_Y, TABLE_3D_TOP_Y } from './world1CameraMath';
import {
  createBorderRimGeo,
  createOctagonBlockGeo,
  createRoundedBlockGeo,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';
import { WorldTableShapeSpec } from './world1FurnitureStyles';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import { getWorldVisualDefinition } from '../../worlds/worldVisualRegistry';
export {
  computeTableDropHighlightVisual,
  type FloorOutlineLayoutOverride,
  type TableDropHighlightVisual,
} from './world1TableDropHighlight';

export interface TableBodySharedGeos {
  tableLegGeo: THREE.CylinderGeometry;
  vaseBaseGeo: THREE.CylinderGeometry;
  vaseBudGeo: THREE.SphereGeometry;
  plateGeo: THREE.CylinderGeometry;
  plateWellGeo: THREE.CylinderGeometry;
  smearGeo: THREE.CylinderGeometry;
  cutleryGeo: THREE.BoxGeometry;
  napkinGeo: THREE.BufferGeometry;
  mugGeo: THREE.CylinderGeometry;
  coffeeRingGeo: THREE.TorusGeometry;
}

export function dimHexColor(hex: string, factor = 0.45): string {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return `#${c.getHexString()}`;
}

export function buildTableBaseAndCloth3D(params: {
  root: THREE.Group;
  tw: number;
  th: number;
  theme: Diorama2DThemeSpec;
  shapeSpec: WorldTableShapeSpec;
  isFurnitureUpgraded: boolean;
  isLocked?: boolean;
  mats: World1UnlitMaterialPool;
  sharedGeos: TableBodySharedGeos;
  trackLocal: <T extends THREE.BufferGeometry>(g: T) => T;
}): { centerpieceGroup: THREE.Group } {
  const {
    root,
    tw,
    th,
    theme,
    shapeSpec,
    isFurnitureUpgraded,
    isLocked = false,
    mats,
    sharedGeos,
    trackLocal,
  } = params;
  const { worldTheme } = theme;
  const isAquatic = theme.id === 'underwater';

  const isStylized = Boolean(mats.stylizedPbr);
  const pbrPal = isStylized
    ? getWorldVisualDefinition(theme.id, mats.experimentalWorldMode ?? true).pbrPalette
    : undefined;
  const tint = (hex: string) => (isLocked ? dimHexColor(hex, 0.46) : hex);
  const tableSideMat = mats.getSolid(tint(pbrPal?.tableSide ?? worldTheme.tableSide));
  const tableTopMat = mats.getSolid(tint(pbrPal?.tableTop ?? worldTheme.tableTop));
  const clothShadowMat = mats.getSolid(tint(pbrPal?.clothShadow ?? worldTheme.clothShadow));
  const clothTopMat = mats.getSolid(tint(pbrPal?.clothTop ?? worldTheme.clothTop));
  const clothInnerMat = mats.getSolid(tint(pbrPal?.clothInner ?? worldTheme.clothInner));
  const runnerMat = mats.getSolid(tint(pbrPal?.runnerColor ?? worldTheme.runnerColor));
  const chairLegMat = mats.getSolid(tint(pbrPal?.chairLeg ?? worldTheme.chairLeg));
  const potDarkMat = mats.getSolid(tint(worldTheme.potDark));
  const potRimMat = mats.getSolid(tint(worldTheme.potRim));
  const berryAMat = mats.getSolid(tint(worldTheme.berryA));
  const berryBMat = mats.getSolid(tint(worldTheme.berryB));
  const creamMat = mats.getSolid(tint('#FFFDF7'));
  const goldMat = mats.getSolid(tint('#F7BA55'));

  const makeTableBlock = (width: number, height: number, depth: number, radius: number) =>
    trackLocal(
      shapeSpec.isOctagon
        ? createOctagonBlockGeo(width, height, depth, radius)
        : createRoundedBlockGeo(width, height, depth, radius)
    );

  const staticBaseGrp = new THREE.Group();
  root.add(staticBaseGrp);

  // Legs
  const legOffX = tw * 0.5 - (shapeSpec.isOctagon ? 24 : 20);
  const legOffZ = th * 0.5 - (shapeSpec.isOctagon ? 12 : 8.5);
  const legCoords: Array<[number, number]> = [
    [-legOffX, -legOffZ],
    [legOffX, -legOffZ],
    [-legOffX, legOffZ],
    [legOffX, legOffZ],
  ];

  if (shapeSpec.legStyle === 'STEEL_SLED') {
    const steelMat = mats.getSolid('#94A3B8');
    const steelLightMat = mats.getSolid('#E2E8F0');
    const sledBarGeo = trackLocal(new THREE.CylinderGeometry(3.4, 3.4, th - 18, 10));
    const postGeo = trackLocal(new THREE.CylinderGeometry(3.6, 3.6, 32, 10));
    ([-legOffX, legOffX] as const).forEach((lx) => {
      const bar = new THREE.Mesh(sledBarGeo, steelLightMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(lx, 3.6, 0);
      staticBaseGrp.add(bar);
      ([-legOffZ, legOffZ] as const).forEach((lz) => {
        const post = new THREE.Mesh(postGeo, steelMat);
        post.position.set(lx, 17, lz);
        staticBaseGrp.add(post);
      });
    });
  } else if (shapeSpec.legStyle === 'SPLAYED_BRASS') {
    const splayedGeo = trackLocal(new THREE.CylinderGeometry(4.4, 2.8, 34, 10));
    const cuffGeo = trackLocal(new THREE.CylinderGeometry(3.2, 2.7, 9, 10));
    const brassMat = mats.getSolid('#FACC15');
    legCoords.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(splayedGeo, chairLegMat);
      leg.position.set(lx, 16, lz);
      leg.rotation.z = lx < 0 ? -0.14 : 0.14;
      leg.rotation.x = lz < 0 ? 0.14 : -0.14;
      staticBaseGrp.add(leg);
      const cuff = new THREE.Mesh(cuffGeo, brassMat);
      cuff.position.set(lx * 1.04, 4.5, lz * 1.08);
      cuff.rotation.z = leg.rotation.z;
      cuff.rotation.x = leg.rotation.x;
      staticBaseGrp.add(cuff);
    });
  } else {
    const hasCuff = shapeSpec.legStyle === 'GOLD_CUFF' || shapeSpec.legStyle === 'BRASS_TURNED';
    const cuffGeo = hasCuff ? trackLocal(new THREE.CylinderGeometry(5.2, 4.5, 9, 12)) : null;
    const cuffMat =
      shapeSpec.legStyle === 'BRASS_TURNED' ? mats.getSolid('#D4A34A') : mats.getSolid('#FACC15');
    legCoords.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(sharedGeos.tableLegGeo, chairLegMat);
      leg.position.set(lx, 16, lz);
      staticBaseGrp.add(leg);
      if (cuffGeo) {
        const cuff = new THREE.Mesh(cuffGeo, cuffMat);
        cuff.position.set(lx, 4.5, lz);
        staticBaseGrp.add(cuff);
      }
    });
  }

  // Apron skirt & tabletop slab
  const skirtLip = new THREE.Mesh(
    makeTableBlock(tw - 2, 8.0, th - 2, Math.max(8, shapeSpec.tableRx - 1)),
    chairLegMat
  );
  skirtLip.position.y = TABLE_3D_SKIRT_BOTTOM_Y;
  staticBaseGrp.add(skirtLip);

  const skirt = new THREE.Mesh(
    makeTableBlock(tw, 43.0, th, shapeSpec.tableRx),
    isAquatic ? mats.getSolid('#133C8A') : tableSideMat
  );
  skirt.position.y = 24.0;
  staticBaseGrp.add(skirt);

  const topSlab = new THREE.Mesh(
    makeTableBlock(tw, 10.4, th, shapeSpec.tableRx),
    isAquatic ? mats.getSolid('#1D54B5') : tableTopMat
  );
  topSlab.position.y = 65.0;
  staticBaseGrp.add(topSlab);

  // Inset tablecloth (fuller draped cream cloth in Stylized PBR mode)
  const clothW = isAquatic ? tw - 4 : isStylized ? tw - 8 : tw - 16;
  const clothH = isAquatic ? th - 4 : isStylized ? th - 8 : th - 14;
  const clothShadow = new THREE.Mesh(
    makeTableBlock(clothW, 5.2, clothH, shapeSpec.clothRx),
    isAquatic ? mats.getSolid('#174296') : clothShadowMat
  );
  clothShadow.position.y = 72.4;
  staticBaseGrp.add(clothShadow);

  const clothTop = new THREE.Mesh(
    makeTableBlock(clothW - 4, 4.0, clothH - 4, Math.max(5, shapeSpec.clothRx - 1)),
    isAquatic ? mats.getSolid('#215AC2') : clothTopMat
  );
  clothTop.position.y = 75.6;
  staticBaseGrp.add(clothTop);

  const clothInner = new THREE.Mesh(
    makeTableBlock(clothW - 14, 2.0, clothH - 14, Math.max(4, shapeSpec.clothRx - 4)),
    isAquatic ? mats.getSolid('#2B68D6') : clothInnerMat
  );
  clothInner.position.y = 78.4;
  staticBaseGrp.add(clothInner);

  if (isStylized && !isAquatic && isFurnitureUpgraded) {
    // Soft draped tablecloth overhang framing the upper apron (unlocked at x11 furniture beat)
    const drapeMesh = new THREE.Mesh(
      makeTableBlock(tw + 1.5, 16, th + 1.5, shapeSpec.tableRx),
      clothShadowMat
    );
    drapeMesh.position.y = 57.5;
    staticBaseGrp.add(drapeMesh);
  }

  if (isAquatic) {
    const aqGoldMat = mats.getSolid('#F7BA55');
    const aqWhiteMat = mats.getSolid('#F8FAFC');
    const aqRunner = new THREE.Mesh(trackLocal(createRoundedBlockGeo(28, 1.5, th + 2, 3)), aqWhiteMat);
    aqRunner.position.y = 79.4;
    staticBaseGrp.add(aqRunner);
    const aqRunnerFront = new THREE.Mesh(trackLocal(new THREE.BoxGeometry(28, 42, 2.5)), aqWhiteMat);
    aqRunnerFront.position.set(0, 56, th * 0.5 + 0.8);
    staticBaseGrp.add(aqRunnerFront);
    const aqBeadGeo = trackLocal(new THREE.SphereGeometry(3.4, 8, 6));
    const beadCount = Math.max(5, Math.round(tw / 22));
    for (let i = 0; i < beadCount; i++) {
      const bx = -(tw - 22) * 0.5 + (i / (beadCount - 1)) * (tw - 22);
      const bead = new THREE.Mesh(aqBeadGeo, aqGoldMat);
      bead.position.set(bx, 24.5, th * 0.5 + 1.2);
      staticBaseGrp.add(bead);
    }
  }

  if (isFurnitureUpgraded) {
    const borderMat = mats.getSolid(tint(shapeSpec.borderHex));
    const trimRim = new THREE.Mesh(
      trackLocal(
        createBorderRimGeo(clothW + 2, 2.4, clothH + 2, shapeSpec.clothRx + 1, 3.6, shapeSpec.isOctagon)
      ),
      borderMat
    );
    trimRim.position.y = 78.4;
    staticBaseGrp.add(trimRim);
  }

  // Collapse static legs, skirt, tabletop, cloth layers, and trim into minimal draw calls
  mergeStaticMeshesByMaterial(staticBaseGrp, trackLocal);

  // Empty table runner & bud vase centerpiece
  const centerpieceGroup = new THREE.Group();
  centerpieceGroup.position.y = TABLE_3D_TOP_Y + 0.5;
  if (!isAquatic) {
    const runner = new THREE.Mesh(
      trackLocal(createRoundedBlockGeo(22, 1.2, Math.max(24, th - 26), 4)),
      runnerMat
    );
    centerpieceGroup.add(runner);
  }
  const vaseBase = new THREE.Mesh(sharedGeos.vaseBaseGeo, isAquatic ? goldMat : potDarkMat);
  vaseBase.position.y = 3.5;
  centerpieceGroup.add(vaseBase);
  const vaseRim = new THREE.Mesh(sharedGeos.vaseBaseGeo, isAquatic ? creamMat : potRimMat);
  vaseRim.scale.set(1.06, 0.35, 1.06);
  vaseRim.position.y = 7.2;
  centerpieceGroup.add(vaseRim);
  const budA = new THREE.Mesh(sharedGeos.vaseBudGeo, berryAMat);
  budA.position.set(-3, 9.6, -2);
  centerpieceGroup.add(budA);
  const budB = new THREE.Mesh(sharedGeos.vaseBudGeo, berryBMat);
  budB.position.set(3, 9.2, 1);
  centerpieceGroup.add(budB);
  root.add(centerpieceGroup);

  return { centerpieceGroup };
}

export function buildDirtyTableClutter3D(
  mats: World1UnlitMaterialPool,
  sharedGeos: TableBodySharedGeos
): THREE.Group {
  const dirtyGroup = new THREE.Group();
  dirtyGroup.position.y = TABLE_3D_TOP_Y + 0.6;

  const dirtyPlateRimMat = mats.getSolid('#CBD5E1');
  const dirtyPlateWellMat = mats.getSolid('#F1F5F9');
  const sauceBrownMat = mats.getSolid('#92400E');
  const sauceRedMat = mats.getSolid('#B91C1C');
  const napkinMat = mats.getSolid('#EFE4D2');
  const coffeeRingMat = mats.getSolid('#78350F');
  const mugMat = mats.getSolid('#FEF3C7');
  const cutleryMat = mats.getSolid('#94A3B8');

  const addDirtyPlate = (px: number, py: number, pz: number, tiltZ: number, sauceMat: THREE.Material) => {
    const pGrp = new THREE.Group();
    pGrp.position.set(px, py, pz);
    pGrp.rotation.z = tiltZ;
    pGrp.add(new THREE.Mesh(sharedGeos.plateGeo, dirtyPlateRimMat));
    const well = new THREE.Mesh(sharedGeos.plateWellGeo, dirtyPlateWellMat);
    well.position.y = 1.3;
    pGrp.add(well);
    const smear1 = new THREE.Mesh(sharedGeos.smearGeo, sauceMat);
    smear1.scale.set(1.3, 1, 0.85);
    smear1.position.set(-2.2, 2.0, 1.1);
    pGrp.add(smear1);
    const smear2 = new THREE.Mesh(sharedGeos.smearGeo, sauceBrownMat);
    smear2.scale.set(0.7, 1, 0.7);
    smear2.position.set(3.2, 2.0, -1.8);
    pGrp.add(smear2);
    dirtyGroup.add(pGrp);
  };

  addDirtyPlate(-24, 1.4, -7, 0, sauceRedMat);
  addDirtyPlate(-21, 4.1, -5, 0.08, sauceBrownMat);
  addDirtyPlate(22, 1.4, 7, 0, sauceBrownMat);

  const fork = new THREE.Mesh(sharedGeos.cutleryGeo, cutleryMat);
  fork.position.set(20, 4.1, 6);
  fork.rotation.y = 0.52;
  dirtyGroup.add(fork);
  const knife = new THREE.Mesh(sharedGeos.cutleryGeo, cutleryMat);
  knife.position.set(24, 4.4, 8);
  knife.rotation.y = -0.78;
  dirtyGroup.add(knife);

  const napkin = new THREE.Mesh(sharedGeos.napkinGeo, napkinMat);
  napkin.position.set(-5, 0.4, 13);
  napkin.rotation.y = 0.34;
  dirtyGroup.add(napkin);

  const ring = new THREE.Mesh(sharedGeos.coffeeRingGeo, coffeeRingMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(8, 0.6, -12);
  dirtyGroup.add(ring);
  const mug = new THREE.Mesh(sharedGeos.mugGeo, mugMat);
  mug.position.set(14, 4.2, -13);
  dirtyGroup.add(mug);
  const coffeeTop = new THREE.Mesh(sharedGeos.smearGeo, coffeeRingMat);
  coffeeTop.scale.set(1.05, 1, 1.05);
  coffeeTop.position.set(14, 8.1, -13);
  dirtyGroup.add(coffeeTop);

  dirtyGroup.visible = false;
  return dirtyGroup;
}
