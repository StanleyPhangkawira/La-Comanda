import * as THREE from 'three';
import { DEFAULT_ROOM_LOOK_CONFIG, RoomLookConfig } from '../../utils/roomLookConfig';
import {
  getEffectiveStageRoomLookConfig,
  getRoomLookLabVisibility,
  getRoomLookRevision,
  hasPerfStatsListeners,
  publishRendererPerfStats,
} from '../../state/roomLookStore';
import type { PbrLightingRigHandle } from './pbrLightingRig';
import type { StagePostProcessingHandle } from './stage/stagePostProcessing';
import { ActiveStageHandles, IS_SOFTWARE_GL } from './stage/stageTypes';
import { getDevicePerfProfile } from '../../utils/devicePerfTier';
import {
  repaintCheckeredCeramicCanvas,
  repaintStylizedWoodWallCanvas,
} from './world1StylizedPbrMaps';
import {
  repaintStylizedCarpetByTier,
  repaintStylizedCenterRugCanvas,
  repaintStylizedDiningTileByTier,
} from './world1StylizedUpgradeMaps';

function shiftHexColor(hex: string, deltaL: number): THREE.Color {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0.03, Math.min(0.95, hsl.l + deltaL)));
  return c;
}

function getCanvasFromTexture(tex: THREE.Texture | null | undefined): HTMLCanvasElement | null {
  if (!tex || !tex.image) return null;
  const img = tex.image as unknown;
  if (typeof HTMLCanvasElement !== 'undefined' && img instanceof HTMLCanvasElement) {
    return img;
  }
  return null;
}

const _tmpRendererSize = new THREE.Vector2();

function isDefaultLookVisualConfig(look: RoomLookConfig): boolean {
  return (
    look.diningTileLight === DEFAULT_ROOM_LOOK_CONFIG.diningTileLight &&
    look.diningTileDark === DEFAULT_ROOM_LOOK_CONFIG.diningTileDark &&
    look.diningGrout === DEFAULT_ROOM_LOOK_CONFIG.diningGrout &&
    look.kitchenTileLight === DEFAULT_ROOM_LOOK_CONFIG.kitchenTileLight &&
    look.kitchenTileDark === DEFAULT_ROOM_LOOK_CONFIG.kitchenTileDark &&
    look.kitchenGrout === DEFAULT_ROOM_LOOK_CONFIG.kitchenGrout &&
    look.carpetColor === DEFAULT_ROOM_LOOK_CONFIG.carpetColor &&
    look.carpetStitchColor === DEFAULT_ROOM_LOOK_CONFIG.carpetStitchColor &&
    look.wallPlankColor === DEFAULT_ROOM_LOOK_CONFIG.wallPlankColor &&
    look.wallPanelColor === DEFAULT_ROOM_LOOK_CONFIG.wallPanelColor &&
    look.wallTrimColor === DEFAULT_ROOM_LOOK_CONFIG.wallTrimColor &&
    look.wallCapColor === DEFAULT_ROOM_LOOK_CONFIG.wallCapColor
  );
}

export interface RoomLookLiveTracker {
  syncFrame: (params: {
    scene: THREE.Scene;
    renderer: THREE.WebGLRenderer;
    postProcessing?: StagePostProcessingHandle | null;
    pbrRig: PbrLightingRigHandle;
    handles: ActiveStageHandles;
    isExperimental: boolean;
    isOutage: boolean;
    dt: number;
    elapsedSec: number;
    layoutKey: string;
    hasDynamicMovers: boolean;
    hasRealTimeMovers?: boolean;
  }) => void;
  invalidate: () => void;
}

/**
 * Applies `RoomLookConfig` changes to the live Three.js stage in place at 60fps:
 * - Uniforms (lights, tone mapping, exposure, roughness, normalScale, envMapIntensity, bloom, DPR)
 *   update instantaneously with 0ms texture work.
 * - Albedo color pickers (dining tiles, kitchen tiles, carpet, wood walls) repaint ONLY their
 *   2D `<canvas>` (~1ms) without regenerating normal/roughness DataTextures or rebuilding meshes!
 * - Also drives static shadow-map caching & optional live FPS/draw-call telemetry for 3D Look Lab.
 */
