import * as THREE from 'three';
import { canonToWorld3D } from '../world1CameraMath';

export type EditorParticleShape = 'DUST' | 'CHIP' | 'SPARKLE';

interface PooledParticle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vx: number;
  vy: number;
  vz: number;
  floorY: number;
  life: number;
  maxLife: number;
  spin: number;
  drag: number;
}

export interface EditorParticlePool3D {
  group: THREE.Group;
  spawnBurst: (params: {
    canonX: number;
    canonY: number;
    elevY: number;
    colorHex: string;
    count: number;
    speed: number;
    shape?: EditorParticleShape;
  }) => void;
  update: (clampedDt: number) => void;
  dispose: () => void;
}

const POOL_SIZE = 72;

/**
 * Zero-GC pooled 3D particle emitter with 3 tactile geometries:
 * - `DUST` (soft masonry puffs for walls, decks, and floor sculpting)
 * - `CHIP` (beveled wood/leaf chips for tables, chairs, and botanical props)
 * - `SPARKLE` (diamond gleams for paint, snap-joins, and candle accents)
 */
export function createEditorParticlePool3D(): EditorParticlePool3D {
  const group = new THREE.Group();
  group.name = 'editor_particle_pool_3d';

  const dustGeo = new THREE.IcosahedronGeometry(7.2, 0);
  const chipGeo = new THREE.BoxGeometry(10, 4.2, 7.5);
  const sparkleGeo = new THREE.OctahedronGeometry(6.8, 0);

  const geoByShape: Record<EditorParticleShape, THREE.BufferGeometry> = {
    DUST: dustGeo,
    CHIP: chipGeo,
    SPARKLE: sparkleGeo,
  };

  const particles: PooledParticle[] = [];
  for (let i = 0; i < POOL_SIZE; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#FDE68A',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(chipGeo, mat);
    mesh.visible = false;
    group.add(mesh);
    particles.push({
      mesh,
      mat,
      vx: 0,
      vy: 0,
      vz: 0,
      floorY: 4,
      life: 0,
      maxLife: 0.4,
      spin: 0,
      drag: 1.4,
    });
  }

  let cursor = 0;

  const spawnBurst: EditorParticlePool3D['spawnBurst'] = ({
    canonX,
    canonY,
    elevY,
    colorHex,
    count,
    speed,
    shape = 'CHIP',
  }) => {
    const [wx, , wz] = canonToWorld3D(canonX, canonY, 0);
    const geo = geoByShape[shape];
    const isDust = shape === 'DUST';
    const isSparkle = shape === 'SPARKLE';
    for (let i = 0; i < count; i++) {
      const p = particles[cursor];
      cursor = (cursor + 1) % POOL_SIZE;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const radial = speed * (0.55 + Math.random() * 0.65);
      p.mesh.geometry = geo;
      p.mesh.position.set(
        wx + Math.cos(angle) * (isDust ? 18 : 13),
        elevY + (isDust ? 12 : 18) + Math.random() * 14,
        wz + Math.sin(angle) * (isDust ? 18 : 13)
      );
      p.vx = Math.cos(angle) * radial * (isDust ? 0.82 : 1);
      p.vy = speed * (isSparkle ? 0.95 : 0.72 + Math.random() * 0.6);
      p.vz = Math.sin(angle) * radial * (isDust ? 0.82 : 1);
      p.floorY = Math.max(0, elevY) + 4;
      p.maxLife = (isDust ? 0.46 : 0.36) + Math.random() * 0.22;
      p.life = p.maxLife;
      p.spin = (Math.random() - 0.5) * (isDust ? 4.5 : 11);
      p.drag = isDust ? 2.6 : 1.1;
      p.mat.color.set(colorHex);
      p.mat.opacity = isDust ? 0.78 : 0.94;
      p.mesh.scale.setScalar(0.85 + Math.random() * 0.55);
      p.mesh.visible = true;
    }
  };

  const update = (clampedDt: number) => {
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = particles[i];
      if (p.life <= 0) continue;
      p.life -= clampedDt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        p.mat.opacity = 0;
        continue;
      }
      const damp = Math.max(0.2, 1 - p.drag * clampedDt);
      p.vx *= damp;
      p.vz *= damp;
      p.vy -= 410 * clampedDt;
      p.mesh.position.x += p.vx * clampedDt;
      const nextY = p.mesh.position.y + p.vy * clampedDt;
      if (nextY <= p.floorY) {
        p.mesh.position.y = p.floorY;
        p.vy = Math.abs(p.vy) * 0.28;
      } else {
        p.mesh.position.y = nextY;
      }
      p.mesh.position.z += p.vz * clampedDt;
      p.mesh.rotation.x += p.spin * clampedDt;
      p.mesh.rotation.y += p.spin * 0.8 * clampedDt;
      const t = p.life / p.maxLife;
      p.mat.opacity = Math.min(0.95, t * 1.25);
      p.mesh.scale.setScalar(0.32 + t * 0.88);
    }
  };

  const dispose = () => {
    dustGeo.dispose();
    chipGeo.dispose();
    sparkleGeo.dispose();
    particles.forEach((p) => p.mat.dispose());
  };

  return { group, spawnBurst, update, dispose };
}
