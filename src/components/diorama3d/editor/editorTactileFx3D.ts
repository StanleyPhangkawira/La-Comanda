import * as THREE from 'three';
import { canonToWorld3D } from '../world1CameraMath';
import type {
  EditorDragGuides,
  EditorTactileFxEvent,
} from '../../diorama2d/viewer/editor/editorToolTypes';

interface PooledParticle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  spin: number;
}

interface SpringAnim {
  startSec: number;
  amp: number;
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
    }
  ) => void;
  dispose: () => void;
}

const POOL_SIZE = 44;

/**
 * Pooled 60fps Tiny Glade-inspired 3D tactile feedback rig:
 * - Zero-GC particle burst pool for stamp, stretch, paint, and toss-off-floor actions
 * - Soft floor chalk X/Z alignment lines while dragging
 * - Coral walkway pinch warning ring
 * - Volume-preserving squash-and-stretch spring registry for pop-in bounce
 */
export function createEditorTactileFx3D(): EditorTactileFx3DHandle {
  const group = new THREE.Group();
  group.name = 'editor_tactile_fx_3d';

  const particleGeo = new THREE.BoxGeometry(10, 10, 10);
  const particles: PooledParticle[] = [];
  for (let i = 0; i < POOL_SIZE; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#FDE68A',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(particleGeo, mat);
    mesh.visible = false;
    group.add(mesh);
    particles.push({
      mesh,
      mat,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 0.4,
      spin: 0,
    });
  }

  // Soft chalk X/Z alignment lines on the floor plane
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

  // Coral walkway pinch ring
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
  let lastHoveredKey: string | null = null;
  let hoverStartSec = 0;

  const computeHoverScale = (hoverThis: boolean, elapsedSec: number): number => {
    if (!hoverThis) return 1;
    const dt = Math.max(0, elapsedSec - hoverStartSec);
    // Subtle scale-up (1.045) with a quick damped bounce on hover enter
    const settle = 1.045;
    const bounce = dt < 0.45 ? 0.03 * Math.exp(-11 * dt) * Math.sin(26 * dt) : 0;
    return settle + bounce;
  };
  let lastEventId = 0;
  let poolCursor = 0;

  const spawnBurst = (
    canonX: number,
    canonY: number,
    elevY: number,
    colorHex: string,
    count: number,
    speed: number
  ) => {
    const [wx, , wz] = canonToWorld3D(canonX, canonY, 0);
    for (let i = 0; i < count; i++) {
      const p = particles[poolCursor];
      poolCursor = (poolCursor + 1) % POOL_SIZE;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const radial = speed * (0.55 + Math.random() * 0.65);
      p.mesh.position.set(
        wx + Math.cos(angle) * 14,
        elevY + 18 + Math.random() * 14,
        wz + Math.sin(angle) * 14
      );
      p.vx = Math.cos(angle) * radial;
      p.vy = speed * (0.75 + Math.random() * 0.65);
      p.vz = Math.sin(angle) * radial;
      p.maxLife = 0.36 + Math.random() * 0.24;
      p.life = p.maxLife;
      p.spin = (Math.random() - 0.5) * 10;
      p.mat.color.set(colorHex);
      p.mat.opacity = 0.92;
      p.mesh.scale.setScalar(0.85 + Math.random() * 0.55);
      p.mesh.visible = true;
    }
  };

  const ingestEvent = (ev: EditorTactileFxEvent | null | undefined, elapsedSec: number) => {
    if (!ev || ev.id === lastEventId) return;
    lastEventId = ev.id;
    const count = ev.kind === 'TOSS' ? 16 : ev.kind === 'STAMP' ? 12 : 9;
    const speed = ev.kind === 'TOSS' ? 175 : ev.kind === 'PAINT' ? 115 : 140;
    spawnBurst(ev.canonX, ev.canonY, ev.elevY, ev.colorHex, count, speed);
    if (ev.targetKey && ev.kind !== 'TOSS') {
      springs.set(ev.targetKey, {
        startSec: elapsedSec,
        amp: ev.kind === 'STAMP' ? 0.22 : ev.kind === 'STRETCH' ? 0.16 : 0.12,
      });
    }
  };

  const getBounceScale = (targetKey: string, elapsedSec: number) => {
    const anim = springs.get(targetKey);
    if (!anim) return null;
    const age = elapsedSec - anim.startSec;
    if (age < 0 || age > 0.52) {
      springs.delete(targetKey);
      return null;
    }
    const wave = anim.amp * Math.exp(-9.5 * age) * Math.cos(24 * age);
    const sx = 1 + wave;
    const sy = Math.max(0.76, 1 - wave * 1.15);
    return { sx, sy, sz: sx };
  };

  const update = (
    dt: number,
    elapsedSec: number,
    guides?: EditorDragGuides | null,
    roomBounds?: { leftX: number; rightX: number; topY: number; botY: number } | null
  ) => {
    const clampedDt = Math.min(0.05, Math.max(0.001, dt));
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = particles[i];
      if (p.life <= 0) continue;
      p.life -= clampedDt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        p.mat.opacity = 0;
        continue;
      }
      p.vy -= 420 * clampedDt;
      p.mesh.position.x += p.vx * clampedDt;
      p.mesh.position.y = Math.max(4, p.mesh.position.y + p.vy * clampedDt);
      p.mesh.position.z += p.vz * clampedDt;
      p.mesh.rotation.x += p.spin * clampedDt;
      p.mesh.rotation.y += p.spin * 0.8 * clampedDt;
      const t = p.life / p.maxLife;
      p.mat.opacity = Math.min(0.95, t * 1.25);
      p.mesh.scale.setScalar(0.35 + t * 0.85);
    }

    // Chalk alignment guide lines
    if (guides?.snapX != null && roomBounds) {
      const [wx, , wzTop] = canonToWorld3D(guides.snapX, roomBounds.topY, 0);
      const [, , wzBot] = canonToWorld3D(guides.snapX, roomBounds.botY, 0);
      const pos = lineXGeo.getAttribute('position') as THREE.BufferAttribute;
      pos.setXYZ(0, wx, 2.8, wzTop);
      pos.setXYZ(1, wx, 2.8, wzBot);
      pos.needsUpdate = true;
      lineX.visible = true;
    } else {
      lineX.visible = false;
    }

    if (guides?.snapY != null && roomBounds) {
      const [wxL, , wz] = canonToWorld3D(roomBounds.leftX, guides.snapY, 0);
      const [wxR] = canonToWorld3D(roomBounds.rightX, guides.snapY, 0);
      const pos = lineZGeo.getAttribute('position') as THREE.BufferAttribute;
      pos.setXYZ(0, wxL, 2.8, wz);
      pos.setXYZ(1, wxR, 2.8, wz);
      pos.needsUpdate = true;
      lineZ.visible = true;
    } else {
      lineZ.visible = false;
    }

    // Coral walkway pinch ring
    if (guides?.pinchX != null && guides?.pinchY != null) {
      const [px, , pz] = canonToWorld3D(guides.pinchX, guides.pinchY, 0);
      pinchRing.position.set(px, 3.2, pz);
      const pulse = 1 + Math.sin(elapsedSec * 9) * 0.12;
      pinchRing.scale.set(pulse, 1, pulse);
      pinchRing.visible = true;
    } else {
      pinchRing.visible = false;
    }
  };

  const applyTargetTransforms = (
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
    }
  ) => {
    const hoveredKey = tableEditorMode ? guides?.hoveredTargetKey ?? null : null;
    if (hoveredKey !== lastHoveredKey) {
      lastHoveredKey = hoveredKey;
      hoverStartSec = elapsedSec;
    }
    const draggingKey = tableEditorMode ? guides?.draggingTargetKey ?? null : null;
    const isTossReady = Boolean(tableEditorMode && guides?.isTossReady);

    const applyEditableHoverAndBounce = (
      obj: THREE.Object3D,
      key: string,
      opts: { liftY: number; useStoredBaseY?: boolean; allowToss?: boolean; disableHoverBounce?: boolean }
    ) => {
      const bounce = getBounceScale(key, elapsedSec);
      const tossThis = Boolean(opts.allowToss && isTossReady && draggingKey === key);
      const hoverThis = hoveredKey === key && draggingKey !== key;
      const effectiveLiftY = opts.disableHoverBounce ? 0 : opts.liftY;
      const hoverScale = opts.disableHoverBounce ? 1 : computeHoverScale(hoverThis, elapsedSec);

      if (opts.useStoredBaseY) {
        if (typeof obj.userData.baseY === 'number') obj.userData._tactileBaseY = obj.userData.baseY;
        else if (typeof obj.userData._tactileBaseY !== 'number') obj.userData._tactileBaseY = obj.position.y;
        const baseY = obj.userData._tactileBaseY as number;
        if (tossThis) {
          obj.position.y = baseY + 36;
          obj.rotation.z = 0.22;
        } else {
          obj.position.y = baseY + (hoverThis ? effectiveLiftY : 0);
          obj.rotation.z = 0;
        }
      } else if (tossThis) {
        obj.position.y += 36;
        obj.rotation.z = 0.22;
      } else {
        if (hoverThis && effectiveLiftY > 0) obj.position.y += effectiveLiftY;
        obj.rotation.z = 0;
      }

      const baseScale = typeof obj.userData.baseScale === 'number' ? obj.userData.baseScale : 1;
      if (bounce) {
        obj.scale.set(
          baseScale * bounce.sx * hoverScale,
          baseScale * bounce.sy * hoverScale,
          baseScale * bounce.sz * hoverScale
        );
      } else {
        obj.scale.setScalar(baseScale * hoverScale);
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

    // Workstations (Pass, Stove, Cooler, Dessert, Tapas, Breaker, Front Stations)
    const stationsGroup = extraGroups?.stationsGroup;
    if (stationsGroup) {
      stationsGroup.traverse((child) => {
        const key = child.userData?.editorKey;
        if (typeof key !== 'string' || !key.startsWith('station:')) return;
        applyEditableHoverAndBounce(child, key, { liftY: 7 });
      });
    }

    // Architectural editable fixtures (Entrance Door, Planters, Windows, Sconces, Plaques)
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

    // 3D Floor Zones (Center Rug, Waiting Line Carpet, Kitchen Floor) — gentle flat lift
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
    particleGeo.dispose();
    particles.forEach((p) => p.mat.dispose());
    lineXGeo.dispose();
    lineZGeo.dispose();
    chalkMat.dispose();
    pinchGeo.dispose();
    pinchMat.dispose();
  };

  return { group, ingestEvent, update, getBounceScale, applyTargetTransforms, dispose };
}