export function createRoomLookLiveTracker(
  onRenderScaleCeilingChange?: (dpr: number) => void
): RoomLookLiveTracker {
  let lastAppliedRev = -1;
  let lastAppliedLayoutKey = '';
  let lastRoomObj: unknown = null;
  let lastArchObj: unknown = null;
  let lastOutage = false;
  let lastDiningColorSig = '';
  let lastKitchenColorSig = '';
  let lastCarpetColorSig = '';
  let lastWallColorSig = '';
  let lastRenderScale = -1;

  // Perf monitor accumulator (zero work unless 3D Look Lab HUD is subscribed)
  let perfFrames = 0;
  let perfElapsed = 0;

  const applyLookToScene = (
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    postProcessing: StagePostProcessingHandle | null | undefined,
    pbrRig: PbrLightingRigHandle,
    handles: ActiveStageHandles,
    look: RoomLookConfig,
    isOutage: boolean,
    forceTextureCheck: boolean
  ) => {
    const dims = handles.room?.getLatestDims?.() ?? handles.room?.dims;
    pbrRig.applyLookOverrides(look, {
      isOutage,
      isSoftwareGl: IS_SOFTWARE_GL,
      roomWidth: dims?.width,
      roomDepth: dims?.depth,
    });

    postProcessing?.configureBloom({
      enabled: look.bloomEnabled,
      strength: look.bloomStrength,
      radius: look.bloomRadius,
      threshold: look.bloomThreshold,
    });

    // Live DPR / Render Scale ceiling update (respecting device performance tier without crushing Retina sharpness)
    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const perfMaxDpr = getDevicePerfProfile(IS_SOFTWARE_GL).maxPixelRatio;
    const baseDpr = Math.min(rawDpr, perfMaxDpr);
    const targetDpr = Math.max(0.5, Math.min(2.0, baseDpr * look.renderScale));
    if (Math.abs(targetDpr - lastRenderScale) > 0.02) {
      lastRenderScale = targetDpr;
      renderer.setPixelRatio(targetDpr);
      renderer.getSize(_tmpRendererSize);
      postProcessing?.setSize(_tmpRendererSize.x, _tmpRendererSize.y);
      onRenderScaleCeilingChange?.(targetDpr);
    }

    const diningSig = `${look.diningTileLight}|${look.diningTileDark}|${look.diningGrout}`;
    const kitchenSig = `${look.kitchenTileLight}|${look.kitchenTileDark}|${look.kitchenGrout}`;
    const carpetSig = `${look.carpetColor}|${look.carpetStitchColor}`;
    const wallSig = `${look.wallPlankColor}|${look.wallPanelColor}|${look.wallTrimColor}|${look.wallCapColor}`;

    // Skip repainting freshly cached procedural PBR canvases when Look Lab is untouched default
    const isUntouchedDefault = forceTextureCheck && lastAppliedRev === 0 && isDefaultLookVisualConfig(look);
    const repaintDining = !isUntouchedDefault && (forceTextureCheck || diningSig !== lastDiningColorSig);
    const repaintKitchen = !isUntouchedDefault && (forceTextureCheck || kitchenSig !== lastKitchenColorSig);
    const repaintCarpet = !isUntouchedDefault && (forceTextureCheck || carpetSig !== lastCarpetColorSig);
    const repaintWall = !isUntouchedDefault && (forceTextureCheck || wallSig !== lastWallColorSig);

    const visitedMats = new Set<THREE.Material>();
    const visitedCanvases = new Set<HTMLCanvasElement>();

    const updateMaterial = (mat: THREE.Material) => {
      if (visitedMats.has(mat)) return;
      visitedMats.add(mat);
      const role = mat.userData?.lookRole as string | undefined;
      if (!role) return;

      if (mat instanceof THREE.MeshStandardMaterial) {
        const allowW1ColorOverride = mat.userData?.isWorld1Theme !== false;
        if (role === 'diningFloor') {
          mat.roughness = look.diningRoughness;
          mat.metalness = look.diningMetalness;
          mat.envMapIntensity = look.diningEnvIntensity;
          mat.normalScale.set(look.diningNormalScale, look.diningNormalScale);
          if (repaintDining && allowW1ColorOverride && mat.map) {
            const c = getCanvasFromTexture(mat.map);
            if (c && !visitedCanvases.has(c)) {
              visitedCanvases.add(c);
              repaintStylizedDiningTileByTier(
                c,
                look.diningTileLight,
                look.diningTileDark,
                look.diningGrout,
                Boolean(mat.userData?.isFloorUpgraded)
              );
              mat.map.needsUpdate = true;
            }
          }
        } else if (role === 'kitchenFloor') {
          mat.roughness = look.kitchenRoughness;
          mat.envMapIntensity = look.kitchenEnvIntensity;
          if (repaintKitchen && allowW1ColorOverride && mat.map) {
            const c = getCanvasFromTexture(mat.map);
            if (c && !visitedCanvases.has(c)) {
              visitedCanvases.add(c);
              repaintCheckeredCeramicCanvas(
                c,
                look.kitchenTileLight,
                look.kitchenTileDark,
                look.kitchenGrout
              );
              mat.map.needsUpdate = true;
            }
          }
        } else if (role === 'waitingCarpet') {
          mat.roughness = look.carpetRoughness;
          mat.normalScale.set(look.carpetNormalScale, look.carpetNormalScale);
          if (repaintCarpet && allowW1ColorOverride && mat.map) {
            const c = getCanvasFromTexture(mat.map);
            if (c && !visitedCanvases.has(c)) {
              visitedCanvases.add(c);
              repaintStylizedCarpetByTier(
                c,
                look.carpetColor,
                look.carpetStitchColor,
                Boolean(mat.userData?.isCarpetUpgraded)
              );
              mat.map.needsUpdate = true;
            }
          }
        } else if (role === 'centerRug') {
          mat.roughness = look.carpetRoughness;
          mat.normalScale.set(look.carpetNormalScale, look.carpetNormalScale);
          if (repaintCarpet && allowW1ColorOverride && mat.map) {
            const c = getCanvasFromTexture(mat.map);
            if (c && !visitedCanvases.has(c)) {
              visitedCanvases.add(c);
              repaintStylizedCenterRugCanvas(c, look.carpetColor, look.carpetStitchColor);
              mat.map.needsUpdate = true;
            }
          }
        } else if (role === 'woodWall') {
          mat.roughness = look.wallRoughness;
          mat.metalness = look.wallMetalness;
          mat.envMapIntensity = look.wallEnvIntensity;
          mat.normalScale.set(look.wallNormalScale, look.wallNormalScale);
          if (repaintWall && mat.map) {
            const c = getCanvasFromTexture(mat.map);
            if (c && !visitedCanvases.has(c)) {
              visitedCanvases.add(c);
              repaintStylizedWoodWallCanvas(c, {
                plank: look.wallPlankColor,
                panel: look.wallPanelColor,
                trim: look.wallTrimColor,
                cap: look.wallCapColor,
              });
              mat.map.needsUpdate = true;
            }
          }
        } else if (role === 'wallTrimMain') {
          mat.color.set(look.wallTrimColor);
          mat.roughness = Math.max(0.12, Math.min(0.95, look.wallRoughness * 0.4));
          mat.metalness = look.wallMetalness;
          mat.envMapIntensity = look.wallEnvIntensity;
        } else if (role === 'wallTrimLight') {
          mat.color.copy(shiftHexColor(look.wallTrimColor, 0.1));
          mat.roughness = Math.max(0.1, Math.min(0.92, look.wallRoughness * 0.34));
          mat.envMapIntensity = look.wallEnvIntensity * 1.1;
        } else if (role === 'wallTrimDark') {
          mat.color.copy(shiftHexColor(look.wallTrimColor, -0.14));
          mat.roughness = Math.max(0.16, Math.min(0.96, look.wallRoughness * 0.5));
          mat.envMapIntensity = look.wallEnvIntensity * 0.65;
        } else if (role === 'backsplash') {
          mat.color.set(look.backsplashTint);
          mat.roughness = look.backsplashRoughness;
          mat.normalScale.set(look.backsplashNormalScale, look.backsplashNormalScale);
        } else if (role === 'hoodBody') {
          mat.color.set(look.hoodColor);
          mat.roughness = look.hoodRoughness;
          mat.metalness = look.hoodMetalness;
        } else if (role === 'hoodDark') {
          mat.color.copy(shiftHexColor(look.hoodColor, -0.12));
          mat.roughness = Math.min(0.95, look.hoodRoughness + 0.06);
          mat.metalness = Math.max(0, look.hoodMetalness - 0.04);
        } else if (role === 'hoodBrass') {
          mat.color.set(look.hoodBrassColor);
          mat.roughness = Math.max(0.08, look.hoodRoughness - 0.04);
          mat.metalness = Math.min(1, look.hoodMetalness + 0.08);
        } else if (role === 'windowGlass') {
          mat.emissiveIntensity = look.windowGlassGlow;
        }
      } else if (mat instanceof THREE.MeshBasicMaterial) {
        if (role === 'sconceHalo') {
          mat.color.set(look.sconceGlowColor);
          mat.userData.lookOpacity = look.sconceHaloOpacity;
        } else if (role === 'sconceCone') {
          mat.color.set(look.sconceGlowColor);
          mat.userData.lookOpacity = look.sconceConeOpacity;
        } else if (role === 'sconceBulb') {
          mat.userData.lookBulbBoost = look.sconceBulbBoost;
        } else if (role === 'windowHalo') {
          mat.userData.lookOpacity = look.windowHaloOpacity;
        } else if (role === 'windowBeam') {
          mat.userData.lookOpacity = look.sunbeamOpacity;
        } else if (role === 'floorPools') {
          mat.opacity = Math.max(0, Math.min(2, look.floorPoolsOpacity));
          mat.visible = look.floorPoolsOpacity > 0.01;
        } else if (role === 'floorAo') {
          mat.opacity = Math.max(0, Math.min(2, look.floorAoOpacity));
          mat.visible = look.floorAoOpacity > 0.01;
        }
      }
    };

    scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (Array.isArray(obj.material)) {
        obj.material.forEach(updateMaterial);
      } else if (obj.material) {
        updateMaterial(obj.material);
      }
    });

    if (handles.archProps) {
      const vis = getRoomLookLabVisibility();
      const applyToggle = (child: THREE.Object3D, show: boolean) => {
        if (!show) {
          if (child.userData.preLabVisible === undefined) {
            child.userData.preLabVisible = child.visible;
          }
          child.visible = false;
        } else if (child.userData.preLabVisible !== undefined) {
          child.visible = Boolean(child.userData.preLabVisible);
          delete child.userData.preLabVisible;
        }
      };
      handles.archProps.group.children.forEach((child) => {
        const n = child.name;
        if (n.includes('_plaque_')) applyToggle(child, vis.showWallArt);
        else if (n === 'stylized_wall_trim_3d') applyToggle(child, vis.showWallTrim);
        else if (n.startsWith('planter_3d_')) applyToggle(child, vis.showPlanters);
        else if (n === 'cocina_range_hood') applyToggle(child, vis.showHood);
        else if (n.startsWith('window_3d_')) applyToggle(child, vis.showWindows);
        else if (n.includes('_sconce_')) applyToggle(child, vis.showSconces);
      });
    }

    lastDiningColorSig = diningSig;
    lastKitchenColorSig = kitchenSig;
    lastCarpetColorSig = carpetSig;
    lastWallColorSig = wallSig;
    pbrRig.markShadowsDirty();
  };

  const syncFrame: RoomLookLiveTracker['syncFrame'] = ({
    scene,
    renderer,
    postProcessing,
    pbrRig,
    handles,
    isExperimental,
    isOutage,
    dt,
    layoutKey,
  }) => {
    const isStylizedPbr = Boolean(handles.mats?.stylizedPbr && !isExperimental);
    if (isStylizedPbr) {
      const lookRev = getRoomLookRevision();
      const rebuiltScene =
        handles.room !== lastRoomObj ||
        handles.archProps !== lastArchObj ||
        layoutKey !== lastAppliedLayoutKey;
      if (lookRev !== lastAppliedRev || rebuiltScene || isOutage !== lastOutage) {
        const isFirstDefaultMount =
          rebuiltScene && lookRev === 0 && lastAppliedRev <= 0 && !hasPerfStatsListeners();
        lastAppliedRev = lookRev;
        lastAppliedLayoutKey = layoutKey;
        lastRoomObj = handles.room;
        lastArchObj = handles.archProps;
        lastOutage = isOutage;
        const look = getEffectiveStageRoomLookConfig();
        // Fast path: when Look Lab is untouched default and room just rebuilt, Effect 4
        // already applied default lighting and cached PBR maps already have default colors —
        // only sync renderScale & bloom without a full-scene traverse or 4x canvas repaint!
        if (isFirstDefaultMount && look === DEFAULT_ROOM_LOOK_CONFIG) {
          postProcessing?.configureBloom({
            enabled: look.bloomEnabled,
            strength: look.bloomStrength,
            radius: look.bloomRadius,
            threshold: look.bloomThreshold,
          });
          const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
          const perfMaxDpr = getDevicePerfProfile(IS_SOFTWARE_GL).maxPixelRatio;
          const targetDpr = Math.max(0.5, Math.min(2.0, Math.min(rawDpr, perfMaxDpr) * look.renderScale));
          if (Math.abs(targetDpr - lastRenderScale) > 0.02) {
            lastRenderScale = targetDpr;
            renderer.setPixelRatio(targetDpr);
            renderer.getSize(_tmpRendererSize);
            postProcessing?.setSize(_tmpRendererSize.x, _tmpRendererSize.y);
            onRenderScaleCeilingChange?.(targetDpr);
          }
        } else {
          applyLookToScene(
            scene,
            renderer,
            postProcessing,
            pbrRig,
            handles,
            look,
            isOutage,
            rebuiltScene
          );
        }
      }
    }

    if (hasPerfStatsListeners()) {
      perfFrames += 1;
      perfElapsed += dt;
      if (perfElapsed >= 0.3) {
        const fps = Math.round(perfFrames / perfElapsed);
        const frameMs = Math.round((perfElapsed / perfFrames) * 10000) / 10;
        publishRendererPerfStats({
          fps,
          frameMs,
          drawCalls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          activeLights: pbrRig.getActiveLightCount(),
          dpr: Math.round(renderer.getPixelRatio() * 100) / 100,
          bloomActive: Boolean(postProcessing?.isBloomActive()),
        });
        perfFrames = 0;
        perfElapsed = 0;
      }
    }
  };

  return {
    syncFrame,
    invalidate: () => {
      lastAppliedRev = -1;
    },
  };
}
