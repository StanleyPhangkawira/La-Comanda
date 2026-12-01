import * as THREE from 'three';

export interface EditorCursorMeshKit {
  surfaceCircleGroup: THREE.Group;
  arrowCursorGroup: THREE.Group;
  moveCursorGroup: THREE.Group;
  rotateCursorGroup: THREE.Group;
  dispose: () => void;
}

/**
 * Generates a soft radial canvas texture (safe in headless Node tests where `document` is absent).
 */
export function createSoftRadialCursorTexture(
  innerColor: string,
  outerColor: string
): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const c = size * 0.5;
  const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.54, innerColor);
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the sculpted glowing-white 3D custom cursor kit inspired by cozy architectural builders:
 * - `surfaceCircleGroup`: flush surface-hugging ring + inner glow + warm dark contact shadow
 * - `arrowCursorGroup`: wall/edge anchor ring + capsule shaft + collar torus + cone tip + soft halo
 * - `moveCursorGroup`: flush 4-way cross (center torus + 4 capsule arms & cone tips)
 * - `rotateCursorGroup`: flush 3D curved arc + directional cone tips for prop/stair rotation
 *
 * All sub-cursors share local `+Y` as their surface normal / outward axis.
 */
export function buildEditorCursorMeshKit(): EditorCursorMeshKit {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const glowingWhiteMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    })
  );

  const softHaloShellMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.3,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    })
  );

  const contrastRimMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x2a211b,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.34,
      depthTest: false,
      depthWrite: false,
    })
  );

  // ------------------------------------------------------------------
  // Sub-cursor 0: Surface-Hugging White Circle (flush on local XZ plane)
  // ------------------------------------------------------------------
  const surfaceCircleGroup = new THREE.Group();
  surfaceCircleGroup.name = 'cursor_surface_circle';

  const shadowTex = createSoftRadialCursorTexture('rgba(38, 30, 22, 0.38)', 'rgba(38, 30, 22, 0.0)');
  if (shadowTex) track(shadowTex);

  const circleShadowMat = track(
    new THREE.MeshBasicMaterial({
      ...(shadowTex ? { map: shadowTex } : { color: 0x261e16 }),
      transparent: true,
      opacity: shadowTex ? 0.92 : 0.2,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const circleShadowGeo = track(new THREE.PlaneGeometry(82, 82));
  const circleShadowPlane = new THREE.Mesh(circleShadowGeo, circleShadowMat);
  circleShadowPlane.rotation.x = -Math.PI / 2;
  circleShadowPlane.position.y = 0.2;
  circleShadowPlane.renderOrder = 990;

  const surfaceRingGeo = track(new THREE.RingGeometry(21.5, 28, 48));
  const surfaceRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      toneMapped: false,
    })
  );
  const surfaceRingMesh = new THREE.Mesh(surfaceRingGeo, surfaceRingMat);
  surfaceRingMesh.rotation.x = -Math.PI / 2;
  surfaceRingMesh.position.y = 0.8;
  surfaceRingMesh.renderOrder = 994;

  const surfaceInnerGeo = track(new THREE.CircleGeometry(21.5, 48));
  const surfaceInnerMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      toneMapped: false,
    })
  );
  const surfaceInnerGlow = new THREE.Mesh(surfaceInnerGeo, surfaceInnerMat);
  surfaceInnerGlow.rotation.x = -Math.PI / 2;
  surfaceInnerGlow.position.y = 0.5;
  surfaceInnerGlow.renderOrder = 992;

  surfaceCircleGroup.add(circleShadowPlane, surfaceInnerGlow, surfaceRingMesh);

  // ------------------------------------------------------------------
  // Sub-cursor 1: Floating 3D Directional Arrow (pointing along local +Y)
  // ------------------------------------------------------------------
  const arrowCursorGroup = new THREE.Group();
  arrowCursorGroup.name = 'cursor_arrow_3d';

  const anchorRingGeo = track(new THREE.RingGeometry(10.5, 16, 36));
  const anchorRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    })
  );
  const arrowAnchorRing = new THREE.Mesh(anchorRingGeo, anchorRingMat);
  arrowAnchorRing.rotation.x = -Math.PI / 2;
  arrowAnchorRing.position.y = 0.8;
  arrowAnchorRing.renderOrder = 995;

  const shaftGeo = track(new THREE.CapsuleGeometry(5.6, 26, 10, 18));
  const headGeo = track(new THREE.ConeGeometry(15.2, 27, 24));
  const collarGeo = track(new THREE.TorusGeometry(11.2, 2.7, 10, 24));
  const haloShaftGeo = track(new THREE.CapsuleGeometry(8.4, 28, 8, 14));
  const haloHeadGeo = track(new THREE.ConeGeometry(19.2, 32, 20));

  const arrowContrastShaft = new THREE.Mesh(haloShaftGeo, contrastRimMat);
  arrowContrastShaft.position.y = 24;
  arrowContrastShaft.renderOrder = 996;
  const arrowContrastHead = new THREE.Mesh(haloHeadGeo, contrastRimMat);
  arrowContrastHead.position.y = 49;
  arrowContrastHead.renderOrder = 996;

  const arrowHaloShaft = new THREE.Mesh(haloShaftGeo, softHaloShellMat);
  arrowHaloShaft.position.y = 24;
  arrowHaloShaft.scale.setScalar(1.12);
  arrowHaloShaft.renderOrder = 997;
  const arrowHaloHead = new THREE.Mesh(haloHeadGeo, softHaloShellMat);
  arrowHaloHead.position.y = 49.5;
  arrowHaloHead.scale.setScalar(1.12);
  arrowHaloHead.renderOrder = 997;

  const arrowShaft = new THREE.Mesh(shaftGeo, glowingWhiteMat);
  arrowShaft.position.y = 24;
  arrowShaft.renderOrder = 999;

  const arrowHead = new THREE.Mesh(headGeo, glowingWhiteMat);
  arrowHead.position.y = 49;
  arrowHead.renderOrder = 999;

  const arrowCollar = new THREE.Mesh(collarGeo, glowingWhiteMat);
  arrowCollar.rotation.x = Math.PI / 2;
  arrowCollar.position.y = 36;
  arrowCollar.renderOrder = 999;

  arrowCursorGroup.add(
    arrowAnchorRing,
    arrowContrastShaft,
    arrowContrastHead,
    arrowHaloShaft,
    arrowHaloHead,
    arrowShaft,
    arrowHead,
    arrowCollar
  );

  // ------------------------------------------------------------------
  // Sub-cursor 2: Surface-Attached 3D 4-Way Move Sign (local XZ plane)
  // ------------------------------------------------------------------
  const moveCursorGroup = new THREE.Group();
  moveCursorGroup.name = 'cursor_move_4way';

  const centerRingGeo = track(new THREE.TorusGeometry(6.8, 2.0, 12, 24));
  const centerRing = new THREE.Mesh(centerRingGeo, glowingWhiteMat);
  centerRing.rotation.x = Math.PI / 2;
  centerRing.position.y = 2.6;
  centerRing.renderOrder = 999;
  moveCursorGroup.add(centerRing);

  const miniConeGeo = track(new THREE.ConeGeometry(5.8, 11.2, 18));
  const miniStemGeo = track(new THREE.CapsuleGeometry(2.1, 4.8, 6, 12));
  const upAxis = new THREE.Vector3(0, 1, 0);
  const crossDirs = [
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(0, 0, -1),
  ];

  for (const dir of crossDirs) {
    const arm = new THREE.Group();
    arm.quaternion.setFromUnitVectors(upAxis, dir);
    arm.position.y = 2.6;

    const stem = new THREE.Mesh(miniStemGeo, glowingWhiteMat);
    stem.position.y = 12.2;
    stem.renderOrder = 999;

    const tip = new THREE.Mesh(miniConeGeo, glowingWhiteMat);
    tip.position.y = 20.5;
    tip.renderOrder = 999;

    arm.add(stem, tip);
    moveCursorGroup.add(arm);
  }

  // ------------------------------------------------------------------
  // Sub-cursor 3: 3D Curved Rotate Arc (local XZ plane, normal +Y)
  // ------------------------------------------------------------------
  const rotateCursorGroup = new THREE.Group();
  rotateCursorGroup.name = 'cursor_rotate_3d';

  const arcGeo = track(new THREE.TorusGeometry(21, 2.8, 12, 32, Math.PI * 1.35));
  const arcMesh = new THREE.Mesh(arcGeo, glowingWhiteMat);
  arcMesh.rotation.x = Math.PI / 2;
  arcMesh.position.y = 3.0;
  arcMesh.renderOrder = 999;

  const arcHaloGeo = track(new THREE.TorusGeometry(21, 4.4, 10, 28, Math.PI * 1.35));
  const arcHalo = new THREE.Mesh(arcHaloGeo, contrastRimMat);
  arcHalo.rotation.x = Math.PI / 2;
  arcHalo.position.y = 3.0;
  arcHalo.renderOrder = 996;

  const rotTipGeo = track(new THREE.ConeGeometry(6.8, 13.5, 18));
  const tipEndAngle = Math.PI * 1.35;
  const tip1 = new THREE.Mesh(rotTipGeo, glowingWhiteMat);
  tip1.position.set(Math.cos(tipEndAngle) * 21, 3.0, Math.sin(tipEndAngle) * 21);
  tip1.quaternion.setFromUnitVectors(
    upAxis,
    new THREE.Vector3(-Math.sin(tipEndAngle), 0, Math.cos(tipEndAngle)).normalize()
  );
  tip1.renderOrder = 999;

  const tip2 = new THREE.Mesh(rotTipGeo, glowingWhiteMat);
  tip2.position.set(21, 3.0, 0);
  tip2.quaternion.setFromUnitVectors(upAxis, new THREE.Vector3(0, 0, -1));
  tip2.renderOrder = 999;

  rotateCursorGroup.add(arcHalo, arcMesh, tip1, tip2);

  return {
    surfaceCircleGroup,
    arrowCursorGroup,
    moveCursorGroup,
    rotateCursorGroup,
    dispose: () => {
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
