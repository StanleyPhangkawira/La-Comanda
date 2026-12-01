import * as THREE from 'three';
import type {
  ElevationMaterialStyle,
  FloorSlab,
  RoomCustomizationExtra,
  RoomElevationZone,
} from '../../utils/roomCustomizationTypes';
import { getCrossWorldMaterialById } from '../../utils/editor/crossWorldMaterials';
import {
  computePolygonBounds,
  ensureRingOrientation,
  polygonSignedArea,
  rectToContour,
  sampleInteriorColumnPoints,
} from '../../utils/editor/polygonGeometryHelpers';
import { canonToWorld3D, WORLD1_PLINTH_H } from './world1CameraMath';
import { createExperimentalPbrFactory } from './experimental/experimentalPbrMaterials';
import { bindCachedFloorTileToMaterial } from './floorTileTextureCache';
import { getSeamlessFloorTileSpec } from './World1FloorAssetSvg';
import { getDioramaThemeById, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { buildFenceRunGroup3D } from './world1FencesBuilder';
import type { BuiltEntity3D } from './world1CustomPropMeshes';
import { addSunkenPitWallsAndSteps } from './world1DeckAttachments3D';

const FREE_SLAB_THICK = 20;

const SLAB_COLORS: Record<
  ElevationMaterialStyle,
  { top: string; side: string; rail: string; soffit: string }
> = {
  WOOD_DECK: { top: '#E8B878', side: '#6E462C', rail: '#D9A75A', soffit: '#321E28' },
  STONE_TERRACE: { top: '#C7BCB0', side: '#8A8076', rail: '#475569', soffit: '#4B453F' },
  BRASS_MEZZANINE: { top: '#244A64', side: '#153145', rail: '#D4A548', soffit: '#0D1E2B' },
  GLASS_SKY: { top: '#7DD3FC', side: '#38BDF8', rail: '#E2E8F0', soffit: '#1E4E6E' },
};

function resolveTileSpecForSwatch(swatchId: string | null) {
  if (!swatchId) return { tileW: 216, tileH: 192, nonRepeating: false };
  const sw = getCrossWorldMaterialById(swatchId);
  if (!sw) return { tileW: 216, tileH: 192, nonRepeating: false };
  const theme =
    sw.sourceWorld >= 1 && sw.sourceWorld <= 12
      ? getDioramaThemeForWorld(sw.sourceWorld)
      : sw.id.includes('abyss')
      ? getDioramaThemeById('underwater')
      : sw.id.includes('neon')
      ? getDioramaThemeById('neon')
      : sw.id.includes('rooftop')
      ? getDioramaThemeById('rooftop')
      : sw.id.includes('streetside')
      ? getDioramaThemeById('streetside')
      : sw.id.includes('futuristic')
      ? getDioramaThemeById('futuristic')
      : getDioramaThemeForWorld(1);
  return getSeamlessFloorTileSpec(theme, Boolean(sw.isUpgraded));
}

function buildLocalShapeWithHoles(
  contour: ReadonlyArray<readonly [number, number]>,
  holes: ReadonlyArray<ReadonlyArray<readonly [number, number]>> | undefined,
  centerX: number,
  centerY: number
): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < contour.length; i++) {
    const sx = contour[i][0] - centerX;
    const sy = -(contour[i][1] - centerY);
    if (i === 0) shape.moveTo(sx, sy);
    else shape.lineTo(sx, sy);
  }
  shape.closePath();

  if (holes && holes.length > 0) {
    for (const rawHole of holes) {
      if (rawHole.length < 3 || Math.abs(polygonSignedArea(rawHole)) <= 4) continue;
      const ccw = ensureRingOrientation(
        rawHole.map(([x, y]) => [x, y] as [number, number]),
        false
      );
      const holePath = new THREE.Path();
      for (let i = 0; i < ccw.length; i++) {
        const sx = ccw[i][0] - centerX;
        const sy = -(ccw[i][1] - centerY);
        if (i === 0) holePath.moveTo(sx, sy);
        else holePath.lineTo(sx, sy);
      }
      holePath.closePath();
      shape.holes.push(holePath);
    }
  }
  return shape;
}

function applyWorldSpaceSlabUvs(
  geo: THREE.BufferGeometry,
  wxCenter: number,
  wzCenter: number,
  tileW: number,
  tileH: number
): void {
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  const tw = Math.max(1, tileW);
  const th = Math.max(1, tileH);
  for (let i = 0; i < pos.count; i++) {
    const wx = wxCenter + pos.getX(i);
    const wz = wzCenter + pos.getZ(i);
    uv.setXY(i, wx / tw, -wz / th);
  }
  uv.needsUpdate = true;
}

