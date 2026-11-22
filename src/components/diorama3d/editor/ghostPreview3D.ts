import * as THREE from 'three';
import { canonToWorld3D } from '../world1CameraMath';

export interface EditorGhostPreviewOptions {
  visible: boolean;
  x: number;
  y: number;
  elevationY: number;
  w: number;
  d: number;
  valid: boolean;
  rotation?: number;
}

export interface EditorGhostPreview3DHandle {
  group: THREE.Group;
  update: (opts: EditorGhostPreviewOptions) => void;
  dispose: () => void;
}

/**
 * Live translucent Three.js ghost preview box + rim border glowing emerald when placement
 * is clear and coral-red when blocked by boundaries or obstacles.
 */
export function createEditorGhostPreview3D(): EditorGhostPreview3DHandle {
  const group = new THREE.Group();
  group.name = 'editor_ghost_preview_3d';
  group.visible = false;

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const fillMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#34D399'),
    transparent: true,
    opacity: 0.28,
    depthTest: true,
    depthWrite: false,
  });
  const fillMesh = new THREE.Mesh(boxGeo, fillMat);

  const edgeGeo = new THREE.EdgesGeometry(boxGeo);
  const edgeMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#6EE7B7'),
    transparent: true,
    opacity: 0.9,
  });
  const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);

  group.add(fillMesh, edgeLines);

  const update = (opts: EditorGhostPreviewOptions) => {
    group.visible = opts.visible;
    if (!opts.visible) return;

    const [wx, , wz] = canonToWorld3D(opts.x, opts.y, 0);
    const w = Math.max(24, opts.w);
    const d = Math.max(24, opts.d);
    const h = 10;

    group.position.set(wx, opts.elevationY + h * 0.5 + 1.5, wz);
    group.rotation.y = opts.rotation ?? 0;
    group.scale.set(w, h, d);

    fillMat.color.set(opts.valid ? '#34D399' : '#FB7185');
    edgeMat.color.set(opts.valid ? '#6EE7B7' : '#FDA4AF');
  };

  const dispose = () => {
    boxGeo.dispose();
    edgeGeo.dispose();
    fillMat.dispose();
    edgeMat.dispose();
  };

  return { group, update, dispose };
}
