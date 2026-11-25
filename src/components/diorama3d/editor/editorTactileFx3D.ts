import * as THREE from 'three';
import { canonToWorld3D } from '../world1CameraMath';
import type {
  EditorDragGuides,
  EditorTactileFxEvent,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import {
  createEditorParticlePool3D,
  EditorParticleShape,
} from './editorParticlePool3D';

interface SpringAnim {
  startSec: number;
  amp: number;
  dropHeight: number;
}

interface DragTiltState {
  key: string;
  prevX: number;
  prevZ: number;
  tiltX: number;
  tiltZ: number;
  tossLerp: number;
}

export interface EditorTactileFx3DHandle {
  group: THREE.Group;
  ingestEvent: (ev: EditorTactileFxEvent | null | undefined, elapsedSec: number) => void;
  update: (
    dt: number,
    elapsedSec: number,
    guides?: EditorDragGuides | null,
    roomBounds?: { leftX: number; rightX: number; topY: number; botY: number } | null
  ) => void;
  getBounceScale: (targetKey: string, elapsedSec: number) => { sx: number; sy: number; sz: number } | null;
  applyTargetTransforms: (
    tablesGroup: THREE.Group | null | undefined,
    extrasGroup: THREE.Group | null | undefined,
    elapsedSec: number,
    guides: EditorDragGuides | null | undefined,
    tableEditorMode: boolean,
    extraGroups?: {
      stationsGroup?: THREE.Group | null;
      archPropsGroup?: THREE.Group | null;
      floorZonesGroup?: THREE.Group | null;
      wallPanelsGroup?: THREE.Group | null;
      stairsGroup?: THREE.Group | null;
      fencesGroup?: THREE.Group | null;
    }
  ) => void;
  dispose: () => void;
}

function resolveParticleShapeForEvent(ev: EditorTactileFxEvent): EditorParticleShape {
  if (ev.kind === 'PAINT') return 'SPARKLE';
  if (
    ev.targetKey?.startsWith('elev:') ||
    ev.targetKey?.startsWith('wall_panel:') ||
    ev.kind === 'TOSS'
  ) {
    return 'DUST';
  }
  return 'CHIP';
}

/**
 * Pooled 60fps Tiny Glade-inspired 3D tactile feedback rig:
 * - Material-aware 3-shape particle pool (`DUST`, `CHIP`, `SPARKLE`) with elevated bounce floors
 * - Elevation-aware soft floor chalk X/Z alignment lines & coral pinch ring
 * - Volume-preserving drop-in + squash-and-stretch springs & secondary neighbor ripple-bounce
 * - Velocity-damped drag tilt & smooth toss-off arc while preserving wall cutaway scale.y
 */
export function createEditorTactileFx3D(): EditorTactileFx3DHandle {
  const group = new THREE.Group();
  group.name = 'editor_tactile_fx_3d';

  const particlePool = createEditorParticlePool3D();
  group.add(particlePool.group);

  const chalkMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#FFF8E7'),
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const lineXGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 2.6, -400),
    new THREE.Vector3(0, 2.6, 400),
  ]);
  const lineX = new THREE.Line(lineXGeo, chalkMat);
  lineX.visible = false;
  group.add(lineX);

  const lineZGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-600, 2.6, 0),
    new THREE.Vector3(600, 2.6, 0),
  ]);
  const lineZ = new THREE.Line(lineZGeo, chalkMat);
  lineZ.visible = false;
  group.add(lineZ);

  const pinchGeo = new THREE.RingGeometry(36, 48, 28);
  pinchGeo.rotateX(-Math.PI / 2);
  const pinchMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FB7185'),
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pinchRing = new THREE.Mesh(pinchGeo, pinchMat);
  pinchRing.visible = false;
  group.add(pinchRing);

  const springs = new Map<string, SpringAnim>();
  let dragTilt: DragTiltState | null = null;
  let lastSelectedKey: string | null = null;
  let lastEventId = 0;
  let lastFrameDt = 1 / 60;

  const ingestEvent = (ev: EditorTactileFxEvent | null | undefined, elapsedSec: number) => {
    if (!ev || ev.id === lastEventId) return;
    lastEventId = ev.id;
    const count = ev.kind === 'TOSS' ? 16 : ev.kind === 'STAMP' ? 12 : 9;
    const speed = ev.kind === 'TOSS' ? 175 : ev.kind === 'PAINT' ? 115 : 140;
    particlePool.spawnBurst({
      canonX: ev.canonX,
      canonY: ev.canonY,
      elevY: ev.elevY,
      colorHex: ev.colorHex,
      count,
      speed,
      shape: resolveParticleShapeForEvent(ev),
    });
    const isCalmKey = (key: string) =>
      key.startsWith('elev:') ||
      key.startsWith('wall_panel:') ||
      key.startsWith('wallpanel:') ||
      key.startsWith('fence:');

    if (ev.targetKey && ev.kind !== 'TOSS' && !isCalmKey(ev.targetKey)) {
      springs.set(ev.targetKey, {
        startSec: elapsedSec,
        amp: ev.kind === 'STAMP' ? 0.2 : ev.kind === 'STRETCH' ? 0.15 : 0.11,
        dropHeight: ev.kind === 'STAMP' ? 12 : 0,
      });
    }
    if (ev.rippleKeys && ev.rippleKeys.length > 0) {
      for (const rk of ev.rippleKeys) {
        if (rk === ev.targetKey || isCalmKey(rk)) continue;
        springs.set(rk, {
          startSec: elapsedSec + 0.055,
          amp: 0.085,
          dropHeight: 0,
        });
      }
    }
  };

  const getBounceState = (targetKey: string, elapsedSec: number) => {
    const anim = springs.get(targetKey);
    if (!anim) return null;
    const age = elapsedSec - anim.startSec;
    if (age < 0) return null;
    if (age > 0.52) {
      springs.delete(targetKey);
      return null;
    }
    const wave = anim.amp * Math.exp(-9.5 * age) * Math.cos(24 * age);
    const sx = 1 + wave;
    const sy = Math.max(0.76, 1 - wave * 1.15);
    const dropY = anim.dropHeight > 0 ? anim.dropHeight * Math.exp(-16 * age) : 0;
    return { sx, sy, sz: sx, dropY };
  };

  const getBounceScale = (targetKey: string, elapsedSec: number) => {
    const st = getBounceState(targetKey, elapsedSec);
    return st ? { sx: st.sx, sy: st.sy, sz: st.sz } : null;
  };

  const update = (
    dt: number,
    elapsedSec: number,
    guides?: EditorDragGuides | null,
    roomBounds?: { leftX: number; rightX: number; topY: number; botY: number } | null
  ) => {
    const clampedDt = Math.min(0.05, Math.max(0.001, dt));
    lastFrameDt = clampedDt;
    particlePool.update(clampedDt);

    const guideY = Math.max(0, guides?.guideElevY ?? 0);

    if (guides?.snapX != null && roomBounds) {
      const [wx, , wzTop] = canonToWorld3D(guides.snapX, roomBounds.topY, 0);
      const [, , wzBot] = canonToWorld3D(guides.snapX, roomBounds.botY, 0);
      const pos = lineXGeo.getAttribute('position') as THREE.BufferAttribute;
      pos.setXYZ(0, wx, guideY + 2.8, wzTop);
      pos.setXYZ(1, wx, guideY + 2.8, wzBot);
      pos.needsUpdate = true;
      lineX.visible = true;
    } else {
      lineX.visible = false;
    }

    if (guides?.snapY != null && roomBounds) {
      const [wxL, , wz] = canonToWorld3D(roomBounds.leftX, guides.snapY, 0);
      const [wxR] = canonToWorld3D(roomBounds.rightX, guides.snapY, 0);
      const pos = lineZGeo.getAttribute('position') as THREE.BufferAttribute;
      pos.setXYZ(0, wxL, guideY + 2.8, wz);
      pos.setXYZ(1, wxR, guideY + 2.8, wz);
      pos.needsUpdate = true;
      lineZ.visible = true;
    } else {
      lineZ.visible = false;
    }

    if (guides?.pinchX != null && guides?.pinchY != null) {
      const [px, , pz] = canonToWorld3D(guides.pinchX, guides.pinchY, 0);
      pinchRing.position.set(px, guideY + 3.2, pz);
      const pulse = 1 + Math.sin(elapsedSec * 9) * 0.12;
      pinchRing.scale.set(pulse, 1, pulse);
      pinchRing.visible = true;
    } else {
      pinchRing.visible = false;
    }
  };

  const applyTargetTransforms: EditorTactileFx3DHandle['applyTargetTransforms'] = (
    tablesGroup,
    extrasGroup,
    elapsedSec,
    guides,
    tableEditorMode,
    extraGroups
  ) => {
    const isCalmStructureKey = (key: string) =>
      key.startsWith('elev:') ||
      key.startsWith('wall_panel:') ||
      key.startsWith('wallpanel:') ||
      key.startsWith('fence:');

    const selectedKey = tableEditorMode ? guides?.selectedTargetKey ?? null : null;
    if (selectedKey !== lastSelectedKey) {
      lastSelectedKey = selectedKey;
      if (selectedKey && !isCalmStructureKey(selectedKey) && !springs.has(selectedKey)) {
        springs.set(selectedKey, {
          startSec: elapsedSec,
          amp: 0.13,
          dropHeight: 0,
        });
      }
    }
    const draggingKey = tableEditorMode ? guides?.draggingTargetKey ?? null : null;
    if (!draggingKey) dragTilt = null;
    const isTossReady = Boolean(tableEditorMode && guides?.isTossReady);
    const tiltBlend = Math.min(1, lastFrameDt * 14);

    const applyEditableHoverAndBounce = (
      obj: THREE.Object3D,
      key: string,
      opts: {
        liftY: number;
        useStoredBaseY?: boolean;
        allowToss?: boolean;
        disableHoverBounce?: boolean;
      }
    ) => {
      const bounce = getBounceState(key, elapsedSec);
      const isDraggingThis = draggingKey === key;
      const tossThis = Boolean(opts.allowToss && isTossReady && isDraggingThis);
      const dropY = bounce?.dropY ?? 0;

      // Velocity-damped drag tilt & smooth toss-ready arc
      let tiltX = 0;
      let tiltZ = 0;
      let dragLiftY = 0;
      if (isDraggingThis && !opts.disableHoverBounce) {
        if (!dragTilt || dragTilt.key !== key) {
          dragTilt = {
            key,
            prevX: obj.position.x,
            prevZ: obj.position.z,
            tiltX: 0,
            tiltZ: 0,
            tossLerp: 0,
          };
        }
        const vx = (obj.position.x - dragTilt.prevX) / Math.max(0.008, lastFrameDt);
        const vz = (obj.position.z - dragTilt.prevZ) / Math.max(0.008, lastFrameDt);
        dragTilt.prevX = obj.position.x;
        dragTilt.prevZ = obj.position.z;
        const targetTiltZ = tossThis ? 0.24 : Math.max(-0.12, Math.min(0.12, -vx * 0.00024));
        const targetTiltX = tossThis ? 0.08 : Math.max(-0.12, Math.min(0.12, vz * 0.00024));
        dragTilt.tiltZ += (targetTiltZ - dragTilt.tiltZ) * tiltBlend;
        dragTilt.tiltX += (targetTiltX - dragTilt.tiltX) * tiltBlend;
        dragTilt.tossLerp += ((tossThis ? 1 : 0) - dragTilt.tossLerp) * tiltBlend;
        tiltX = dragTilt.tiltX;
        tiltZ = dragTilt.tiltZ;
        dragLiftY = 5 + dragTilt.tossLerp * 31;
      }

      if (opts.useStoredBaseY) {
        if (typeof obj.userData.baseY === 'number') obj.userData._tactileBaseY = obj.userData.baseY;
        else if (typeof obj.userData._tactileBaseY !== 'number') obj.userData._tactileBaseY = obj.position.y;
        const baseY = obj.userData._tactileBaseY as number;
        if (tossThis && opts.disableHoverBounce) {
          obj.position.y = baseY + 36;
          obj.rotation.z = 0.22;
        } else {
          obj.position.y = baseY + dropY + dragLiftY;
          obj.rotation.x = tiltX;
          obj.rotation.z = tiltZ;
        }
      } else {
        if (tossThis && opts.disableHoverBounce) {
          obj.position.y += 36;
          obj.rotation.z = 0.22;
        } else {
          const offsetY = dropY + dragLiftY;
          if (offsetY > 0) obj.position.y += offsetY;
          obj.rotation.x = tiltX;
          obj.rotation.z = tiltZ;
        }
      }

      const baseScale = typeof obj.userData.baseScale === 'number' ? obj.userData.baseScale : 1;
      const cutawayScaleY =
        typeof obj.userData.cutawayScaleY === 'number' ? obj.userData.cutawayScaleY : 1;
      const tossScale = isDraggingThis && dragTilt ? 1 - dragTilt.tossLerp * 0.1 : 1;
      if (bounce) {
        obj.scale.set(
          baseScale * bounce.sx * tossScale,
          baseScale * bounce.sy * cutawayScaleY * tossScale,
          baseScale * bounce.sz * tossScale
        );
      } else {
        obj.scale.set(
          baseScale * tossScale,
          baseScale * cutawayScaleY * tossScale,
          baseScale * tossScale
        );
      }
    };

    if (tablesGroup) {
      for (let i = 0; i < tablesGroup.children.length; i++) {
        const child = tablesGroup.children[i];
        if (!child.name.startsWith('table_3d_')) continue;
        applyEditableHoverAndBounce(child, `table:${child.name.slice('table_3d_'.length)}`, {
          liftY: 7,
          allowToss: true,
        });
      }
    }

    const applyWallPanelCalmFx = (child: THREE.Object3D) => {
      const wallId = child.name.slice('wall_panel_3d_'.length);
      const wallKey = springs.has(`wall_panel:${wallId}`) ? `wall_panel:${wallId}` : `wallpanel:${wallId}`;
      applyEditableHoverAndBounce(child, wallKey, {
        liftY: 0,
        useStoredBaseY: true,
        allowToss: false,
        disableHoverBounce: true,
      });
    };

    if (extrasGroup) {
      for (let i = 0; i < extrasGroup.children.length; i++) {
        const child = extrasGroup.children[i];
        if (child.name.startsWith('prop_3d_')) {
          applyEditableHoverAndBounce(child, `prop:${child.name.slice('prop_3d_'.length)}`, {
            liftY: 7,
            useStoredBaseY: true,
            allowToss: true,
          });
        } else if (child.name.startsWith('elev_3d_')) {
          applyEditableHoverAndBounce(child, `elev:${child.name.slice('elev_3d_'.length)}`, {
            liftY: 0,
            useStoredBaseY: true,
            allowToss: true,
            disableHoverBounce: true,
          });
        } else if (child.name.startsWith('wall_panel_3d_')) {
          applyWallPanelCalmFx(child);
        }
      }
    }

    const wallPanelsGroup = extraGroups?.wallPanelsGroup;
    if (wallPanelsGroup) {
      for (let i = 0; i < wallPanelsGroup.children.length; i++) {
        const child = wallPanelsGroup.children[i];
        if (child.name.startsWith('wall_panel_3d_')) applyWallPanelCalmFx(child);
      }
    }

    const stairsGroup = extraGroups?.stairsGroup;
    if (stairsGroup) {
      for (let i = 0; i < stairsGroup.children.length; i++) {
        const child = stairsGroup.children[i];
        if (child.name.startsWith('stair_3d_')) {
          applyEditableHoverAndBounce(child, `stair:${child.name.slice('stair_3d_'.length)}`, {
            liftY: 0,
            useStoredBaseY: true,
          });
        }
      }
    }

    const fencesGroup = extraGroups?.fencesGroup;
    if (fencesGroup) {
      for (let i = 0; i < fencesGroup.children.length; i++) {
        const child = fencesGroup.children[i];
        if (child.name.startsWith('fence_3d_')) {
          applyEditableHoverAndBounce(child, `fence:${child.name.slice('fence_3d_'.length)}`, {
            liftY: 0,
            useStoredBaseY: true,
          });
        }
      }
    }

    const stationsGroup = extraGroups?.stationsGroup;
    if (stationsGroup) {
      stationsGroup.traverse((child) => {
        const key = child.userData?.editorKey;
        if (typeof key !== 'string' || !key.startsWith('station:')) return;
        applyEditableHoverAndBounce(child, key, { liftY: 7 });
      });
    }

    const archPropsGroup = extraGroups?.archPropsGroup;
    if (archPropsGroup) {
      for (let i = 0; i < archPropsGroup.children.length; i++) {
        const child = archPropsGroup.children[i];
        if (child.name === 'entrance_door_3d') {
          applyEditableHoverAndBounce(child, 'door', { liftY: 7 });
        } else if (child.name.startsWith('planter_3d_')) {
          const pid = child.name.slice('planter_3d_'.length);
          applyEditableHoverAndBounce(child, `station:planter_${pid}`, { liftY: 7 });
        } else if (
          child.name.startsWith('window_3d_') ||
          child.name.startsWith('back_sconce_') ||
          child.name.startsWith('left_sconce_') ||
          child.name.startsWith('right_sconce_') ||
          child.name.includes('_plaque_') ||
          child.name.startsWith('back_plate_')
        ) {
          applyEditableHoverAndBounce(child, `wall:${child.name}`, { liftY: 0 });
        }
      }
    }

    const floorZonesGroup = extraGroups?.floorZonesGroup;
    if (floorZonesGroup) {
      for (let i = 0; i < floorZonesGroup.children.length; i++) {
        const child = floorZonesGroup.children[i];
        let key: string | null = null;
        if (child.name === 'center_rug_3d') key = 'decor:middleCarpet';
        else if (child.name === 'waiting_carpet_3d') key = 'waiting_zone';
        else if (child.name === 'kitchen_floor_3d') key = 'decor:kitchenFloor';
        if (!key) continue;
        applyEditableHoverAndBounce(child, key, { liftY: 2.2, useStoredBaseY: true });
      }
    }
  };

  const dispose = () => {
    particlePool.dispose();
    lineXGeo.dispose();
    lineZGeo.dispose();
    chalkMat.dispose();
    pinchGeo.dispose();
    pinchMat.dispose();
  };

  return { group, ingestEvent, update, getBounceScale, applyTargetTransforms, dispose };
}