function addContourPerimeterLip(params: {
  zoneGrp: THREE.Group;
  f: ReturnType<typeof createExperimentalPbrFactory>;
  ring: ReadonlyArray<readonly [number, number]>;
  centerX: number;
  centerY: number;
  lipY: number;
  lipH: number;
  lipT: number;
  mat: THREE.Material;
}) {
  const { zoneGrp, f, ring, centerX, centerY, lipY, lipH, lipT, mat } = params;
  for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i];
    const [bx, by] = ring[(i + 1) % ring.length];
    const dx = bx - ax;
    const dy = by - ay;
    const segLen = Math.hypot(dx, dy);
    if (segLen < 4) continue;
    const mx = (ax + bx) * 0.5 - centerX;
    const mz = (ay + by) * 0.5 - centerY;
    const rotY = Math.atan2(-dy, dx);
    zoneGrp.add(f.box(segLen + lipT, lipH, lipT, mat, mx, lipY, mz, { rotY }));
  }
}

function addSlabPerimeterRailing(params: {
  slab: FloorSlab;
  zoneGrp: THREE.Group;
  centerX: number;
  centerY: number;
  usePbr: boolean;
  trimHex: string;
}): (() => void) | null {
  const { slab, zoneGrp, centerX, centerY, usePbr, trimHex } = params;
  if (slab.railingMode === 'NONE' || slab.contour.length < 3 || slab.elevationY < 4) return null;

  const inset = 5;
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < slab.contour.length; i++) {
    const [x, y] = slab.contour[i];
    const dx = centerX - x;
    const dy = centerY - y;
    const len = Math.hypot(dx, dy) || 1;
    pts.push({ x: x + (dx / len) * inset, y: y + (dy / len) * inset });
  }
  if (pts.length >= 3) pts.push({ x: pts[0].x, y: pts[0].y });

  const built = buildFenceRunGroup3D(
    {
      id: `slab_rail_${slab.id}`,
      styleId:
        slab.railingStyleId ??
        (slab.materialStyle === 'GLASS_SKY' ? 'fence_cafe_glass' : 'fence_wrought_iron'),
      points: pts,
      elevationY: slab.elevationY,
      tintHex: trimHex,
    },
    usePbr,
    undefined,
    0,
    true
  );
  built.group.name = `slab_railing_3d_${slab.id}`;
  // Position in local zoneGrp coordinates (fence builder positions in world coords, so shift by -wxCenter/-wzCenter)
  const [wxC, , wzC] = canonToWorld3D(centerX, centerY, 0);
  built.group.position.set(-wxC, 0, -wzC);
  zoneGrp.add(built.group);
  return built.dispose;
}

/**
 * Unified 3D architectural `FloorSlab` builder supporting detached `1F` islands, `2F`/`3F`
 * `UPPER` slabs, `PLATFORM` decks, `SUNKEN` pits, interior `holes[]`, world-space UVs,
 * polygon-interior `SUPPORTS` columns, `GLASS_SKY`, `fasciaHex`/`trimHex`, and modular railings.
 */
