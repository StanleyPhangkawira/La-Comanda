import * as THREE from 'three';
import {
  evaluateAnimTrack,
  KeyframeSample,
} from './people2dKeyframeEval';
import {
  CachedSpriteBundle,
  PAPER_DOLL_VIEWBOX_SIZE,
  ParsedLayerSpec,
} from './people2dSvgLayerSplitter';

const LAYER_Z_STEP = 0.16;
const UPRIGHT_BILLBOARD_Y_SCALE = 1.12;
const _camWorldPos = new THREE.Vector3();
const _sample: KeyframeSample = {
  tx: 0,
  ty: 0,
  rotRad: 0,
  sx: 1,
  sy: 1,
  opacity: 1,
};

interface PaperDollLayerNode {
  spec: ParsedLayerSpec;
  pivotGroup: THREE.Group;
  baseX: number;
  baseY: number;
  baseZ: number;
  mesh: THREE.Mesh | null;
  mat: THREE.MeshBasicMaterial | null;
}

export interface PaperDollActor {
  key: string;
  root: THREE.Group;
  billboardGroup: THREE.Group;
  bodyGroup: THREE.Group;
  shadowMesh: THREE.Mesh | null;
  menuBookGroup?: THREE.Group | null;
  overhangPeekMesh?: THREE.Mesh | null;
  smoothedElevY?: number;
  lastSyncSec?: number;
  requestedKey: string;
  requestedBundle: CachedSpriteBundle | null;
  appliedKey: string;
  appliedBundle: CachedSpriteBundle | null;
  stateStartSec: number;
  layerNodes: PaperDollLayerNode[];
}

export function createPaperDollActor(
  key: string,
  seated: boolean,
  shadowGeo: THREE.PlaneGeometry,
  shadowMat: THREE.MeshBasicMaterial
): PaperDollActor {
  const root = new THREE.Group();
  root.name = `pd_${key}`;

  const billboardGroup = new THREE.Group();
  billboardGroup.name = `pd_bb_${key}`;
  root.add(billboardGroup);

  const bodyGroup = new THREE.Group();
  bodyGroup.name = `pd_body_${key}`;
  billboardGroup.add(bodyGroup);

  let shadowMesh: THREE.Mesh | null = null;
  if (!seated) {
    shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.8;
    root.add(shadowMesh);
  }

  return {
    key,
    root,
    billboardGroup,
    bodyGroup,
    shadowMesh,
    requestedKey: '',
    requestedBundle: null,
    appliedKey: '',
    appliedBundle: null,
    stateStartSec: 0,
    layerNodes: [],
  };
}

function clearActorLayers(actor: PaperDollActor): void {
  actor.layerNodes.forEach((node) => {
    node.mat?.dispose();
  });
  actor.layerNodes = [];
  while (actor.bodyGroup.children.length > 0) {
    actor.bodyGroup.remove(actor.bodyGroup.children[0]);
  }
}

function applyReadyBundle(
  actor: PaperDollActor,
  bundle: CachedSpriteBundle,
  sharedPlaneGeo: THREE.PlaneGeometry,
  elapsedSec: number
): void {
  clearActorLayers(actor);
  actor.appliedKey = bundle.key;
  actor.appliedBundle = bundle;
  actor.stateStartSec = elapsedSec;

  const { parsed, layers } = bundle;
  const bodyPx = parsed.bodyPivotX;
  const bodyPy = -parsed.bodyPivotY;
  actor.bodyGroup.position.set(bodyPx, bodyPy, 0);
  actor.bodyGroup.rotation.set(0, 0, 0);
  actor.bodyGroup.scale.set(1, 1, 1);

  const nodes: PaperDollLayerNode[] = [];

  for (let i = 0; i < layers.length; i++) {
    const { spec, texture } = layers[i];
    const pivotGroup = new THREE.Group();

    const layerPx = spec.pivotX;
    const layerPy = -spec.pivotY;
    const parentNode = spec.parentId >= 0 ? nodes[spec.parentId] : null;
    const parentPx = parentNode ? parentNode.spec.pivotX : bodyPx;
    const parentPy = parentNode ? -parentNode.spec.pivotY : bodyPy;
    const parentZOrder = parentNode ? parentNode.spec.zOrder : 0;

    const baseX = layerPx - parentPx;
    const baseY = layerPy - parentPy;
    const baseZ = (spec.zOrder - parentZOrder) * LAYER_Z_STEP;
    pivotGroup.position.set(baseX, baseY, baseZ);

    let mesh: THREE.Mesh | null = null;
    let mat: THREE.MeshBasicMaterial | null = null;
    if (texture) {
      if (spec.transparentOnly) {
        mat = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          alphaTest: 0.01,
          depthTest: true,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
      } else {
        mat = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: false,
          alphaTest: 0.45,
          depthTest: true,
          depthWrite: true,
          side: THREE.DoubleSide,
        });
      }
      mesh = new THREE.Mesh(sharedPlaneGeo, mat);
      // Plane is centered at SVG (0,0), so offset back from layer's pivot
      mesh.position.set(-layerPx, -layerPy, 0);
      pivotGroup.add(mesh);
    }

    if (parentNode) {
      parentNode.pivotGroup.add(pivotGroup);
    } else {
      actor.bodyGroup.add(pivotGroup);
    }

    nodes.push({
      spec,
      pivotGroup,
      baseX,
      baseY,
      baseZ,
      mesh,
      mat,
    });
  }

  actor.layerNodes = nodes;
}

