import * as THREE from 'three';
import {
  Diorama2DThemeSpec,
  getDioramaThemeForWorld,
} from '../diorama2d/diorama2dThemes';
import {
  createStylizedPbrSolidMaterial,
  getStylizedExtrudeOptions,
} from './world1StylizedPbr';
import { createStylizedSunnyWindowGlassTexture } from './world1StylizedTextures';

export type World1SolidMaterial = THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;

export interface World1UnlitMaterialPool {
  getSolid: (hex: string, opacity?: number) => World1SolidMaterial;
  getAdditive: (
    hex: string,
    opacity: number,
    map?: THREE.Texture | null
  ) => THREE.MeshBasicMaterial;
  stylizedPbr?: boolean;
  warmGlowTex: THREE.CanvasTexture;
  windowGlowTex: THREE.CanvasTexture;
  sunbeamTex: THREE.CanvasTexture;
  softShadowTex: THREE.CanvasTexture;
  sparkGlowTex: THREE.CanvasTexture;
  skyGlassTex: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Creates an extruded chunky rounded rectangular 3D block standing vertically along Y
 * (footprint width W along X, depth D along Z, height H from y = 0..H).
 * Matches World 1's lineless rounded SVG furniture and counter silhouettes.
 */
export function createRoundedBlockGeo(
  width: number,
  height: number,
  depth: number,
  radius: number,
  curveSegments = 8
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const r = Math.min(radius, hw * 0.92, hd * 0.92);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const geo = new THREE.ExtrudeGeometry(
    shape,
    getStylizedExtrudeOptions(width, height, depth, r, curveSegments)
  );
  // ExtrudeGeometry extrudes along +Z; rotate -90° around X so extrusion goes upward (+Y)
  geo.rotateX(-Math.PI / 2);
  // Shift slightly so Y runs cleanly from 0 to +height
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return geo;
}

/**
 * Creates a chamfered octagonal 3D block standing vertically along Y (y = 0..height).
 * Matches World 2, World 3, and World 9 upgraded octagonal dining tables in SVG mode.
 */
export function createOctagonBlockGeo(
  width: number,
  height: number,
  depth: number,
  chamfer = 14
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const c = Math.min(chamfer, hw * 0.48, hd * 0.48);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + c, -hd);
  shape.lineTo(hw - c, -hd);
  shape.lineTo(hw, -hd + c);
  shape.lineTo(hw, hd - c);
  shape.lineTo(hw - c, hd);
  shape.lineTo(-hw + c, hd);
  shape.lineTo(-hw, hd - c);
  shape.lineTo(-hw, -hd + c);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(
    shape,
    getStylizedExtrudeOptions(width, height, depth, c, 2)
  );
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return geo;
}

/**
 * Creates a clean hollow perimeter inlay rim (rounded-rect or octagonal) standing along Y,
 * used for world-upgraded tabletop borders and Stylist double gold trim piping.
 */
export function createBorderRimGeo(
  width: number,
  height: number,
  depth: number,
  radius: number,
  thickness: number,
  isOctagon = false
): THREE.BufferGeometry {
  const buildPath = (w: number, d: number, r: number, oct: boolean) => {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const path = new THREE.Path();
    if (oct) {
      const c = Math.min(r, hw * 0.48, hd * 0.48);
      path.moveTo(-hw + c, -hd);
      path.lineTo(hw - c, -hd);
      path.lineTo(hw, -hd + c);
      path.lineTo(hw, hd - c);
      path.lineTo(hw - c, hd);
      path.lineTo(-hw + c, hd);
      path.lineTo(-hw, hd - c);
      path.lineTo(-hw, -hd + c);
      path.closePath();
      return path;
    }
    const rad = Math.min(r, hw * 0.92, hd * 0.92);
    path.moveTo(-hw + rad, -hd);
    path.lineTo(hw - rad, -hd);
    path.quadraticCurveTo(hw, -hd, hw, -hd + rad);
    path.lineTo(hw, hd - rad);
    path.quadraticCurveTo(hw, hd, hw - rad, hd);
    path.lineTo(-hw + rad, hd);
    path.quadraticCurveTo(-hw, hd, -hw, hd - rad);
    path.lineTo(-hw, -hd + rad);
    path.quadraticCurveTo(-hw, -hd, -hw + rad, -hd);
    return path;
  };

  const outerPath = buildPath(width, depth, radius, isOctagon);
  const shape = new THREE.Shape(outerPath.getPoints(isOctagon ? 1 : 6));
  const innerW = Math.max(8, width - thickness * 2);
  const innerD = Math.max(8, depth - thickness * 2);
  const innerR = Math.max(2, radius - thickness);
  const holePath = buildPath(innerW, innerD, innerR, isOctagon);
  shape.holes.push(holePath);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 6,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return geo;
}

