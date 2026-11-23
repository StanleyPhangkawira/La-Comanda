import * as THREE from 'three';
import { canonToWorld3D, TABLE_3D_TOP_Y } from '../world1CameraMath';
import type { TableCapacity } from '../../../types/game';
import type { PlaceablePropKind, TableSeatingStyle } from '../../../utils/roomCustomizationTypes';

export interface EditorGhostPreviewOptions {
  visible: boolean;
  x: number;
  y: number;
  elevationY: number;
  w: number;
  d: number;
  valid: boolean;
  rotation?: number;
  kind?: 'TABLE' | 'PROP' | 'DECK' | 'WING' | 'RING' | 'WALL';
  tableCapacity?: TableCapacity;
  tableSeatingStyle?: TableSeatingStyle;
  propKind?: PlaceablePropKind;
  deckElevation?: number;
  deckHasSteps?: boolean;
  deckHasRailing?: boolean;
  tintHex?: string;
}

export interface EditorGhostPreview3DHandle {
  group: THREE.Group;
  update: (opts: EditorGhostPreviewOptions, elapsedSec?: number) => void;
  dispose: () => void;
}

/**
 * Live translucent Three.js 3D silhouette ghost preview for Tables (2p/4p/6p/Booth/Barista),
 * Props (Planter, Aquarium, Rug, Partition, Lamp, Sofa), Raised Decks (with steps & railings),
 * and Wings. Glows emerald when valid and coral when blocked.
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
    opacity: 0.3,
    depthWrite: false,
  });
  const solidMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#6EE7B7'),
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const edgeMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#A7F3D0'),
    transparent: true,
    opacity: 0.92,
  });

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
      const tw = cap >= 6 ? 116 : cap === 4 ? 96 : 78;
      const th = cap >= 6 ? 132 : cap === 4 ? 92 : 66;
      // Footprint pad
      addBox(tw + 72, 2.5, th + 24, 0, 1.5, 0, false, true);
      // Tabletop & pedestal
      addBox(tw, 9, th, 0, TABLE_3D_TOP_Y - 2, 0, true, true);
      addCyl(8, 12, TABLE_3D_TOP_Y - 6, 0, (TABLE_3D_TOP_Y - 6) * 0.5, 0, false);

      if (opts.tableSeatingStyle === 'LOUNGE_BOOTH') {
        addBox(24, 42, th + 12, -tw * 0.5 - 24, 21, 0, true, false);
        addBox(24, 42, th + 12, tw * 0.5 + 24, 21, 0, true, false);
      } else {
        const rows = cap >= 6 ? [-40, 0, 40] : cap === 4 ? [-24, 24] : [0];
        for (const rz of rows) {
          addBox(28, 22, 28, -tw * 0.5 - 24, 15, rz, true, false);
          addBox(8, 34, 28, -tw * 0.5 - 36, 30, rz, false, false);
          addBox(28, 22, 28, tw * 0.5 + 24, 15, rz, true, false);
          addBox(8, 34, 28, tw * 0.5 + 36, 30, rz, false, false);
        }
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

    if (kind === 'WALL' || (kind === 'DECK' && opts.tintHex === '#F59E0B')) {
      const wallH = Math.max(120, opts.deckElevation ?? 360);
      addBox(w, wallH, d, 0, wallH * 0.5, 0, false, true);
      addBox(w + 6, 18, d + 4, 0, wallH + 9, 0, true, false);
      return;
    }

    if (kind === 'DECK' || kind === 'WING') {
      const elev = opts.deckElevation ?? 24;
      const h = Math.max(8, Math.abs(elev));
      addBox(w, h, d, 0, h * 0.5, 0, false, true);
      addBox(w + 4, 4, d + 4, 0, h + 1.5, 0, true, false);
      if (opts.deckHasSteps && elev > 0) {
        const stepW = Math.min(110, w * 0.45);
        for (let s = 0; s < 3; s++) {
          const sh = h * ((3 - s) / 3.4);
          addBox(stepW, sh, 16, 0, sh * 0.5, d * 0.5 + 8 + s * 16, true, false);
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

    // Default clean floor ring pad
    addBox(w, 6, d, 0, 3.5, 0, false, true);
  };

  const update = (opts: EditorGhostPreviewOptions, elapsedSec = 0) => {
    group.visible = opts.visible;
    if (!opts.visible) return;

    const kind = opts.kind ?? 'RING';
    const quantW = Math.round(opts.w / 4) * 4;
    const quantD = Math.round(opts.d / 4) * 4;
    const key = `${kind}|${opts.tintHex ?? ''}|${quantW}|${quantD}|${opts.tableCapacity ?? ''}|${opts.tableSeatingStyle ?? ''}|${opts.propKind ?? ''}|${opts.deckElevation ?? ''}|${opts.deckHasSteps ? 1 : 0}|${opts.deckHasRailing ? 1 : 0}`;
    if (key !== lastBuildKey) {
      lastBuildKey = key;
      rebuildSilhouette(opts);
    }

    const [wx, , wz] = canonToWorld3D(opts.x, opts.y, 0);
    const pulse = 1 + Math.sin(elapsedSec * 5.2) * 0.014;
    group.position.set(wx, opts.elevationY + 0.5, wz);
    group.rotation.y = opts.rotation ?? 0;
    group.scale.set(pulse, 1, pulse);

    fillMat.color.set(opts.valid ? '#34D399' : '#FB7185');
    solidMat.color.set(opts.valid ? '#6EE7B7' : '#FDA4AF');
    edgeMat.color.set(opts.valid ? '#D1FAE5' : '#FFE4E6');
  };

  const dispose = () => {
    clearContent();
    fillMat.dispose();
    solidMat.dispose();
    edgeMat.dispose();
  };

  return { group, update, dispose };
}
