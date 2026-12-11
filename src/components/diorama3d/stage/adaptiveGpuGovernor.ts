import * as THREE from 'three';
import { getDevicePerfProfile } from '../../../utils/devicePerfTier';
import type { StagePostProcessingHandle } from './stagePostProcessing';

export interface AdaptiveGpuGovernorHandle {
  /** Updates the user/look requested DPR ceiling (e.g. from RoomLookConfig.renderScale). */
  setCeilingDpr: (requestedDpr: number) => void;
  /** Call once per rendered frame with real wall-clock dt (seconds) and mover state. */
  recordFrame: (params: {
    renderer: THREE.WebGLRenderer;
    postProcessing?: StagePostProcessingHandle | null;
    rawFrameMs: number;
    hasRealTimeMovers: boolean;
    markShadowsDirty: () => void;
  }) => void;
  getCurrentDpr: () => number;
}

const _tmpSize = new THREE.Vector2();

/**
 * Invisible behind-the-scenes Adaptive Mobile GPU Frame-Budget Governor:
 * - Preserves full crisp Retina/mobile resolution during normal 60–120 FPS gameplay.
 * - Only trims internal DPR gently (never below crisp 1.0x / 1.25–1.5x Retina floors)
 *   if frame times genuinely fall below ~50 FPS for sustained periods, recovering smoothly
 *   once GPU headroom returns.
 * - Throttles dynamic directional shadow-map refreshes cleanly (30Hz when smooth, 15Hz under
 *   pressure, 0Hz when static) with zero blurriness or visual degradation.
 */
export function createAdaptiveGpuGovernor(
  isSoftwareGl: boolean,
  initialDpr: number
): AdaptiveGpuGovernorHandle {
  const profile = getDevicePerfProfile(isSoftwareGl);
  const rawDeviceDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const maxAllowedDpr = Math.min(rawDeviceDpr, profile.maxPixelRatio);
  const crispFloor =
    rawDeviceDpr >= 1.8
      ? profile.tier === 'HIGH'
        ? 1.5
        : profile.tier === 'BALANCED'
        ? 1.25
        : 1.0
      : 1.0;
  let ceilingDpr = Math.max(0.5, Math.min(2.0, initialDpr));
  let minDpr = Math.min(ceilingDpr, Math.min(maxAllowedDpr, crispFloor));
  let currentDpr = ceilingDpr;

  let emaFrameMs = 16.6;
  let warmupFrames = 0;
  let sinceAdjustMs = 0;
  let headroomMs = 0;
  let sinceShadowMs = 0;
  let underPressure = false;

  const applyDpr = (
    renderer: THREE.WebGLRenderer,
    postProcessing: StagePostProcessingHandle | null | undefined,
    nextDpr: number
  ) => {
    const clamped = Math.round(Math.max(minDpr, Math.min(ceilingDpr, nextDpr)) * 20) / 20;
    if (Math.abs(clamped - currentDpr) < 0.04) return;
    currentDpr = clamped;
    renderer.setPixelRatio(currentDpr);
    renderer.getSize(_tmpSize);
    postProcessing?.setSize(_tmpSize.x, _tmpSize.y);
  };

  const setCeilingDpr = (requestedDpr: number) => {
    ceilingDpr = Math.max(0.5, Math.min(2.0, requestedDpr));
    minDpr = Math.min(ceilingDpr, Math.min(maxAllowedDpr, crispFloor));
    currentDpr = ceilingDpr;
  };

  const recordFrame: AdaptiveGpuGovernorHandle['recordFrame'] = ({
    renderer,
    postProcessing,
    rawFrameMs,
    hasRealTimeMovers,
    markShadowsDirty,
  }) => {
    if (isSoftwareGl) return;

    // Ignore tab-switch or background pause spikes
    const clampedMs = Math.max(4, Math.min(60, rawFrameMs));
    warmupFrames += 1;

    if (warmupFrames <= 30) {
      emaFrameMs = emaFrameMs * 0.85 + clampedMs * 0.15;
      return;
    }

    emaFrameMs = emaFrameMs * 0.92 + clampedMs * 0.08;
    sinceAdjustMs += clampedMs;

    // Only trim resolution if real frame pacing drops below ~46 FPS sustainably (never during normal 60-120Hz!)
    const pressureThresholdMs = 22.0;
    const recoverThresholdMs = 17.5;

    if (emaFrameMs > pressureThresholdMs) {
      underPressure = true;
      headroomMs = 0;
      if (sinceAdjustMs >= 2500 && currentDpr > minDpr + 0.04) {
        sinceAdjustMs = 0;
        applyDpr(renderer, postProcessing, currentDpr - 0.1);
      }
    } else if (emaFrameMs < recoverThresholdMs) {
      underPressure = false;
      headroomMs += clampedMs;
      if (headroomMs >= 2500 && sinceAdjustMs >= 1500 && currentDpr < ceilingDpr - 0.04) {
        headroomMs = 0;
        sinceAdjustMs = 0;
        applyDpr(renderer, postProcessing, currentDpr + 0.1);
      }
    } else {
      headroomMs = Math.max(0, headroomMs - clampedMs * 0.5);
    }

    // Intelligent shadow-map refresh cadence for cached shadow maps when 3D actors walk
    // (skipped on mobile staticShadowMapOnly devices where actors use crisp grounded contact shadows)
    if (
      !profile.staticShadowMapOnly &&
      hasRealTimeMovers &&
      renderer.shadowMap.enabled &&
      !renderer.shadowMap.autoUpdate
    ) {
      sinceShadowMs += clampedMs;
      const shadowIntervalMs =
        underPressure || profile.tier === 'LOW_POWER'
          ? 50
          : profile.tier === 'HIGH'
          ? 16
          : 33;
      if (sinceShadowMs >= shadowIntervalMs) {
        sinceShadowMs = 0;
        markShadowsDirty();
      }
    }
  };

  return {
    setCeilingDpr,
    recordFrame,
    getCurrentDpr: () => currentDpr,
  };
}
