import * as THREE from 'three';
import { Diorama2DThemeSpec } from '../../diorama2d/diorama2dThemes';
import { WORLD_STYLIST_PALETTES, WorldStylistPalette } from '../../decor/props/TableCandleCenterpieces';
import { TABLE_3D_TOP_Y } from '../world1CameraMath';
import {
  createBorderRimGeo,
  createOctagonBlockGeo,
  createRoundedBlockGeo,
  World1UnlitMaterialPool,
} from '../world1LightingAndMats';
import {
  AQUATIC_STYLIST_PALETTE,
  WorldStylistMakeoverResult,
  WorldTableShapeSpec,
} from './worldTableShapeSpecs';
import { buildWorldStylistCenterpiece3D } from './worldStylistCenterpieces';

export function buildWorldStylistMakeover3D(params: {
  tw: number;
  th: number;
  theme: Diorama2DThemeSpec;
  shapeSpec: WorldTableShapeSpec;
  mats: World1UnlitMaterialPool;
  flameGlowMat: THREE.Material;
  trackLocal: <T extends THREE.BufferGeometry>(g: T) => T;
}): WorldStylistMakeoverResult {
  const { tw, th, theme, shapeSpec, mats, flameGlowMat, trackLocal } = params;
  const isAquatic = theme.id === 'underwater';
  const w = Math.max(1, Math.min(12, theme.worldNumber ?? 1));
  const palette: WorldStylistPalette = isAquatic
    ? AQUATIC_STYLIST_PALETTE
    : WORLD_STYLIST_PALETTES[w] ?? WORLD_STYLIST_PALETTES[8];

  const group = new THREE.Group();
  const flameMeshes: THREE.Mesh[] = [];

  const skirtMat = mats.getSolid(palette.skirtSide);
  const pleatMat = mats.getSolid(palette.pleatHex);
  const scallopMat = mats.getSolid(palette.scallopFill);
  const topMainMat = mats.getSolid(palette.topMain);
  const topInnerMat = mats.getSolid(palette.topInner);
  const trimGoldMat = mats.getSolid(palette.trimGold);
  const trimAccentMat = mats.getSolid(palette.trimAccent);
  const runnerMainMat = mats.getSolid(palette.runnerMain);
  const runnerShadowMat = mats.getSolid(palette.runnerShadow);
  const runnerStripeMat = mats.getSolid(palette.runnerStripe);
  const tasselMat = mats.getSolid(palette.tasselFill);

  const makeFootprint = (width: number, height: number, depth: number, radius: number) =>
    trackLocal(
      shapeSpec.isOctagon
        ? createOctagonBlockGeo(width, height, depth, radius)
        : createRoundedBlockGeo(width, height, depth, radius)
    );

  // 1. Draped Velvet/Damask Skirt overhanging table apron (y = 20..76)
  const drapeW = tw + 5;
  const drapeD = th + 5;
  const drapeRx = shapeSpec.tableRx;
  const skirt = new THREE.Mesh(makeFootprint(drapeW, 56, drapeD, drapeRx), skirtMat);
  skirt.position.y = 20.5;
  group.add(skirt);

  // 2. Pleated Skirt Folds + Scalloped Hem Beads along Front & Sides
  const frontPleats = Math.max(5, Math.round(tw / 24));
  const frontSpan = tw - 28;
  const pleatGeo = trackLocal(createRoundedBlockGeo(7, 52, 3.2, 1.5));
  const scallopGoldGeo = trackLocal(new THREE.SphereGeometry(4.4, 8, 6));
  const scallopPearlGeo = trackLocal(new THREE.SphereGeometry(3.2, 8, 6));

  for (let i = 0; i < frontPleats; i++) {
    const t = frontPleats === 1 ? 0.5 : i / (frontPleats - 1);
    const px = -frontSpan * 0.5 + t * frontSpan;
    const pleat = new THREE.Mesh(pleatGeo, pleatMat);
    pleat.position.set(px, 22, drapeD * 0.5 + 0.3);
    group.add(pleat);

    const scGold = new THREE.Mesh(scallopGoldGeo, trimGoldMat);
    scGold.position.set(px, 21.5, drapeD * 0.5 + 1.2);
    group.add(scGold);

    const scPearl = new THREE.Mesh(scallopPearlGeo, scallopMat);
    scPearl.position.set(px, 23.2, drapeD * 0.5 + 2.4);
    group.add(scPearl);
  }

  // Corner draped tassels (front-left and front-right)
  const tasselTopGeo = trackLocal(new THREE.SphereGeometry(3.2, 8, 6));
  const tasselBodyGeo = trackLocal(new THREE.ConeGeometry(4.2, 11, 8));
  ([-1, 1] as const).forEach((sx) => {
    const tx = sx * (drapeW * 0.5 - (shapeSpec.isOctagon ? 12 : 6));
    const tz = drapeD * 0.5 - (shapeSpec.isOctagon ? 6 : 2);
    const bead = new THREE.Mesh(tasselTopGeo, trimAccentMat);
    bead.position.set(tx, 21.5, tz);
    group.add(bead);
    const cone = new THREE.Mesh(tasselBodyGeo, tasselMat);
    cone.position.set(tx, 14.5, tz);
    group.add(cone);
  });

  // 3. Sumptuous Cloth Top Surface + Double Perimeter Piping (sits right at TABLE_3D_TOP_Y = 80)
  const clothTop = new THREE.Mesh(makeFootprint(drapeW, 4.2, drapeD, drapeRx), topMainMat);
  clothTop.position.y = 75.8;
  group.add(clothTop);

  const clothInner = new THREE.Mesh(
    makeFootprint(drapeW - 10, 1.4, drapeD - 10, Math.max(5, drapeRx - 3)),
    topInnerMat
  );
  clothInner.position.y = 79.2;
  group.add(clothInner);

  const outerPiping = new THREE.Mesh(
    trackLocal(
      createBorderRimGeo(drapeW - 12, 1.3, drapeD - 12, Math.max(5, drapeRx - 4), 2.6, shapeSpec.isOctagon)
    ),
    trimGoldMat
  );
  outerPiping.position.y = 79.8;
  group.add(outerPiping);

  const innerPiping = new THREE.Mesh(
    trackLocal(
      createBorderRimGeo(drapeW - 22, 1.1, drapeD - 22, Math.max(4, drapeRx - 7), 1.5, shapeSpec.isOctagon)
    ),
    trimAccentMat
  );
  innerPiping.position.y = 79.9;
  group.add(innerPiping);

  // 4. Overhanging Striped Center Runner + Pointed Front Flap
  const runnerTop = new THREE.Mesh(
    trackLocal(createRoundedBlockGeo(34, 1.4, drapeD + 1.5, 4)),
    runnerMainMat
  );
  runnerTop.position.y = 80.1;
  group.add(runnerTop);

  ([-13.5, 13.5] as const).forEach((rx) => {
    const stripe = new THREE.Mesh(
      trackLocal(new THREE.BoxGeometry(2.0, 1.5, drapeD - 4)),
      runnerStripeMat
    );
    stripe.position.set(rx, 80.25, 0);
    group.add(stripe);
  });

  const runnerFrontBack = new THREE.Mesh(
    trackLocal(new THREE.BoxGeometry(34, 52, 2.2)),
    runnerShadowMat
  );
  runnerFrontBack.position.set(0, 52, drapeD * 0.5 + 1.4);
  group.add(runnerFrontBack);

  const runnerFront = new THREE.Mesh(
    trackLocal(new THREE.BoxGeometry(32, 48, 2.2)),
    runnerMainMat
  );
  runnerFront.position.set(0, 55, drapeD * 0.5 + 2.2);
  group.add(runnerFront);

  // Pointed triangular overhang flap at front bottom of runner
  const flapShape = new THREE.Shape();
  flapShape.moveTo(-16, 0);
  flapShape.lineTo(16, 0);
  flapShape.lineTo(0, -14);
  flapShape.closePath();
  const flapGeo = trackLocal(new THREE.ExtrudeGeometry(flapShape, { depth: 2.2, bevelEnabled: false }));
  const flap = new THREE.Mesh(flapGeo, runnerMainMat);
  flap.position.set(0, 31, drapeD * 0.5 + 1.1);
  group.add(flap);


  const cp = buildWorldStylistCenterpiece3D({ w, isAquatic, mats, flameGlowMat, trackLocal, flameMeshes });
  group.add(cp);

  return { group, flameMeshes };
}
