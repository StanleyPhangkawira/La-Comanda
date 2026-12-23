import * as THREE from 'three';
import { applyLockedPoseToCamera } from '../world1CameraMath';
import type { ActiveStageHandles } from './stageTypes';

const BACKDROP_OVERSCAN_FRAC = 0.16;

const BLIT_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const BLIT_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform vec4 uUvRect; // x = u0, y = v0, z = uScale, w = vScale
varying vec2 vUv;
void main() {
  vec2 sampleUv = uUvRect.xy + vUv * uUvRect.zw;
  float depthVal = texture2D(tDepth, sampleUv).r;
  if (depthVal >= 0.99999) discard;
  gl_FragColor = texture2D(tColor, sampleUv);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragDepth = depthVal;
}
`;

export interface StaticBackdropRenderParams {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  handles: ActiveStageHandles;
  cacheKey: string;
  canUseCache: boolean;
}

export interface StaticBackdropCacheHandle {
  /**
   * Renders the scene using the cached static room color+depth render target when valid,
   * or falls back seamlessly to a full live render. Returns `true` if the cached fast-path ran.
   */
  render: (params: StaticBackdropRenderParams) => boolean;
  invalidate: () => void;
  dispose: () => void;
}

/**
 * WebGL2 Static Room Backdrop (Color + Depth) Render-Target Cache for locked-camera shifts:
 * - Bakes the entire static restaurant architecture (floor, walls, rugs, wall art, windows,
 *   sconces, range hood, planters, stairs, fences, and room shadows) ONCE per layout into
 *   a 16%-overscanned HDR color + hardware depth texture.
 * - During gameplay, blits the exact pan-cropped room color + depth in 1 draw call (~0.2ms)
 *   and renders ONLY dynamic tables, stations, awnings, and characters on top with 100% real
 *   3D depth occlusion and identical tone-mapped colors.
 * - Automatically invalidates or bypasses for Orbit, Room Editor, Open-Air/Experimental worlds,
 *   power outages, bloom post-processing, or shadow-map updates.
 */
export function createStaticBackdropCache(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): StaticBackdropCacheHandle {
  const gl = renderer.getContext();
  const isWebGL2 = renderer.capabilities.isWebGL2;
  const maxTexSize = renderer.capabilities.maxTextureSize || 4096;
  const supportsFloatRT =
    isWebGL2 &&
    !isSoftwareGl &&
    Boolean(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));

  let disabled = !supportsFloatRT;
  let rt: THREE.WebGLRenderTarget | null = null;
  let bakedKey = '';
  let bakedPxW = 0;
  let bakedPxH = 0;
  let bakedOffsetX = 0;
  let bakedOffsetY = 0;
  let bakedViewW = 0;
  let bakedViewH = 0;

  const bakeCamera = new THREE.PerspectiveCamera();
  applyLockedPoseToCamera(bakeCamera);

  const blitGeo = new THREE.PlaneGeometry(2, 2);
  const blitMat = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: null },
      tDepth: { value: null },
      uUvRect: { value: new THREE.Vector4(0, 0, 1, 1) },
    },
    vertexShader: BLIT_VERTEX_SHADER,
    fragmentShader: BLIT_FRAGMENT_SHADER,
    depthTest: true,
    depthWrite: true,
    depthFunc: THREE.AlwaysDepth,
    toneMapped: true,
  });
  const blitScene = new THREE.Scene();
  const blitCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const blitQuad = new THREE.Mesh(blitGeo, blitMat);
  blitQuad.frustumCulled = false;
  blitScene.add(blitQuad);

  const drawingSize = new THREE.Vector2();
  const prevClearColor = new THREE.Color();

  const disposeRT = () => {
    if (rt) {
      rt.depthTexture?.dispose();
      rt.dispose();
      rt = null;
    }
    bakedKey = '';
    bakedPxW = 0;
    bakedPxH = 0;
  };

  let rtValidated = false;
  const prevDynVisBuf: boolean[] = [];
  const prevStaticVisBuf: boolean[] = [];
  const staticGroupsBuf: Array<THREE.Object3D | null | undefined> = new Array(7);
  const dynamicGroupsBuf: Array<THREE.Object3D | null | undefined> = new Array(10);

  const ensureRT = (pxW: number, pxH: number): boolean => {
    if (pxW <= 0 || pxH <= 0 || pxW > maxTexSize || pxH > maxTexSize) {
      return false;
    }
    if (rt && bakedPxW === pxW && bakedPxH === pxH) return true;
    disposeRT();
    rtValidated = false;
    try {
      const depthTex = new THREE.DepthTexture(pxW, pxH, THREE.UnsignedIntType);
      depthTex.minFilter = THREE.NearestFilter;
      depthTex.magFilter = THREE.NearestFilter;
      depthTex.generateMipmaps = false;

      rt = new THREE.WebGLRenderTarget(pxW, pxH, {
        type: THREE.HalfFloatType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: true,
        stencilBuffer: false,
        depthTexture: depthTex,
        samples: 0,
      });
      rt.texture.generateMipmaps = false;
      bakedPxW = pxW;
      bakedPxH = pxH;
      return true;
    } catch {
      disposeRT();
      disabled = true;
      return false;
    }
  };

  const fillStaticGroups = (h: ActiveStageHandles): Array<THREE.Object3D | null | undefined> => {
    const keepArchDynamic = Boolean(h.archProps?.hasAnimatedCustomArch);
    staticGroupsBuf[0] = h.room?.group;
    staticGroupsBuf[1] = h.floorZones?.group;
    staticGroupsBuf[2] = keepArchDynamic ? null : h.archProps?.group;
    staticGroupsBuf[3] = h.customExtrasMgr?.group;
    staticGroupsBuf[4] = h.stairsMgr?.group;
    staticGroupsBuf[5] = h.fencesMgr?.group;
    staticGroupsBuf[6] = h.shadowCatcherMgr?.group;
    return staticGroupsBuf;
  };

  const fillDynamicGroups = (h: ActiveStageHandles): Array<THREE.Object3D | null | undefined> => {
    const keepArchDynamic = Boolean(h.archProps?.hasAnimatedCustomArch);
    dynamicGroupsBuf[0] = h.tablesMgr?.group;
    dynamicGroupsBuf[1] = h.stationsMgr?.group;
    dynamicGroupsBuf[2] = h.patioAwningMgr?.group;
    dynamicGroupsBuf[3] = h.people3DMgr?.group;
    dynamicGroupsBuf[4] = h.people2DMgr?.group;
    dynamicGroupsBuf[5] = h.ghostPreviewMgr?.group;
    dynamicGroupsBuf[6] = h.tactileFxMgr?.group;
    dynamicGroupsBuf[7] = h.shapeOutlineMgr?.group;
    dynamicGroupsBuf[8] = h.hoverArrowsMgr?.group;
    dynamicGroupsBuf[9] = keepArchDynamic ? h.archProps?.group : null;
    return dynamicGroupsBuf;
  };

  const bakeStaticBackdrop = (
    scene: THREE.Scene,
    cam: THREE.PerspectiveCamera,
    handles: ActiveStageHandles,
    cacheKey: string
  ): boolean => {
    const view = cam.view;
    if (!view || !view.enabled) return false;

    renderer.getDrawingBufferSize(drawingSize);
    const screenPxW = Math.round(drawingSize.x);
    const screenPxH = Math.round(drawingSize.y);
    if (screenPxW <= 0 || screenPxH <= 0) return false;

    const scaleFactor = 1 + 2 * BACKDROP_OVERSCAN_FRAC;
    const reqPxW = Math.round(screenPxW * scaleFactor);
    const reqPxH = Math.round(screenPxH * scaleFactor);
    if (!ensureRT(reqPxW, reqPxH) || !rt) return false;

    const padW = view.width * BACKDROP_OVERSCAN_FRAC;
    const padH = view.height * BACKDROP_OVERSCAN_FRAC;
    bakedOffsetX = view.offsetX - padW;
    bakedOffsetY = view.offsetY - padH;
    bakedViewW = view.width * scaleFactor;
    bakedViewH = view.height * scaleFactor;

    bakeCamera.position.copy(cam.position);
    bakeCamera.quaternion.copy(cam.quaternion);
    bakeCamera.fov = cam.fov;
    bakeCamera.near = cam.near;
    bakeCamera.far = cam.far;
    bakeCamera.setViewOffset(
      view.fullWidth,
      view.fullHeight,
      bakedOffsetX,
      bakedOffsetY,
      bakedViewW,
      bakedViewH
    );
    bakeCamera.updateMatrixWorld(true);
    bakeCamera.updateProjectionMatrix();

    // Hide dynamic groups while preserving the freshly baked shadow map (which includes table shadows)
    const dynGroups = fillDynamicGroups(handles);
    prevDynVisBuf.length = dynGroups.length;
    for (let i = 0; i < dynGroups.length; i++) {
      prevDynVisBuf[i] = dynGroups[i] ? dynGroups[i]!.visible : false;
      if (dynGroups[i]) dynGroups[i]!.visible = false;
    }

    const prevShadowAuto = renderer.shadowMap.autoUpdate;
    const prevShadowNeeds = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = false;

    const prevTarget = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(rt);
      renderer.clear(true, true, false);
      renderer.render(scene, bakeCamera);
      // Only run synchronous gl.checkFramebufferStatus once per RT allocation (never on every rebake)
      if (!rtValidated) {
        const fbStatus = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
        if (fbStatus !== gl.FRAMEBUFFER_COMPLETE) {
          disabled = true;
          disposeRT();
          return false;
        }
        rtValidated = true;
      }
      bakedKey = cacheKey;
      return true;
    } catch {
      disabled = true;
      disposeRT();
      return false;
    } finally {
      renderer.setRenderTarget(prevTarget);
      renderer.shadowMap.autoUpdate = prevShadowAuto;
      renderer.shadowMap.needsUpdate = prevShadowNeeds;
      for (let i = 0; i < dynGroups.length; i++) {
        if (dynGroups[i]) dynGroups[i]!.visible = prevDynVisBuf[i];
      }
    }
  };

  const render: StaticBackdropCacheHandle['render'] = ({
    scene,
    camera,
    handles,
    cacheKey,
    canUseCache,
  }) => {
    if (disabled || !canUseCache || !handles.room || !camera.view?.enabled) {
      return false;
    }

    renderer.getDrawingBufferSize(drawingSize);
    const scaleFactor = 1 + 2 * BACKDROP_OVERSCAN_FRAC;
    const expectedPxW = Math.round(drawingSize.x * scaleFactor);
    const expectedPxH = Math.round(drawingSize.y * scaleFactor);
    const view = camera.view;

    const panOutOfBounds =
      !rt ||
      view.offsetX < bakedOffsetX + 0.5 ||
      view.offsetY < bakedOffsetY + 0.5 ||
      view.offsetX + view.width > bakedOffsetX + bakedViewW - 0.5 ||
      view.offsetY + view.height > bakedOffsetY + bakedViewH - 0.5;

    const shadowDirtyNow = renderer.shadowMap.enabled && renderer.shadowMap.needsUpdate;
    const needsRebake =
      !rt ||
      bakedKey !== cacheKey ||
      bakedPxW !== expectedPxW ||
      bakedPxH !== expectedPxH ||
      panOutOfBounds ||
      shadowDirtyNow;

    if (needsRebake) {
      // Only defer 1 frame when the directional shadow map itself needs a live refresh
      // (e.g. initial room mount or table unlock). For pan-bounds/door/texture rebakes,
      // bake immediately in-place so the screen never flashes between live and cached frames.
      if (shadowDirtyNow) {
        return false;
      }
      if (!bakeStaticBackdrop(scene, camera, handles, cacheKey)) {
        return false;
      }
    }

    if (!rt) return false;

    const u0 = (view.offsetX - bakedOffsetX) / bakedViewW;
    const uScale = view.width / bakedViewW;
    const v0 = (bakedOffsetY + bakedViewH - (view.offsetY + view.height)) / bakedViewH;
    const vScale = view.height / bakedViewH;

    blitMat.uniforms.tColor.value = rt.texture;
    blitMat.uniforms.tDepth.value = rt.depthTexture;
    (blitMat.uniforms.uUvRect.value as THREE.Vector4).set(u0, v0, uScale, vScale);

    // 1. Clear to exact untouched scene.background color, then blit cached static room color + exact hardware depth
    const prevAutoClear = renderer.autoClear;
    const prevBg = scene.background;
    renderer.getClearColor(prevClearColor);
    const prevClearAlpha = renderer.getClearAlpha();
    const staticGroups = fillStaticGroups(handles);
    prevStaticVisBuf.length = staticGroups.length;
    for (let i = 0; i < staticGroups.length; i++) {
      prevStaticVisBuf[i] = staticGroups[i] ? staticGroups[i]!.visible : false;
    }

    try {
      renderer.autoClear = false;
      if (prevBg instanceof THREE.Color) {
        renderer.setClearColor(prevBg, 1);
      }
      renderer.clear(true, true, false);
      renderer.render(blitScene, blitCamera);

      // 2. Render ONLY dynamic groups (tables, stations, awnings, characters) on top with real 3D depth testing
      for (let i = 0; i < staticGroups.length; i++) {
        if (staticGroups[i]) staticGroups[i]!.visible = false;
      }
      scene.background = null;
      renderer.render(scene, camera);
      return true;
    } finally {
      scene.background = prevBg;
      renderer.setClearColor(prevClearColor, prevClearAlpha);
      for (let i = 0; i < staticGroups.length; i++) {
        if (staticGroups[i]) staticGroups[i]!.visible = prevStaticVisBuf[i];
      }
      renderer.autoClear = prevAutoClear;
    }
  };

  return {
    render,
    invalidate: () => {
      bakedKey = '';
    },
    dispose: () => {
      disposeRT();
      blitGeo.dispose();
      blitMat.dispose();
    },
  };
}
