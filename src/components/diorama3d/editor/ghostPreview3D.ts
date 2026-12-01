import * as THREE from 'three';
import { COUNTER_BAR_SEAT_SPACING } from '../../../engine/counterBarLogic';
import { getStaircaseStyleSpec } from '../../../utils/editor/stairPlacementSolver';
import { canonToWorld3D, TABLE_3D_TOP_Y } from '../world1CameraMath';
import type { TableCapacity } from '../../../types/game';
import type {
  PlaceablePropKind,
  StaircaseStyleId,
  WallOpeningKind,
} from '../../../utils/roomCustomizationTypes';

export interface EditorGhostPreviewOptions {
  visible: boolean;
  x: number;
  y: number;
  elevationY: number;
  w: number;
  d: number;
  valid: boolean;
  rotation?: number;
  kind?: 'TABLE' | 'PROP' | 'DECK' | 'WING' | 'RING' | 'WALL' | 'CELL' | 'OPENING' | 'STAIR';
  tableCapacity?: TableCapacity;
  isCounterBar?: boolean;
  propKind?: PlaceablePropKind;
  openingKind?: WallOpeningKind;
  stairStyleId?: StaircaseStyleId;
  deckElevation?: number;
  deckHasSteps?: boolean;
  deckHasRailing?: boolean;
  plumbBaseY?: number;
  tintHex?: string;
}

export interface EditorGhostPreview3DHandle {
  group: THREE.Group;
  update: (opts: EditorGhostPreviewOptions, elapsedSec?: number) => void;
  dispose: () => void;
}

/**
 * Calm, translucent Three.js 3D silhouette ghost preview for Tables (2p/4p/6p + unified
 * multi-stool COUNTER_BAR), Props, Platforms / Sunken Pits, Walls, Openings, Stairs,
 * Fence posts, and 64x64 Floor Sculpt cells.
 */