export function buildFloorSlabGroup3D(
  slab: FloorSlab,
  opts: {
    usePbr: boolean;
    activeMaterials?: RoomCustomizationExtra['activeMaterials'];
    defaultFloorSwatchId?: string | null;
  }
): BuiltEntity3D {
  const { usePbr, activeMaterials, defaultFloorSwatchId = null } = opts;
  const f = createExperimentalPbrFactory();
  const makeMat = (
    color: string,
    roughness = 0.62,
    metalness = 0.08,
    doubleSided = false,
    opacity = 1
  ) =>
    usePbr
      ? f.std(color, {
          roughness,
          metalness,
          side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
          transparent: opacity < 1,
          opacity,
        })
      : f.trackMat(
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(color),
            side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
            transparent: opacity < 1,
            opacity,
          })
        );

  const isGlassSky = slab.materialStyle === 'GLASS_SKY';
  const floorSwatchId = isGlassSky
    ? null
    : slab.floorMaterialId ?? activeMaterials?.floor ?? defaultFloorSwatchId ?? null;
  const floorSw = getCrossWorldMaterialById(floorSwatchId);
  const trimSw = getCrossWorldMaterialById(activeMaterials?.trim);
  const stylePal = SLAB_COLORS[slab.materialStyle ?? 'WOOD_DECK'];

  const topColor = isGlassSky ? '#7DD3FC' : floorSw?.primaryHex ?? stylePal.top;
  const sideColor = slab.fasciaHex ?? stylePal.side ?? floorSw?.secondaryHex ?? '#6E462C';
  const trimColor = slab.trimHex ?? trimSw?.primaryHex ?? stylePal.rail;
  const soffitColor = stylePal.soffit;

  const topMat = makeMat(topColor, isGlassSky ? 0.14 : 0.58, isGlassSky ? 0.12 : 0.05, false, isGlassSky ? 0.62 : 1);
  const sideMat = makeMat(sideColor, 0.68, 0.08);
  const trimMat = makeMat(trimColor, 0.42, 0.25);
  const soffitMat = makeMat(soffitColor, 0.82, 0.04, true);
  const treadMat = makeMat(floorSw?.secondaryHex ?? topColor, 0.65, 0.06);

  const tileSpec = resolveTileSpecForSwatch(floorSwatchId);
  const unbindTex =
    !isGlassSky && floorSwatchId && !tileSpec.nonRepeating
      ? bindCachedFloorTileToMaterial({
          mat: topMat,
          swatchId: floorSwatchId,
          deckW: tileSpec.tileW,
          deckD: tileSpec.tileH,
        })
      : () => {};

  const bounds = computePolygonBounds(slab.contour);
  const [wxCenter, , wzCenter] = canonToWorld3D(bounds.centerX, bounds.centerY, 0);
  const zoneGrp = new THREE.Group();
  zoneGrp.name = `elev_3d_${slab.id}`;
  zoneGrp.position.set(wxCenter, 0, wzCenter);
  zoneGrp.userData.baseY = 0;
  zoneGrp.userData.storyElevY = slab.elevationY;
  zoneGrp.userData.baseScale = 1;
  zoneGrp.userData.isFreeFloor = slab.kind === 'UPPER' || slab.kind === 'GROUND';
  zoneGrp.userData.tileW = tileSpec.tileW;
  zoneGrp.userData.tileH = tileSpec.tileH;
  zoneGrp.userData.uvOriginWx = wxCenter;
  zoneGrp.userData.uvOriginWz = wzCenter;
  zoneGrp.userData.topMat = topMat;

  const shape = buildLocalShapeWithHoles(slab.contour, slab.holes, bounds.centerX, bounds.centerY);
  const topY = slab.elevationY;

  if (slab.kind === 'SUNKEN' || topY < -4) {
    const topGeo = f.trackGeo(new THREE.ShapeGeometry(shape));
    topGeo.rotateX(-Math.PI / 2);
    applyWorldSpaceSlabUvs(topGeo, wxCenter, wzCenter, tileSpec.tileW, tileSpec.tileH);
    topGeo.translate(0, topY, 0);
    const topMesh = new THREE.Mesh(topGeo, topMat);
    topMesh.receiveShadow = usePbr;
    zoneGrp.add(topMesh);

    const backingGeo = f.trackGeo(new THREE.ExtrudeGeometry(shape, { depth: 5.5, bevelEnabled: false }));
    backingGeo.rotateX(-Math.PI / 2);
    backingGeo.translate(0, topY - 5.8, 0);
    zoneGrp.add(new THREE.Mesh(backingGeo, soffitMat));

    addSunkenPitWallsAndSteps({
      zoneGrp,
      f,
      w: Math.max(48, bounds.width),
      d: Math.max(48, bounds.height),
      pitY: topY,
      hasSteps: Boolean(slab.hasSteps),
      sideMat,
      railMat: trimMat,
      treadMat,
    });
  } else if (slab.kind === 'GROUND') {
    const fasciaGeo = f.trackGeo(new THREE.ExtrudeGeometry(shape, { depth: 12, bevelEnabled: false }));
    fasciaGeo.rotateX(-Math.PI / 2);
    fasciaGeo.translate(0, -12.3, 0);
    zoneGrp.add(new THREE.Mesh(fasciaGeo, trimMat));

    const plinthGeo = f.trackGeo(
      new THREE.ExtrudeGeometry(shape, { depth: WORLD1_PLINTH_H - 12, bevelEnabled: false })
    );
    plinthGeo.rotateX(-Math.PI / 2);
    plinthGeo.translate(0, -WORLD1_PLINTH_H - 0.4, 0);
    zoneGrp.add(new THREE.Mesh(plinthGeo, sideMat));

    const topGeo = f.trackGeo(new THREE.ShapeGeometry(shape));
    topGeo.rotateX(-Math.PI / 2);
    applyWorldSpaceSlabUvs(topGeo, wxCenter, wzCenter, tileSpec.tileW, tileSpec.tileH);
    const topMesh = new THREE.Mesh(topGeo, topMat);
    topMesh.receiveShadow = usePbr;
    zoneGrp.add(topMesh);
  } else {
    const isSolidBase =
      (slab.kind === 'PLATFORM' && slab.supportStyle !== 'SUPPORTS' && slab.supportStyle !== 'FLOATING' && topY < 112) ||
      (slab.supportStyle === 'SOLID' && topY <= 112);
    const slabThick = isSolidBase ? Math.max(6, topY) : Math.min(FREE_SLAB_THICK, Math.max(6, topY));

    const bodyGeo = f.trackGeo(
      new THREE.ExtrudeGeometry(shape, { depth: Math.max(1, slabThick - 0.3), bevelEnabled: false })
    );
    bodyGeo.rotateX(-Math.PI / 2);
    bodyGeo.translate(0, topY - slabThick, 0);
    const bodyMesh = new THREE.Mesh(bodyGeo, sideMat);
    bodyMesh.receiveShadow = usePbr;
    zoneGrp.add(bodyMesh);

    const topGeo = f.trackGeo(new THREE.ShapeGeometry(shape));
    topGeo.rotateX(-Math.PI / 2);
    applyWorldSpaceSlabUvs(topGeo, wxCenter, wzCenter, tileSpec.tileW, tileSpec.tileH);
    topGeo.translate(0, topY, 0);
    const topMesh = new THREE.Mesh(topGeo, topMat);
    topMesh.receiveShadow = usePbr;
    zoneGrp.add(topMesh);

    // Fixed soffit orientation: rotateX(-PI/2) + DoubleSide avoids north-south Z-mirroring
    const soffitGeo = f.trackGeo(new THREE.ShapeGeometry(shape));
    soffitGeo.rotateX(-Math.PI / 2);
    soffitGeo.translate(0, topY - slabThick - 0.3, 0);
    zoneGrp.add(new THREE.Mesh(soffitGeo, soffitMat));

    addContourPerimeterLip({
      zoneGrp,
      f,
      ring: slab.contour,
      centerX: bounds.centerX,
      centerY: bounds.centerY,
      lipY: topY - 2.1,
      lipH: 3.8,
      lipT: 4.5,
      mat: trimMat,
    });
    for (const h of slab.holes ?? []) {
      addContourPerimeterLip({
        zoneGrp,
        f,
        ring: h,
        centerX: bounds.centerX,
        centerY: bounds.centerY,
        lipY: topY - 2.1,
        lipH: 3.8,
        lipT: 4,
        mat: trimMat,
      });
    }

    const wantsSupports =
      slab.supportStyle === 'SUPPORTS' ||
      (slab.supportStyle === 'AUTO' && slab.kind === 'UPPER' && topY >= 112);
    if (wantsSupports && topY >= 48) {
      const colH = topY - slabThick;
      const pts = sampleInteriorColumnPoints(slab.contour, slab.holes, 18);
      for (const [cxCanon, cyCanon] of pts) {
        const cx = cxCanon - bounds.centerX;
        const cz = cyCanon - bounds.centerY;
        zoneGrp.add(f.cyl(5.5, 6.5, colH, 10, sideMat, cx, colH * 0.5, cz));
        zoneGrp.add(f.cyl(8, 8.5, 6, 10, trimMat, cx, 3, cz));
        zoneGrp.add(f.cyl(7.5, 7, 5, 10, trimMat, cx, colH - 2.5, cz));
      }
    }
  }

  const disposeRail = addSlabPerimeterRailing({
    slab,
    zoneGrp,
    centerX: bounds.centerX,
    centerY: bounds.centerY,
    usePbr,
    trimHex: trimColor,
  });

  return {
    group: zoneGrp,
    dispose: () => {
      disposeRail?.();
      unbindTex();
      f.dispose();
    },
  };
}