export function bindPaperDollBundle(
  actor: PaperDollActor,
  bundle: CachedSpriteBundle,
  sharedPlaneGeo: THREE.PlaneGeometry,
  elapsedSec: number
): void {
  if (actor.requestedKey !== bundle.key) {
    actor.requestedKey = bundle.key;
    actor.requestedBundle = bundle;
  }
  if (bundle.ready && actor.appliedKey !== bundle.key) {
    applyReadyBundle(actor, bundle, sharedPlaneGeo, elapsedSec);
  }
}

export function animatePaperDollActor(
  actor: PaperDollActor,
  camera: THREE.Camera,
  elapsedSec: number,
  scaleMult: number,
  cylindrical = false
): void {
  if (cylindrical) {
    camera.getWorldPosition(_camWorldPos);
    const yaw = Math.atan2(
      _camWorldPos.x - actor.root.position.x,
      _camWorldPos.z - actor.root.position.z
    );
    actor.billboardGroup.rotation.set(0, yaw, 0);
    actor.billboardGroup.scale.set(
      scaleMult,
      scaleMult * UPRIGHT_BILLBOARD_Y_SCALE,
      scaleMult
    );
  } else {
    actor.billboardGroup.quaternion.copy(camera.quaternion);
    actor.billboardGroup.scale.setScalar(scaleMult);
  }

  const bundle = actor.appliedBundle;
  if (!bundle) {
    actor.billboardGroup.visible = false;
    return;
  }
  actor.billboardGroup.visible = true;

  const { parsed } = bundle;
  const bodyPx = parsed.bodyPivotX;
  const bodyPy = -parsed.bodyPivotY;
  const localTimeSec =
    parsed.bodyAnimClass === 'animate-stylist-proud-jump'
      ? Math.max(0, elapsedSec - actor.stateStartSec)
      : elapsedSec;

  evaluateAnimTrack(
    parsed.bodyAnimClass,
    localTimeSec,
    parsed.bodyAnimDelaySec,
    _sample
  );
  actor.bodyGroup.position.set(
    bodyPx + parsed.bodyFlipX * parsed.bodyScaleX * _sample.tx,
    bodyPy - parsed.bodyScaleY * _sample.ty,
    0
  );
  actor.bodyGroup.rotation.z = -parsed.bodyFlipX * _sample.rotRad;
  actor.bodyGroup.scale.set(_sample.sx, _sample.sy, 1);

  for (let i = 0; i < actor.layerNodes.length; i++) {
    const node = actor.layerNodes[i];
    const { spec } = node;
    if (!spec.animClass) continue;

    evaluateAnimTrack(spec.animClass, elapsedSec, spec.animDelaySec, _sample);
    node.pivotGroup.position.set(
      node.baseX + spec.flipX * spec.scaleX * _sample.tx,
      node.baseY - spec.scaleY * _sample.ty,
      node.baseZ
    );
    node.pivotGroup.rotation.z = -spec.flipX * _sample.rotRad;
    node.pivotGroup.scale.set(_sample.sx, _sample.sy, 1);
    if (node.mat && spec.transparentOnly) {
      node.mat.opacity = _sample.opacity;
    }
  }
}

export function disposePaperDollActor(actor: PaperDollActor): void {
  clearActorLayers(actor);
  if (actor.menuBookGroup) {
    actor.root.remove(actor.menuBookGroup);
    actor.menuBookGroup = null;
  }
  if (actor.overhangPeekMesh) {
    actor.billboardGroup.remove(actor.overhangPeekMesh);
    actor.overhangPeekMesh = null;
  }
  actor.requestedBundle = null;
  actor.appliedBundle = null;
}

export function createPaperDollPlaneGeometry(): THREE.PlaneGeometry {
  return new THREE.PlaneGeometry(PAPER_DOLL_VIEWBOX_SIZE, PAPER_DOLL_VIEWBOX_SIZE);
}