export function createEditorGhostPreview3D(): EditorGhostPreview3DHandle {
  const group = new THREE.Group();
  group.name = 'editor_ghost_preview_3d';
  group.visible = false;

  const contentGroup = new THREE.Group();
  group.add(contentGroup);

  const fillMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#34D399'),
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const solidMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#6EE7B7'),
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  const edgeMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#D1FAE5'),
    transparent: true,
    opacity: 0.78,
  });

  const plumbGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -1, 0),
  ]);
  const plumbMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#FEF08A'),
    transparent: true,
    opacity: 0.48,
  });
  const plumbLine = new THREE.Line(plumbGeo, plumbMat);
  plumbLine.visible = false;
  group.add(plumbLine);

  let activeGeos: THREE.BufferGeometry[] = [];
  let lastBuildKey = '';

  const clearContent = () => {
    contentGroup.clear();
    activeGeos.forEach((g) => g.dispose());
    activeGeos = [];
  };

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    activeGeos.push(g);
    return g;
  };

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    useSolid = false,
    withEdges = false
  ) => {
    const geo = track(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, useSolid ? solidMat : fillMat);
    mesh.position.set(x, y, z);
    contentGroup.add(mesh);
    if (withEdges) {
      const eGeo = track(new THREE.EdgesGeometry(geo));
      const lines = new THREE.LineSegments(eGeo, edgeMat);
      lines.position.set(x, y, z);
      contentGroup.add(lines);
    }
  };

  const addCyl = (
    rt: number,
    rb: number,
    h: number,
    x: number,
    y: number,
    z: number,
    useSolid = false
  ) => {
    const geo = track(new THREE.CylinderGeometry(rt, rb, h, 12));
    const mesh = new THREE.Mesh(geo, useSolid ? solidMat : fillMat);
    mesh.position.set(x, y, z);
    contentGroup.add(mesh);
  };

  const addSphere = (r: number, x: number, y: number, z: number, useSolid = false) => {
    const geo = track(new THREE.SphereGeometry(r, 10, 8));
    const mesh = new THREE.Mesh(geo, useSolid ? solidMat : fillMat);
    mesh.position.set(x, y, z);
    contentGroup.add(mesh);
  };

  const rebuildSilhouette = (opts: EditorGhostPreviewOptions) => {
    clearContent();
    const kind = opts.kind ?? 'RING';
    const w = Math.max(24, opts.w);
    const d = Math.max(24, opts.d);

    if (kind === 'TABLE') {
      const cap = opts.tableCapacity ?? 2;
      const isBar = Boolean(opts.isCounterBar || cap === 8);
      if (isBar) {
        const seatCount = Math.max(4, Math.min(8, cap === 8 ? 8 : 6));
        const spacing = COUNTER_BAR_SEAT_SPACING;
        const barW = seatCount * spacing + 36;
        addBox(barW + 16, 2.5, 92, 0, 1.5, -4, false, true);
        addBox(barW - 8, TABLE_3D_TOP_Y - 6, 40, 0, (TABLE_3D_TOP_Y - 6) * 0.5, -24, false, false);
        addBox(barW, 9, 46, 0, TABLE_3D_TOP_Y - 2, -24, true, true);
        const startX = -((seatCount - 1) * spacing) * 0.5;
        for (let i = 0; i < seatCount; i++) {
          const sx = startX + i * spacing;
          addCyl(13, 13, 6, sx, 26, 18, true);
          addCyl(3.5, 5, 24, sx, 12, 18, false);
        }
        return;
      }
      const tw = cap >= 6 ? 116 : cap === 4 ? 96 : 78;
      const th = cap >= 6 ? 132 : cap === 4 ? 92 : 66;
      addBox(tw + 72, 2.5, th + 24, 0, 1.5, 0, false, true);
      addBox(tw, 9, th, 0, TABLE_3D_TOP_Y - 2, 0, true, true);
      addCyl(8, 12, TABLE_3D_TOP_Y - 6, 0, (TABLE_3D_TOP_Y - 6) * 0.5, 0, false);

      const rows = cap >= 6 ? [-40, 0, 40] : cap === 4 ? [-24, 24] : [0];
      for (const rz of rows) {
        addBox(28, 22, 28, -tw * 0.5 - 24, 15, rz, true, false);
        addBox(8, 34, 28, -tw * 0.5 - 36, 30, rz, false, false);
        addBox(28, 22, 28, tw * 0.5 + 24, 15, rz, true, false);
        addBox(8, 34, 28, tw * 0.5 + 36, 30, rz, false, false);
      }
      return;
    }

    if (kind === 'PROP') {
      const pk = opts.propKind ?? 'PLANTER';
      addBox(w + 8, 2, d + 8, 0, 1.5, 0, false, true);
      if (pk === 'PLANTER') {
        addCyl(22, 17, 34, 0, 17, 0, true);
        addSphere(26, 0, 58, 0, false);
        addSphere(18, 12, 72, -6, true);
      } else if (pk === 'AQUARIUM_TANK') {
        addBox(134, 20, 76, 0, 10, 0, true, false);
        addBox(128, 84, 70, 0, 62, 0, false, true);
      } else if (pk === 'RUG') {
        addBox(180, 4, 114, 0, 3, 0, true, true);
      } else if (pk === 'PARTITION') {
        addBox(132, 96, 18, 0, 48, 0, true, true);
      } else if (pk === 'LAMP_POST') {
        addCyl(14, 18, 12, 0, 6, 0, true);
        addCyl(5, 7, 134, 0, 76, 0, true);
        addSphere(16, 0, 150, 0, false);
      } else if (pk === 'LOUNGE_SOFA') {
        addBox(124, 26, 56, 0, 13, 0, true, true);
        addBox(122, 34, 16, 0, 38, -20, false, false);
      }
      return;
    }

    if (kind === 'CELL') {
      addBox(w - 4, 8, d - 4, 0, 4.5, 0, false, true);
      if (!opts.valid) {
        const crossGeo = track(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-w * 0.42, 9.5, -d * 0.42),
            new THREE.Vector3(w * 0.42, 9.5, d * 0.42),
            new THREE.Vector3(-w * 0.42, 9.5, d * 0.42),
            new THREE.Vector3(w * 0.42, 9.5, -d * 0.42),
          ])
        );
        contentGroup.add(new THREE.LineSegments(crossGeo, edgeMat));
      }
      return;
    }

    if (kind === 'OPENING') {
      const oh = Math.max(64, opts.deckElevation ?? (opts.openingKind === 'WINDOW' ? 128 : 180));
      addBox(w, oh, d + 10, 0, oh * 0.5, 0, false, true);
      addBox(8, oh + 4, d + 14, -w * 0.5 + 4, oh * 0.5, 0, true, false);
      addBox(8, oh + 4, d + 14, w * 0.5 - 4, oh * 0.5, 0, true, false);
      addBox(w + 10, 8, d + 14, 0, oh + 2, 0, true, false);
      if (opts.openingKind === 'WINDOW') {
        addBox(w + 14, 8, d + 18, 0, -2, 0, true, false);
        addBox(4, oh - 8, 6, 0, oh * 0.5, 0, true, false);
        addBox(w - 8, 4, 6, 0, oh * 0.52, 0, true, false);
      }
      return;
    }

    if (kind === 'STAIR') {
      const spec = getStaircaseStyleSpec(opts.stairStyleId);
      const rise = Math.max(24, opts.deckElevation ?? 128);
      const steps = Math.max(3, Math.min(14, Math.round(rise / 18)));
      const stepH = rise / steps;
      const stepD = d / steps;
      const isGlass = spec.motif === 'GLASS_CANTILEVER';
      for (let i = 0; i < steps; i++) {
        const sy = (i + 1) * stepH;
        const sz = d * 0.5 - (i + 0.5) * stepD;
        addBox(w, isGlass ? 6 : Math.min(stepH + 4, sy), stepD + 1, 0, sy - stepH * 0.5, sz, i === steps - 1, i === 0);
      }
      addBox(5, 36, 5, -w * 0.5 + 4, 18, d * 0.5 - 4, true, false);
      addBox(5, 36, 5, w * 0.5 - 4, 18, d * 0.5 - 4, true, false);
      addBox(5, 36, 5, -w * 0.5 + 4, rise + 18, -d * 0.5 + 4, true, false);
      addBox(5, 36, 5, w * 0.5 - 4, rise + 18, -d * 0.5 + 4, true, false);
      return;
    }

    if (kind === 'WALL') {
      const wallH = Math.max(120, opts.deckElevation ?? 360);
      addBox(w, wallH, d, 0, wallH * 0.5, 0, false, true);
      addBox(w + 6, 18, d + 4, 0, wallH + 9, 0, true, false);
      return;
    }

    if (kind === 'DECK' || kind === 'WING') {
      const elev = opts.deckElevation ?? 24;
      if (elev < 0) {
        const pitDepth = Math.abs(elev);
        const rim = 10;
        addBox(w, 4, d, 0, elev + 2, 0, false, true);
        addBox(w + rim * 2, pitDepth, rim, 0, elev * 0.5, -d * 0.5 - rim * 0.5, true, false);
        addBox(w + rim * 2, pitDepth, rim, 0, elev * 0.5, d * 0.5 + rim * 0.5, true, false);
        addBox(rim, pitDepth, d, -w * 0.5 - rim * 0.5, elev * 0.5, 0, true, false);
        addBox(rim, pitDepth, d, w * 0.5 + rim * 0.5, elev * 0.5, 0, true, false);
        return;
      }
      const h = Math.max(12, elev);
      if (h > 112) {
        addBox(w, 14, d, 0, h - 7, 0, true, true);
        const ix = Math.max(14, Math.min(22, w * 0.14));
        const iz = Math.max(14, Math.min(22, d * 0.14));
        for (const cx of [-w * 0.5 + ix, w * 0.5 - ix]) {
          for (const cz of [-d * 0.5 + iz, d * 0.5 - iz]) {
            addCyl(7, 7.5, h - 14, cx, (h - 14) * 0.5, cz, false);
          }
        }
      } else {
        addBox(w, h, d, 0, h * 0.5, 0, false, true);
        addBox(w + 4, 4, d + 4, 0, h + 1.5, 0, true, false);
      }
      if (opts.deckHasSteps && elev > 0) {
        const stepW = Math.min(110, w * 0.45);
        for (let s = 0; s < 3; s++) {
          const sh = h * ((3 - s) / 3.4);
          addBox(stepW, Math.min(sh, 14), 16, 0, sh - 7, d * 0.5 + 8 + s * 16, true, false);
        }
      }
      if (opts.deckHasRailing && elev > 0) {
        const ry = h + 34;
        addBox(w - 8, 4, 5, 0, ry, -d * 0.5 + 4, true, false);
        addBox(5, 4, d - 8, -w * 0.5 + 4, ry, 0, true, false);
        addBox(5, 4, d - 8, w * 0.5 - 4, ry, 0, true, false);
      }
      return;
    }

    // RING (Fence post start marker): upright post + finial + horizontal rail stub
    addBox(w + 4, 2, d + 4, 0, 1.5, 0, false, true);
    addBox(12, 46, 12, 0, 23, 0, true, true);
    addSphere(6.5, 0, 50, 0, true);
    addBox(34, 4.5, 5, 17, 36, 0, false, false);
    addBox(34, 4.5, 5, 17, 16, 0, false, false);
  };

  const update = (opts: EditorGhostPreviewOptions, elapsedSec = 0) => {
    group.visible = opts.visible;
    if (!opts.visible) return;

    const kind = opts.kind ?? 'RING';
    const quantW = Math.round(opts.w / 4) * 4;
    const quantD = Math.round(opts.d / 4) * 4;
    const key = `${kind}|${opts.valid ? 1 : 0}|${opts.tintHex ?? ''}|${quantW}|${quantD}|${opts.tableCapacity ?? ''}|${opts.isCounterBar ? 1 : 0}|${opts.propKind ?? ''}|${opts.openingKind ?? ''}|${opts.stairStyleId ?? ''}|${opts.deckElevation ?? ''}|${opts.deckHasSteps ? 1 : 0}|${opts.deckHasRailing ? 1 : 0}`;
    if (key !== lastBuildKey) {
      lastBuildKey = key;
      rebuildSilhouette(opts);
    }

    const [wx, , wz] = canonToWorld3D(opts.x, opts.y, 0);
    const pulse = 1 + Math.sin(elapsedSec * 4.5) * 0.01;
    group.position.set(wx, opts.elevationY + 0.5, wz);
    group.rotation.y = opts.rotation ?? 0;
    contentGroup.scale.set(pulse, 1, pulse);

    const dropToY = opts.plumbBaseY ?? 0;
    const dropDist = opts.elevationY - dropToY;
    if (dropDist > 12) {
      const pAttr = plumbGeo.getAttribute('position') as THREE.BufferAttribute;
      pAttr.setXYZ(0, 0, 0, 0);
      pAttr.setXYZ(1, 0, -dropDist, 0);
      pAttr.needsUpdate = true;
      plumbLine.visible = true;
    } else {
      plumbLine.visible = false;
    }

    if (!opts.valid) {
      fillMat.color.set('#FB7185');
      solidMat.color.set('#FDA4AF');
      edgeMat.color.set('#FFE4E6');
    } else if (opts.tintHex) {
      fillMat.color.set(opts.tintHex);
      solidMat.color.set(opts.tintHex);
      edgeMat.color.set('#FEF3C7');
    } else {
      fillMat.color.set('#34D399');
      solidMat.color.set('#6EE7B7');
      edgeMat.color.set('#D1FAE5');
    }
  };

  const dispose = () => {
    clearContent();
    plumbGeo.dispose();
    plumbMat.dispose();
    fillMat.dispose();
    solidMat.dispose();
    edgeMat.dispose();
  };

  return { group, update, dispose };
}
