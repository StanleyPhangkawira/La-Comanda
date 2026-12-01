import * as THREE from 'three';
import { buildEditorCursorMeshKit } from './editorCursorGeometries3D';

export type EditorCursorMode =
  | 'none'
  | 'ground'
  | 'surface-circle'
  | 'move'
  | 'arrow'
  | 'rotate';

export interface EditorActiveFaceHighlightSpec {
  worldCenter: [number, number, number];
  normal: [number, number, number];
  uAxis: [number, number, number];
  vAxis: [number, number, number];
  width: number;
  height: number;
}

export interface EditorAxisGuideSpec {
  worldCenter: [number, number, number];
  dir: [number, number, number];
  halfLen: number;
}

export interface EditorCursor3DSpec {
  mode: EditorCursorMode;
  worldPos: [number, number, number];
  normal: [number, number, number];
  tangent?: [number, number, number];
  isDragging?: boolean;
  faceHighlight?: EditorActiveFaceHighlightSpec | null;
  axisGuide?: EditorAxisGuideSpec | null;
}

export interface EditorCursor3DHandle {
  group: THREE.Group;
  sync: (
    spec: EditorCursor3DSpec | null,
    dt: number,
    elapsedSec: number,
    camera?: THREE.Camera | null
  ) => void;
  dispose: () => void;
}

const UP_AXIS = new THREE.Vector3(0, 1, 0);

/**
 * Single unified, spring-interpolated 3D Room Editor custom cursor + active face highlight
 * + glowing-white dashed 3D axis guide line.
 */