/** Legacy `RoomElevationZone` wrapper preserved for tests & backward-compatible callers. */
export function buildFreeFloorSlabGroup3D(
  z: RoomElevationZone,
  usePbr: boolean,
  activeMaterials: { floor?: string; wall?: string; trim?: string } | undefined,
  defaultFloorSwatchId?: string | null
): BuiltEntity3D {
  const contour =
    z.contour && z.contour.length >= 4
      ? z.contour
      : rectToContour(z.x - z.w * 0.5, z.y - z.d * 0.5, z.x + z.w * 0.5, z.y + z.d * 0.5);
  const elev = Math.round(z.elevation);
  const slab: FloorSlab = {
    id: z.id,
    label: z.label,
    story: elev >= 240 ? '3F' : elev >= 112 ? '2F' : Math.abs(elev) <= 4 ? '1F' : 'CUSTOM',
    kind: elev < -4 ? 'SUNKEN' : Math.abs(elev) <= 4 ? 'GROUND' : z.isFreeFloor ? 'UPPER' : 'PLATFORM',
    elevationY: elev,
    contour,
    supportStyle: z.supportStyle ?? (elev >= 112 ? 'SUPPORTS' : 'AUTO'),
    railingMode: z.hasRailing ? 'AUTO' : 'NONE',
    hasSteps: z.hasSteps,
    materialStyle: z.materialStyle,
    floorMaterialId: z.floorMaterialId,
  };
  const built = buildFloorSlabGroup3D(slab, { usePbr, activeMaterials, defaultFloorSwatchId });
  built.group.userData.isFreeFloor = true;
  return built;
}
