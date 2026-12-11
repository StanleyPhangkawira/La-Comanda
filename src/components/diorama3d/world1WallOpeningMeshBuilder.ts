import * as THREE from 'three';
import type { RoomWallOpening, RoomWallPanel } from '../../utils/roomCustomizationTypes';
import { splitEdgeInterval } from '../../engine/topology/floorZoneGraphBuilder';
import { resolveAdaptiveOpeningDesign } from '../../utils/editor/wallOpeningSolver';
import { computeWallTileRepeatX } from './wallTileTextureCache';

export interface PiercedWallBody3D {
  group: THREE.Group;
  dispose: () => void;
}

const WALL_TILE_WORLD_W = 280;

function createTiledWallSegmentGeo(
  segW: number,
  segH: number,
  segT: number,
  localCenterX: number,
  localBottomY: number,
  panelLen: number,
  panelH: number
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(segW, segH, segT);
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const norm = geo.getAttribute('normal') as THREE.BufferAttribute;
  const repeatX = computeWallTileRepeatX(panelLen);
  // Note: `bodyMat.map.offset.x` already applies `uvOffsetX`, so vertex UVs stay purely panel-local
  const uStart =
    (localCenterX - segW * 0.5 + panelLen * 0.5) /
    WALL_TILE_WORLD_W /
    Math.max(0.001, repeatX);
  const uSpan = segW / WALL_TILE_WORLD_W / Math.max(0.001, repeatX);
  const capUSpan = segT / WALL_TILE_WORLD_W / Math.max(0.001, repeatX);
  const vStart = localBottomY / Math.max(1, panelH);
  const vSpan = segH / Math.max(1, panelH);

  for (let i = 0; i < uv.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const vLocal = py / Math.max(1, segH) + 0.5;
    if (Math.abs(norm.getX(i)) > 0.5) {
      const zLocal = pz / Math.max(1, segT) + 0.5;
      uv.setXY(i, uStart + zLocal * capUSpan, vStart + vLocal * vSpan);
    } else {
      const uLocal = px / Math.max(1, segW) + 0.5;
      uv.setXY(i, uStart + uLocal * uSpan, vStart + vLocal * vSpan);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Builds a true pierced 3D architectural wall body for a `RoomWallPanel` with `>= 1` resolved
 * openings (`WINDOW`, `ARCHWAY`, `DOOR`, `PASS_WINDOW`).
 */
export function buildPiercedWallBody3D(params: {
  panel: RoomWallPanel;
  openings: readonly RoomWallOpening[];
  bodyMat: THREE.Material;
  trimMat: THREE.Material;
  uvOffsetX: number;
  usePbr: boolean;
}): PiercedWallBody3D {
  const { panel, openings, bodyMat, trimMat, usePbr } = params;
  const group = new THREE.Group();
  group.name = `pierced_wall_body_${panel.id}`;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const makeSolidMat = (hex: string, roughness = 0.58, metalness = 0.14) => {
    const m = usePbr
      ? new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness, metalness })
      : new THREE.MeshBasicMaterial({ color: new THREE.Color(hex) });
    mats.push(m);
    return m;
  };

  const len = Math.max(1, panel.length);
  const h = Math.max(1, panel.height);
  const t = Math.max(4, panel.thickness);
  const halfLen = len * 0.5;

  const addBodySeg = (segW: number, segH: number, cx: number, bottomY: number) => {
    if (segW < 2 || segH < 2) return;
    const geo = trackGeo(createTiledWallSegmentGeo(segW, segH, t, cx, bottomY, len, h));
    const mesh = new THREE.Mesh(geo, bodyMat);
    mesh.position.set(cx, bottomY + segH * 0.5, 0);
    mesh.castShadow = usePbr;
    mesh.receiveShadow = usePbr;
    mesh.userData.isWallPanelBody = true;
    mesh.userData.wallPanelId = panel.id;
    group.add(mesh);
  };

  const gaps = openings.map((op) => ({
    a: op.offsetAlong - op.width * 0.5,
    b: op.offsetAlong + op.width * 0.5,
  }));
  for (const [s0, s1] of splitEdgeInterval(-halfLen, halfLen, gaps)) {
    addBodySeg(s1 - s0, h, (s0 + s1) * 0.5, 0);
  }

  let glassMat: THREE.Material | null = null;
  const getGlassMat = () => {
    if (!glassMat) {
      glassMat = usePbr
        ? new THREE.MeshStandardMaterial({
            color: new THREE.Color('#E0F7FA'),
            roughness: 0.12,
            metalness: 0.1,
            transparent: true,
            opacity: 0.36,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        : new THREE.MeshBasicMaterial({
            color: new THREE.Color('#E0F7FA'),
            transparent: true,
            opacity: 0.36,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
      mats.push(glassMat);
    }
    return glassMat;
  };

  const hitPlaneMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  mats.push(hitPlaneMat);

  for (const op of openings) {
    const cx = op.offsetAlong;
    const ow = op.width;
    const oh = op.height;
    const sillY = op.sillY;
    const topY = sillY + oh;

    if (sillY > 2) addBodySeg(ow, sillY, cx, 0);
    if (h - topY > 2) addBodySeg(ow, h - topY, cx, topY);
    if (op.id.startsWith('auto_win_') || op.id.startsWith('auto_arch_')) {
      continue;
    }

    const opGrp = new THREE.Group();
    opGrp.name = `wall_opening_3d_${panel.id}__${op.id}`;
    opGrp.userData.wallPanelId = panel.id;
    opGrp.userData.wallOpeningId = op.id;
    opGrp.userData.wallOpeningKind = op.kind;
    group.add(opGrp);

    const addOpBox = (
      w: number,
      bh: number,
      d: number,
      x: number,
      y: number,
      z = 0,
      matOverride?: THREE.Material
    ) => {
      const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, bh, d)), matOverride ?? trimMat);
      mesh.position.set(x, y, z);
      opGrp.add(mesh);
      return mesh;
    };

    if (!op.autoGenerated) {
      const hitMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(ow + 8, oh + 8)), hitPlaneMat);
      hitMesh.position.set(cx, sillY + oh * 0.5, 0);
      hitMesh.userData.isClickHitbox = true;
      hitMesh.userData.skipEditorOutline = true;
      opGrp.add(hitMesh);
    }

    const opTrimMat = op.frameColor ? makeSolidMat(op.frameColor) : trimMat;
    const design = resolveAdaptiveOpeningDesign(op);
    const jambT = 6.5;
    const casingD = t + 6;
    const isPortholeWin = op.kind === 'WINDOW' && op.windowStyle === 'porthole';
    if (!isPortholeWin) {
      addOpBox(jambT, oh + 4, casingD, cx - ow * 0.5 + jambT * 0.5, sillY + oh * 0.5, 0, opTrimMat);
      addOpBox(jambT, oh + 4, casingD, cx + ow * 0.5 - jambT * 0.5, sillY + oh * 0.5, 0, opTrimMat);
      addOpBox(ow + 10, 8, casingD + 3, cx, topY + 3, 0, opTrimMat);
    }

    if (op.kind === 'ARCHWAY') {
      const bayW = ow / design.bayCount;
      for (let b = 0; b < design.bayCount; b++) {
        const bx = cx - ow * 0.5 + (b + 0.5) * bayW;
        const haunch = Math.min(22, bayW * 0.24);
        addOpBox(haunch, haunch * 0.72, t + 4, bx - bayW * 0.5 + haunch * 0.5, topY - haunch * 0.36, 0, opTrimMat);
        addOpBox(haunch, haunch * 0.72, t + 4, bx + bayW * 0.5 - haunch * 0.5, topY - haunch * 0.36, 0, opTrimMat);
        addOpBox(13, 15, casingD + 5, bx, topY + 4.5, 0, opTrimMat);
        if (b < design.bayCount - 1) {
          const colX = cx - ow * 0.5 + (b + 1) * bayW;
          addOpBox(10, oh - 8, casingD - 1, colX, sillY + oh * 0.5, 0, opTrimMat);
          addOpBox(16, 10, casingD + 4, colX, sillY + 5, 0, opTrimMat);
          addOpBox(16, 10, casingD + 4, colX, topY - 6, 0, opTrimMat);
        }
      }
      if (design.hasPilasters) {
        for (const dir of [-1, 1] as const) {
          const px = cx + dir * (ow * 0.5 + 3);
          addOpBox(12, 12, casingD + 5, px, sillY + 6, 0, opTrimMat);
          addOpBox(13, 10, casingD + 5, px, topY - 4, 0, opTrimMat);
        }
      }
    } else if (op.kind === 'WINDOW') {
      const wStyle = op.windowStyle ?? 'café';

      if (wStyle === 'porthole') {
        const r = Math.max(22, Math.min(ow, oh) * 0.44);
        const cy = sillY + oh * 0.5;
        const brassMat = makeSolidMat(op.frameColor ?? '#D4A548', 0.34, 0.7);
        const hullMat = makeSolidMat('#3A261B', 0.68, 0.1);
        const outerHousing = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(r + 10, r + 10, casingD + 2, 28, 1, true)),
          hullMat
        );
        outerHousing.rotation.x = Math.PI / 2;
        outerHousing.position.set(cx, cy, 0);
        opGrp.add(outerHousing);
        for (const zSide of [-1, 1] as const) {
          const bezel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r + 2, 7.5, 10, 28)), brassMat);
          bezel.position.set(cx, cy, zSide * (t * 0.5 + 2));
          opGrp.add(bezel);
        }
        const roundGlass = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(r - 2, 26)), getGlassMat());
        roundGlass.position.set(cx, cy, 0);
        roundGlass.userData.skipEditorOutline = true;
        opGrp.add(roundGlass);
        addOpBox(r * 1.9, 5, 6, cx, cy, 0, brassMat);
        addOpBox(5, r * 1.9, 6, cx, cy, 0, brassMat);
      } else {
        addOpBox(ow + 14, 8, casingD + 10, cx, sillY - 1, 0, opTrimMat);
        const paneMat =
          wStyle === 'starry'
            ? (() => {
                const m = usePbr
                  ? new THREE.MeshStandardMaterial({
                      color: new THREE.Color('#1E2952'),
                      roughness: 0.2,
                      metalness: 0.1,
                      transparent: true,
                      opacity: 0.72,
                      side: THREE.DoubleSide,
                      depthWrite: false,
                    })
                  : new THREE.MeshBasicMaterial({
                      color: new THREE.Color('#1E2952'),
                      transparent: true,
                      opacity: 0.72,
                      side: THREE.DoubleSide,
                      depthWrite: false,
                    });
                mats.push(m);
                return m;
              })()
            : getGlassMat();
        const pane = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(Math.max(8, ow - 12), Math.max(8, oh - 10))),
          paneMat
        );
        pane.position.set(cx, sillY + oh * 0.5, 0);
        pane.userData.skipEditorOutline = true;
        opGrp.add(pane);
        if (wStyle === 'arched' || wStyle === 'stained' || wStyle === 'greenhouse') {
          const archR = Math.min(ow * 0.5, 96);
          const arch = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(archR, archR, casingD, 22, 1, false, Math.PI / 2, Math.PI)),
            opTrimMat
          );
          arch.rotation.x = Math.PI / 2;
          arch.rotation.z = 0;
          arch.position.set(cx, topY + 2, 0);
          opGrp.add(arch);
        }

        const bayW = ow / design.bayCount;
        for (let b = 0; b < design.bayCount; b++) {
          const bx = cx - ow * 0.5 + (b + 0.5) * bayW;
          addOpBox(wStyle === 'loft' || wStyle === 'greenhouse' ? 3 : 4, oh - 8, 5, bx, sillY + oh * 0.5, 0, opTrimMat);
          if (wStyle === 'loft' || wStyle === 'greenhouse') {
            addOpBox(2.6, oh - 8, 5, bx - bayW * 0.25, sillY + oh * 0.5, 0, opTrimMat);
            addOpBox(2.6, oh - 8, 5, bx + bayW * 0.25, sillY + oh * 0.5, 0, opTrimMat);
          }
          if (b < design.bayCount - 1) {
            const pierX = cx - ow * 0.5 + (b + 1) * bayW;
            addOpBox(8, oh - 4, casingD, pierX, sillY + oh * 0.5, 0, opTrimMat);
          }
        }

        if (design.hasTransomBar || wStyle === 'loft' || wStyle === 'greenhouse') {
          addOpBox(ow - 8, 4.2, 6, cx, sillY + oh * 0.68, 0, opTrimMat);
          addOpBox(ow - 8, 3.2, 5, cx, sillY + oh * 0.34, 0, opTrimMat);
        } else {
          addOpBox(ow - 8, 3.5, 5, cx, sillY + oh * 0.54, 0, opTrimMat);
        }

        if (wStyle === 'clockwork') {
          const goldMat = makeSolidMat('#EAB308', 0.32, 0.72);
          const r = Math.min(ow, oh) * 0.28;
          const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r, 3.8, 8, 22)), goldMat);
          ring.position.set(cx, sillY + oh * 0.52, 2);
          opGrp.add(ring);
          addOpBox(4, r * 0.78, 5, cx, sillY + oh * 0.52 + r * 0.34, 2.5, goldMat);
          addOpBox(r * 0.65, 4, 5, cx + r * 0.26, sillY + oh * 0.52, 2.5, goldMat);
        } else if (wStyle === 'stained') {
          const roseMat = makeSolidMat('#F43F5E');
          const goldMat = makeSolidMat('#FBBF24');
          const gems = Math.max(2, Math.min(5, Math.round(ow / 44)));
          for (let g = 0; g < gems; g++) {
            const gx = cx - ow * 0.36 + (gems === 1 ? 0 : (g / (gems - 1)) * ow * 0.72);
            const gem = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(16, 16, 4)),
              g % 2 === 0 ? roseMat : goldMat
            );
            gem.rotation.z = Math.PI / 4;
            gem.position.set(gx, sillY + oh * 0.72, 1.5);
            opGrp.add(gem);
          }
        } else if (wStyle === 'starry') {
          const starMat = makeSolidMat('#FDE047');
          const starPts: Array<[number, number]> = [
            [-ow * 0.24, oh * 0.74],
            [ow * 0.2, oh * 0.66],
            [0, oh * 0.36],
          ];
          for (const [sx, sy] of starPts) {
            const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(4.5, 0)), starMat);
            star.position.set(cx + sx, sillY + sy, 2);
            opGrp.add(star);
          }
        }

        const showShutters =
          design.hasShutters ||
          wStyle === 'café' ||
          wStyle === 'arched' ||
          wStyle === 'stained' ||
          wStyle === 'starry';
        if (showShutters && wStyle !== 'loft' && wStyle !== 'greenhouse' && wStyle !== 'clockwork') {
          const shutterMat = makeSolidMat(op.shutterColor ?? '#9E5632');
          for (const dir of [-1, 1] as const) {
            const sx = cx + dir * (ow * 0.5 + 11);
            addOpBox(16, oh - 4, 6, sx, sillY + oh * 0.5, t * 0.5 + 3.5, shutterMat);
          }
        }
      }

      if (!isPortholeWin && design.hasJulietteBalcony) {
        const ironMat = makeSolidMat('#2A1F2D', 0.42, 0.55);
        const railH = 38;
        const railZ = t * 0.5 + 11;
        addOpBox(ow + 10, 4, 4, cx, sillY + railH, railZ, ironMat);
        addOpBox(ow + 10, 3.5, 4, cx, sillY + 4, railZ, ironMat);
        const picketCount = Math.max(4, Math.round(ow / 18));
        for (let p = 0; p <= picketCount; p++) {
          const px = cx - ow * 0.5 + (p / picketCount) * ow;
          addOpBox(2.6, railH, 2.6, px, sillY + railH * 0.5, railZ, ironMat);
        }
      } else if (!isPortholeWin && design.hasFlowerBox) {
        const boxMat = makeSolidMat('#8C4A27', 0.72, 0.04);
        const leafMat = makeSolidMat('#3B8C3F', 0.72, 0.02);
        const bloomMat = makeSolidMat('#F43F5E', 0.65, 0.02);
        const boxZ = t * 0.5 + 11;
        addOpBox(ow - 6, 16, 16, cx, sillY - 4, boxZ, boxMat);
        const tuftCount = Math.max(3, Math.round((ow - 16) / 26));
        for (let fIdx = 0; fIdx < tuftCount; fIdx++) {
          const fx =
            cx -
            (ow * 0.5 - 16) +
            (tuftCount === 1 ? 0 : (fIdx / (tuftCount - 1)) * (ow - 32));
          const leaf = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(8.5, 8, 6)), leafMat);
          leaf.position.set(fx, sillY + 8, boxZ + 1);
          opGrp.add(leaf);
          if (fIdx % 2 === 0) {
            const bud = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(3.4, 6, 6)), bloomMat);
            bud.position.set(fx, sillY + 13, boxZ + 5);
            opGrp.add(bud);
          }
        }
      }
    } else if (op.kind === 'PASS_WINDOW') {
      addOpBox(ow + 18, 10, casingD + 20, cx, sillY - 2, 0, opTrimMat);
    }
  }

  return {
    group,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