export function createEditorCursor3D(): EditorCursor3DHandle {
  const group = new THREE.Group();
  group.name = 'editor_cursor_3d_root';

  const customCursorRoot = new THREE.Group();
  customCursorRoot.name = 'editor_cursor_3d_widget';
  customCursorRoot.visible = false;
  group.add(customCursorRoot);

  const kit = buildEditorCursorMeshKit();
  customCursorRoot.add(
    kit.surfaceCircleGroup,
    kit.arrowCursorGroup,
    kit.moveCursorGroup,
    kit.rotateCursorGroup
  );

  // Active targeted face/edge luminous white highlight plane
  const faceHighlightGeo = new THREE.PlaneGeometry(1, 1);
  const faceHighlightMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const activeFaceHighlight = new THREE.Mesh(faceHighlightGeo, faceHighlightMat);
  activeFaceHighlight.name = 'editor_active_face_highlight';
  activeFaceHighlight.renderOrder = 985;
  activeFaceHighlight.visible = false;
  group.add(activeFaceHighlight);

  // Glowing-white dashed 3D axis guide line during active resize/move drags
  const guideLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(1, 0, 0),
  ]);
  const guideLineMat = new THREE.LineDashedMaterial({
    color: 0xffffff,
    dashSize: 18,
    gapSize: 12,
    transparent: true,
    opacity: 0.0,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const guideLine = new THREE.Line(guideLineGeo, guideLineMat);
  guideLine.name = 'editor_axis_guide_line';
  guideLine.renderOrder = 988;
  guideLine.visible = false;
  group.add(guideLine);

  // Persistent spring state (zero allocations per frame)
  const currentPos = new THREE.Vector3();
  const targetPos = new THREE.Vector3();
  const currentQuat = new THREE.Quaternion();
  const targetQuat = new THREE.Quaternion();
  let cursorPresence = 0;
  let circleBlend = 0;
  let arrowBlend = 0;
  let moveBlend = 0;
  let rotateBlend = 0;
  let faceHighlightOpacity = 0;
  let guideOpacity = 0;

  // Scratch vectors/matrices
  const _normal = new THREE.Vector3();
  const _tangent = new THREE.Vector3();
  const _bitangent = new THREE.Vector3();
  const _rotMat = new THREE.Matrix4();
  const _faceU = new THREE.Vector3();
  const _faceV = new THREE.Vector3();
  const _faceN = new THREE.Vector3();
  const _p1 = new THREE.Vector3();
  const _p2 = new THREE.Vector3();
  const _guideDir = new THREE.Vector3();

  const computeTargetQuaternion = (
    normal: THREE.Vector3,
    tangentTuple?: [number, number, number]
  ) => {
    if (tangentTuple) {
      _tangent.set(tangentTuple[0], tangentTuple[1], tangentTuple[2]);
      // Orthogonalize tangent against normal so cursor stays strictly flush on the face
      _tangent.addScaledVector(normal, -_tangent.dot(normal));
      if (_tangent.lengthSq() > 1e-4) {
        _tangent.normalize();
        _bitangent.crossVectors(_tangent, normal).normalize();
        _rotMat.makeBasis(_tangent, normal, _bitangent);
        targetQuat.setFromRotationMatrix(_rotMat);
        return;
      }
    }
    if (normal.y < -0.999) {
      targetQuat.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
    } else {
      targetQuat.setFromUnitVectors(UP_AXIS, normal);
    }
  };

  const sync: EditorCursor3DHandle['sync'] = (spec, dt, elapsedSec, camera) => {
    const safeDt = Math.min(0.05, Math.max(0.001, dt || 1 / 60));
    const fastSpring = 1 - Math.exp(-22 * safeDt);
    const active = Boolean(spec && spec.mode !== 'none');

    const wasHidden = cursorPresence < 0.05;
    cursorPresence += ((active ? 1 : 0) - cursorPresence) * fastSpring;

    const mode = spec?.mode ?? 'none';
    const isArrowSub = active && mode === 'arrow';
    const isMoveSub = active && mode === 'move';
    const isRotateSub = active && mode === 'rotate';
    const isCircleSub =
      active && (mode === 'ground' || mode === 'surface-circle' || isMoveSub);

    circleBlend += ((isCircleSub ? 1 : 0) - circleBlend) * fastSpring;
    arrowBlend += ((isArrowSub ? 1 : 0) - arrowBlend) * fastSpring;
    moveBlend += ((isMoveSub ? 1 : 0) - moveBlend) * fastSpring;
    rotateBlend += ((isRotateSub ? 1 : 0) - rotateBlend) * fastSpring;

    if (active && spec) {
      targetPos.set(spec.worldPos[0], spec.worldPos[1], spec.worldPos[2]);
      _normal.set(spec.normal[0], spec.normal[1], spec.normal[2]);
      if (_normal.lengthSq() < 1e-5) _normal.set(0, 1, 0);
      else _normal.normalize();
      computeTargetQuaternion(_normal, spec.tangent);

      // Snap immediately when appearing from hidden so cursor never flies across the room
      if (wasHidden) {
        currentPos.copy(targetPos);
        currentQuat.copy(targetQuat);
      } else {
        currentPos.lerp(targetPos, fastSpring);
        currentQuat.slerp(targetQuat, fastSpring);
      }
    }

    customCursorRoot.visible = cursorPresence > 0.02;
    if (customCursorRoot.visible) {
      customCursorRoot.position.copy(currentPos);
      customCursorRoot.quaternion.copy(currentQuat);

      // Subtle camera-distance normalization so cursor stays crisp close-up or zoomed out
      let distScale = 1.0;
      if (camera) {
        const camDist = camera.position.distanceTo(currentPos);
        distScale = THREE.MathUtils.clamp(camDist / 1550, 0.52, 2.25);
      }
      customCursorRoot.scale.setScalar(distScale);

      const dragBoost = spec?.isDragging ? 1.12 : 1.0;

      const cScale = Math.max(0.001, cursorPresence * circleBlend);
      kit.surfaceCircleGroup.visible = cScale > 0.02;
      kit.surfaceCircleGroup.scale.setScalar(cScale);

      const arrowBob = spec?.isDragging ? 0 : Math.sin(elapsedSec * 4.2) * 3.2;
      const aScale = Math.max(0.001, cursorPresence * arrowBlend * dragBoost);
      kit.arrowCursorGroup.visible = aScale > 0.02;
      kit.arrowCursorGroup.position.y = arrowBob;
      kit.arrowCursorGroup.scale.setScalar(aScale);

      const mScale = Math.max(0.001, cursorPresence * moveBlend * dragBoost);
      kit.moveCursorGroup.visible = mScale > 0.02;
      kit.moveCursorGroup.scale.setScalar(mScale);

      const rScale = Math.max(0.001, cursorPresence * rotateBlend * dragBoost);
      kit.rotateCursorGroup.visible = rScale > 0.02;
      kit.rotateCursorGroup.rotation.y = spec?.isDragging ? 0 : elapsedSec * 0.9;
      kit.rotateCursorGroup.scale.setScalar(rScale);
    }

    // Active Face Highlight
    const fh = active ? spec?.faceHighlight ?? null : null;
    const targetFaceOpacity = fh ? (spec?.isDragging ? 0.34 : 0.22) : 0.0;
    faceHighlightOpacity += (targetFaceOpacity - faceHighlightOpacity) * fastSpring;

    if (fh && faceHighlightOpacity > 0.005) {
      _faceU.set(fh.uAxis[0], fh.uAxis[1], fh.uAxis[2]).normalize();
      _faceV.set(fh.vAxis[0], fh.vAxis[1], fh.vAxis[2]).normalize();
      _faceN.set(fh.normal[0], fh.normal[1], fh.normal[2]).normalize();
      _rotMat.makeBasis(_faceU, _faceV, _faceN);
      activeFaceHighlight.visible = true;
      activeFaceHighlight.position
        .set(fh.worldCenter[0], fh.worldCenter[1], fh.worldCenter[2])
        .addScaledVector(_faceN, 2.2);
      activeFaceHighlight.quaternion.setFromRotationMatrix(_rotMat);
      activeFaceHighlight.scale.set(Math.max(8, fh.width), Math.max(8, fh.height), 1);
      faceHighlightMat.opacity = faceHighlightOpacity;
    } else if (faceHighlightOpacity <= 0.005) {
      activeFaceHighlight.visible = false;
    } else {
      faceHighlightMat.opacity = faceHighlightOpacity;
    }

    // Dashed 3D Axis Guide Line
    const ag = active ? spec?.axisGuide ?? null : null;
    const targetGuideOpacity = ag ? 0.78 : 0.0;
    guideOpacity += (targetGuideOpacity - guideOpacity) * fastSpring;

    if (ag && guideOpacity > 0.01) {
      _guideDir.set(ag.dir[0], ag.dir[1], ag.dir[2]);
      if (_guideDir.lengthSq() > 1e-5) {
        _guideDir.normalize();
        const halfLen = Math.max(40, ag.halfLen);
        _p1
          .set(ag.worldCenter[0], ag.worldCenter[1], ag.worldCenter[2])
          .addScaledVector(_guideDir, -halfLen);
        _p2
          .set(ag.worldCenter[0], ag.worldCenter[1], ag.worldCenter[2])
          .addScaledVector(_guideDir, halfLen);
        const posAttr = guideLineGeo.getAttribute('position') as THREE.BufferAttribute;
        posAttr.setXYZ(0, _p1.x, _p1.y, _p1.z);
        posAttr.setXYZ(1, _p2.x, _p2.y, _p2.z);
        posAttr.needsUpdate = true;
        guideLine.computeLineDistances();
        guideLine.visible = true;
        guideLineMat.opacity = guideOpacity;
      }
    } else if (guideOpacity <= 0.01) {
      guideLine.visible = false;
    } else {
      guideLineMat.opacity = guideOpacity;
    }
  };

  const dispose = () => {
    kit.dispose();
    faceHighlightGeo.dispose();
    faceHighlightMat.dispose();
    guideLineGeo.dispose();
    guideLineMat.dispose();
  };

  return { group, sync, dispose };
}
