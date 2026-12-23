import * as THREE from 'three';

export interface ExperimentalPbrFactory {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  std: (
    color: string,
    opts?: {
      roughness?: number;
      metalness?: number;
      emissive?: string;
      emissiveIntensity?: number;
      transparent?: boolean;
      opacity?: number;
      side?: THREE.Side;
    }
  ) => THREE.MeshStandardMaterial;
  glass: (
    color: string,
    opts?: {
      opacity?: number;
      roughness?: number;
      metalness?: number;
      emissive?: string;
      emissiveIntensity?: number;
      side?: THREE.Side;
    }
  ) => THREE.MeshPhysicalMaterial;
  emissive: (color: string, intensity?: number, opacity?: number) => THREE.MeshStandardMaterial;
  box: (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    opts?: { cast?: boolean; receive?: boolean; rotY?: number; rotX?: number; rotZ?: number }
  ) => THREE.Mesh;
  cyl: (
    rt: number,
    rb: number,
    h: number,
    segs: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    opts?: { cast?: boolean; receive?: boolean; rotX?: number; rotZ?: number }
  ) => THREE.Mesh;
  sphere: (
    r: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    opts?: { cast?: boolean; scale?: [number, number, number] }
  ) => THREE.Mesh;
  dispose: () => void;
}

/**
 * Shared PBR geometry/material builder with automatic shadow flags & clean disposal
 * for all 5 bespoke experimental 3D worlds and custom Room Editor props/elevations.
 */
export function createExperimentalPbrFactory(): ExperimentalPbrFactory {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const std: ExperimentalPbrFactory['std'] = (color, opts = {}) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        roughness: opts.roughness ?? 0.62,
        metalness: opts.metalness ?? 0.12,
        emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
        emissiveIntensity: opts.emissiveIntensity ?? 0,
        transparent: opts.transparent ?? false,
        opacity: opts.opacity ?? 1,
        side: opts.side ?? THREE.FrontSide,
      })
    );

  const glass: ExperimentalPbrFactory['glass'] = (color, opts = {}) =>
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(color),
        roughness: opts.roughness ?? 0.08,
        metalness: opts.metalness ?? 0.06,
        // Avoid transmission > 0 which forces Three.js to allocate a full-screen FBO and
        // render the entire opaque scene twice every frame; clearcoat preserves crisp glass sheen.
        transmission: 0,
        clearcoat: 0.85,
        clearcoatRoughness: 0.08,
        reflectivity: 0.9,
        transparent: true,
        opacity: opts.opacity ?? 0.44,
        emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
        emissiveIntensity: opts.emissiveIntensity ?? 0.18,
        side: opts.side ?? THREE.DoubleSide,
        depthWrite: false,
      })
    );

  const emissive: ExperimentalPbrFactory['emissive'] = (color, intensity = 1.6, opacity = 1) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        emissive: new THREE.Color(color),
        emissiveIntensity: intensity,
        roughness: 0.25,
        metalness: 0.05,
        transparent: opacity < 1,
        opacity,
      })
    );

  const box: ExperimentalPbrFactory['box'] = (w, h, d, mat, x, y, z, opts = {}) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    if (opts.rotX) mesh.rotation.x = opts.rotX;
    if (opts.rotY) mesh.rotation.y = opts.rotY;
    if (opts.rotZ) mesh.rotation.z = opts.rotZ;
    mesh.castShadow = opts.cast ?? true;
    mesh.receiveShadow = opts.receive ?? true;
    return mesh;
  };

  const cyl: ExperimentalPbrFactory['cyl'] = (rt, rb, h, segs, mat, x, y, z, opts = {}) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rt, rb, h, segs)), mat);
    mesh.position.set(x, y, z);
    if (opts.rotX) mesh.rotation.x = opts.rotX;
    if (opts.rotZ) mesh.rotation.z = opts.rotZ;
    mesh.castShadow = opts.cast ?? true;
    mesh.receiveShadow = opts.receive ?? true;
    return mesh;
  };

  const sphere: ExperimentalPbrFactory['sphere'] = (r, mat, x, y, z, opts = {}) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r, 14, 12)), mat);
    mesh.position.set(x, y, z);
    if (opts.scale) mesh.scale.set(...opts.scale);
    mesh.castShadow = opts.cast ?? false;
    mesh.receiveShadow = false;
    return mesh;
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return { trackGeo, trackMat, std, glass, emissive, box, cyl, sphere, dispose };
}

export interface ExperimentalWorld3DHandle {
  group: THREE.Group;
  update: (elapsedSec: number, isOutage: boolean) => void;
  dispose: () => void;
}
