import * as THREE from 'three';
import {
  buildGrayBytes,
  buildNormalBytesFromHeight,
  configureColorTex,
  configureDataTex,
  StylizedPbrTextureSet,
} from './world1StylizedPbrMaps';
import {
  acquireCachedPbrSet,
  getEffectiveMaxAnisotropy,
  loadCachedImageElement,
} from './cache/pbrTextureCache';

export function canvasToNormalizedField(
  canvas: HTMLCanvasElement,
  targetSize = 128
): Float32Array {
  const small = document.createElement('canvas');
  small.width = targetSize;
  small.height = targetSize;
  const ctx = small.getContext('2d');
  const out = new Float32Array(targetSize * targetSize);
  if (!ctx) {
    out.fill(0.5);
    return out;
  }
  ctx.drawImage(canvas, 0, 0, targetSize, targetSize);
  const data = ctx.getImageData(0, 0, targetSize, targetSize).data;
  for (let i = 0; i < out.length; i++) {
    out[i] = data[i * 4] / 255;
  }
  return out;
}

export function finalizeWorld7PbrSet(
  albedoCanvas: HTMLCanvasElement,
  heightCanvas: HTMLCanvasElement,
  roughCanvas: HTMLCanvasElement,
  maxAnisotropy: number,
  normalStrength = 2.0,
  repeat = true
): StylizedPbrTextureSet {
  const aniso = getEffectiveMaxAnisotropy(maxAnisotropy);
  const map = configureColorTex(albedoCanvas, repeat, aniso);
  map.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;

  const fieldSize = 128;
  const heightField = canvasToNormalizedField(heightCanvas, fieldSize);
  const roughField = canvasToNormalizedField(roughCanvas, fieldSize);
  const normalBytes = buildNormalBytesFromHeight(
    heightField,
    fieldSize,
    fieldSize,
    normalStrength,
    repeat,
    repeat
  );
  const roughBytes = buildGrayBytes(roughField, fieldSize, fieldSize);
  const normalMap = configureDataTex(normalBytes, fieldSize, fieldSize, repeat, repeat, aniso);
  const roughnessMap = configureDataTex(roughBytes, fieldSize, fieldSize, repeat, repeat, aniso);

  return {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

export function makeSeededRand(seedInit: number): () => number {
  let seed = seedInit;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export function acquireCachedWorld7PbrSet(
  key: string,
  maxAnisotropy: number,
  factory: (aniso: number) => StylizedPbrTextureSet
): StylizedPbrTextureSet {
  const aniso = getEffectiveMaxAnisotropy(maxAnisotropy);
  return acquireCachedPbrSet(`w7|${key}|${aniso}`, () => factory(aniso));
}

export function applyCachedOverlayToBaseCanvas(
  url: string,
  draw: (img: HTMLImageElement) => void
): void {
  void loadCachedImageElement(url).then((img) => {
    if (!img) return;
    draw(img);
  });
}