/**
 * Creates a rounded flat wall-mounted plaque/panel extruded along +Z (facing into the room).
 */
export function createWallRoundedPanelGeo(
  width: number,
  height: number,
  thickness: number,
  radius: number,
  curveSegments = 8
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw * 0.92, hh * 0.92);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  return new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments,
  });
}

function makeRadialCanvasTexture(
  stops: Array<[number, string]>,
  size = 128
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size * 0.5;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    for (const [offset, color] of stops) {
      grad.addColorStop(offset, color);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSunbeamCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradY = ctx.createLinearGradient(0, 0, 0, 256);
    gradY.addColorStop(0, 'rgba(255, 251, 224, 0.52)');
    gradY.addColorStop(0.42, 'rgba(224, 248, 255, 0.24)');
    gradY.addColorStop(1, 'rgba(224, 248, 255, 0.0)');
    ctx.fillStyle = gradY;
    ctx.fillRect(0, 0, 128, 256);

    // Soft feathered vertical edges so beams look gentle and diffused
    ctx.globalCompositeOperation = 'destination-in';
    const gradX = ctx.createLinearGradient(0, 0, 128, 0);
    gradX.addColorStop(0, 'rgba(0,0,0,0)');
    gradX.addColorStop(0.18, 'rgba(0,0,0,1)');
    gradX.addColorStop(0.82, 'rgba(0,0,0,1)');
    gradX.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradX;
    ctx.fillRect(0, 0, 128, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSkyGlassTexture(
  skyTop: string,
  skyBottom: string,
  isStarry = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, skyTop);
    grad.addColorStop(1, skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    if (isStarry) {
      ctx.fillStyle = '#FEF9C3';
      const stars: Array<[number, number, number]> = [
        [44, 62, 3.5],
        [190, 88, 3],
        [120, 140, 4.5],
        [68, 210, 2.5],
        [206, 240, 3.5],
        [152, 310, 2.8],
        [84, 370, 3.2],
        [188, 415, 2.6],
      ];
      stars.forEach(([sx, sy, r]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Crisp diagonal window glass sheen matching WorldWindowArtSVG
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(94, 0);
    ctx.lineTo(0, 220);
    ctx.lineTo(0, 118);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.beginPath();
    ctx.moveTo(118, 0);
    ctx.lineTo(146, 0);
    ctx.lineTo(0, 326);
    ctx.lineTo(0, 280);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Exact-palette unlit material pool for Worlds 1-12 3D props.
 * Uses THREE.MeshBasicMaterial (with NoToneMapping on the renderer) so every color
 * matches WORLD_THEMES[worldNumber] pixel-for-pixel, plus soft additive glow textures
 * exclusively for glowing windows, wall sconces, and active outage electric arcs.
 */
export function createWorld1MaterialPool(
  theme: Diorama2DThemeSpec = getDioramaThemeForWorld(1),
  options?: { stylizedPbr?: boolean }
): World1UnlitMaterialPool {
  const { worldTheme } = theme;
  const stylizedPbr = Boolean(options?.stylizedPbr);
  const solidCache = new Map<string, World1SolidMaterial>();
  const additiveMaterials: THREE.MeshBasicMaterial[] = [];

  const warmGlowTex = makeRadialCanvasTexture([
    [0, 'rgba(254, 249, 195, 0.85)'],
    [0.26, 'rgba(253, 224, 71, 0.42)'],
    [0.58, 'rgba(245, 158, 11, 0.16)'],
    [1, 'rgba(245, 158, 11, 0.0)'],
  ]);

  const windowGlowTex = makeRadialCanvasTexture([
    [0, 'rgba(224, 249, 255, 0.58)'],
    [0.45, 'rgba(103, 232, 249, 0.22)'],
    [1, 'rgba(103, 232, 249, 0.0)'],
  ]);

  const sparkGlowTex = makeRadialCanvasTexture([
    [0, 'rgba(254, 249, 195, 0.95)'],
    [0.32, 'rgba(56, 189, 248, 0.55)'],
    [0.68, 'rgba(250, 204, 21, 0.22)'],
    [1, 'rgba(56, 189, 248, 0.0)'],
  ]);

  const softShadowTex = makeRadialCanvasTexture(
    stylizedPbr
      ? [
          [0, 'rgba(18, 10, 6, 0.35)'],
          [0.54, 'rgba(18, 10, 6, 0.16)'],
          [1, 'rgba(18, 10, 6, 0.0)'],
        ]
      : [
          [0, 'rgba(42, 18, 12, 0.34)'],
          [0.58, 'rgba(42, 18, 12, 0.16)'],
          [1, 'rgba(42, 18, 12, 0.0)'],
        ]
  );

  const sunbeamTex = makeSunbeamCanvasTexture();
  const skyGlassTex =
    stylizedPbr && worldTheme.windowStyle !== 'starry'
      ? createStylizedSunnyWindowGlassTexture()
      : makeSkyGlassTexture(
          worldTheme.skyTop,
          worldTheme.skyBottom,
          worldTheme.windowStyle === 'starry'
        );

  let disposed = false;
  if (
    stylizedPbr &&
    worldTheme.windowStyle !== 'starry' &&
    typeof Image !== 'undefined' &&
    typeof document !== 'undefined'
  ) {
    const vistaImg = new Image();
    vistaImg.decoding = 'async';
    vistaImg.onload = () => {
      if (disposed) return;
      const canvas = skyGlassTex.image as HTMLCanvasElement | undefined;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(vistaImg, 0, 0, canvas.width, canvas.height);
      // Soft diagonal warm glass reflection gleam over the painterly sunlit garden
      ctx.fillStyle = 'rgba(255, 252, 236, 0.24)';
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(96, 0);
      ctx.lineTo(0, 230);
      ctx.lineTo(0, 118);
      ctx.closePath();
      ctx.fill();
      skyGlassTex.needsUpdate = true;
    };
    vistaImg.src = '/assets/worlds/w1/w1_window_garden.jpg';
  }

  const getSolid = (hex: string, opacity = 1): World1SolidMaterial => {
    const key = `${hex}_${opacity.toFixed(2)}`;
    const existing = solidCache.get(key);
    if (existing) return existing;
    const mat: World1SolidMaterial = stylizedPbr
      ? createStylizedPbrSolidMaterial(hex, opacity)
      : new THREE.MeshBasicMaterial({
          color: new THREE.Color(hex),
          transparent: opacity < 1,
          opacity,
          depthWrite: opacity >= 0.99,
        });
    solidCache.set(key, mat);
    return mat;
  };

  const getAdditive = (
    hex: string,
    opacity: number,
    map: THREE.Texture | null = null
  ): THREE.MeshBasicMaterial => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(hex),
      map: map ?? undefined,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    additiveMaterials.push(mat);
    return mat;
  };

  const dispose = () => {
    disposed = true;
    solidCache.forEach((m) => m.dispose());
    solidCache.clear();
    additiveMaterials.forEach((m) => m.dispose());
    additiveMaterials.length = 0;
    warmGlowTex.dispose();
    windowGlowTex.dispose();
    sunbeamTex.dispose();
    softShadowTex.dispose();
    sparkGlowTex.dispose();
    skyGlassTex.dispose();
  };

  return {
    getSolid,
    getAdditive,
    stylizedPbr,
    warmGlowTex,
    windowGlowTex,
    sunbeamTex,
    softShadowTex,
    sparkGlowTex,
    skyGlassTex,
    dispose,
  };
}
