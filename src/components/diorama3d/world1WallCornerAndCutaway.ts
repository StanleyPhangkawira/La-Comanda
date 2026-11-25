import * as THREE from 'three';
import type { WallSide } from '../../utils/customRoomLayout';
import type { RoomWallPanel } from '../../utils/roomCustomizationTypes';
import type { SolvedWallCornerPost } from '../../utils/editor/wallGraphSolver';
import { WORLD1_CANON_CX, WORLD1_CANON_CY } from './world1CameraMath';

export interface PooledCornerPostEntry {
  pivot: THREE.Group;
  mesh: THREE.Mesh;
  capMesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  matKey: string;
  dispose: () => void;
}

export function applyCornerPostInPlace(
  entry: PooledCornerPostEntry,
  post: SolvedWallCornerPost
) {
  entry.pivot.position.set(post.x - WORLD1_CANON_CX, post.bottomY, post.y - WORLD1_CANON_CY);
  entry.mesh.scale.set(post.size, post.height, post.size);
  entry.mesh.position.set(0, post.height * 0.5, 0);
  const capH = post.height <= 128 ? 10 : 24;
  entry.capMesh.scale.set(post.size + 6, capH, post.size + 6);
  entry.capMesh.position.set(0, post.height + capH * 0.5, 0);
}

export function buildCornerPostEntry(
  post: SolvedWallCornerPost,
  unitBoxGeo: THREE.BufferGeometry,
  trimHex: string,
  usePbr: boolean,
  matKey: string
): PooledCornerPostEntry {
  const pivot = new THREE.Group();
  pivot.name = `wall_corner_post_3d_${post.id}`;
  pivot.userData.cutawayScaleY = 1;
  const mat = usePbr
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color(trimHex),
        roughness: 0.58,
        metalness: 0.14,
      })
    : new THREE.MeshBasicMaterial({ color: new THREE.Color(trimHex) });
  const mesh = new THREE.Mesh(unitBoxGeo, mat);
  const capMesh = new THREE.Mesh(unitBoxGeo, mat);
  pivot.add(mesh, capMesh);
  const entry: PooledCornerPostEntry = {
    pivot,
    mesh,
    capMesh,
    mat,
    matKey,
    dispose: () => mat.dispose(),
  };
  applyCornerPostInPlace(entry, post);
  return entry;
}

/** Smoothly ducks any wall or corner pilaster sitting between the orbit camera and room center. */
export function stepWallCutawayDuck(
  pivot: THREE.Group,
  topCap: THREE.Mesh,
  camX: number,
  camZ: number,
  allowOrbit: boolean,
  lerpAmt: number,
  roomCenterWx: number,
  roomCenterWz: number
) {
  let duck = false;
  if (allowOrbit) {
    const outX = pivot.position.x - roomCenterWx;
    const outZ = pivot.position.z - roomCenterWz;
    const outLen = Math.hypot(outX, outZ);
    if (outLen > 60) {
      const toCamX = camX - pivot.position.x;
      const toCamZ = camZ - pivot.position.z;
      const distOutside = (toCamX * outX + toCamZ * outZ) / outLen;
      duck = distOutside > 140;
    }
  }
  const targetScaleY = duck ? 0.14 : 1.0;
  const prevCutaway =
    typeof pivot.userData.cutawayScaleY === 'number'
      ? (pivot.userData.cutawayScaleY as number)
      : pivot.scale.y;
  const nextCutaway = prevCutaway + (targetScaleY - prevCutaway) * lerpAmt;
  pivot.userData.cutawayScaleY = nextCutaway;
  pivot.scale.y = nextCutaway;
  topCap.visible = nextCutaway > 0.72;
}

/** Resolves the live cutaway scale (`0.14..1.0`) of the wall supporting `(canonX, canonY)`. */
export function queryWallCutawayScaleAt(
  pool: ReadonlyMap<string, { pivot: THREE.Group }>,
  panelById: ReadonlyMap<string, RoomWallPanel>,
  canonX: number,
  canonY: number,
  wall?: WallSide
): number {
  if (wall) {
    const direct = pool.get(`wall_${wall}`);
    if (direct) {
      return typeof direct.pivot.userData.cutawayScaleY === 'number'
        ? (direct.pivot.userData.cutawayScaleY as number)
        : direct.pivot.scale.y;
    }
  }
  let bestDist = 72;
  let bestScale = 1;
  for (const [id, entry] of pool.entries()) {
    const p = panelById.get(id);
    if (!p) continue;
    const tx = Math.cos(p.rotationY);
    const ty = -Math.sin(p.rotationY);
    const nx = Math.sin(p.rotationY);
    const ny = Math.cos(p.rotationY);
    const dx = canonX - p.x;
    const dy = canonY - p.y;
    const along = dx * tx + dy * ty;
    if (Math.abs(along) > p.length * 0.5 + 32) continue;
    const perp = Math.abs(dx * nx + dy * ny);
    if (perp < bestDist) {
      bestDist = perp;
      bestScale =
        typeof entry.pivot.userData.cutawayScaleY === 'number'
          ? (entry.pivot.userData.cutawayScaleY as number)
          : entry.pivot.scale.y;
    }
  }
  return bestScale;
}
