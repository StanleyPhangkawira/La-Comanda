export type DevicePerfTier = 'HIGH' | 'BALANCED' | 'LOW_POWER';

export interface DevicePerfProfile {
  tier: DevicePerfTier;
  maxPixelRatio: number;
  antialias: boolean;
  shadowMapSize: number;
  maxAnisotropy: number;
  /** Max cached paper-doll character bundles in GPU VRAM (LRU evicted). */
  paperDollCacheLimit: number;
  /** Whether CSS backdrop-blur over WebGL is safe on this device GPU. */
  allowBackdropBlur: boolean;
}

const PROFILES: Record<DevicePerfTier, DevicePerfProfile> = {
  HIGH: {
    tier: 'HIGH',
    maxPixelRatio: 2,
    antialias: true,
    shadowMapSize: 2048,
    maxAnisotropy: 8,
    paperDollCacheLimit: 120,
    allowBackdropBlur: true,
  },
  BALANCED: {
    tier: 'BALANCED',
    maxPixelRatio: 1.25,
    antialias: false,
    shadowMapSize: 1024,
    maxAnisotropy: 4,
    paperDollCacheLimit: 64,
    allowBackdropBlur: true,
  },
  LOW_POWER: {
    tier: 'LOW_POWER',
    maxPixelRatio: 1,
    antialias: false,
    shadowMapSize: 512,
    maxAnisotropy: 2,
    paperDollCacheLimit: 40,
    allowBackdropBlur: false,
  },
};

let cachedProfile: DevicePerfProfile | null = null;

/**
 * Classifies the host device into HIGH, BALANCED, or LOW_POWER so WebGL DPR,
 * shadow maps, anisotropy, and VRAM caches scale cleanly across desktops and phones
 * without changing gameplay or character visuals.
 */
export function getDevicePerfProfile(isSoftwareGl = false): DevicePerfProfile {
  if (isSoftwareGl) return PROFILES.LOW_POWER;
  if (cachedProfile) return cachedProfile;

  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return PROFILES.HIGH;
  }

  const ua = navigator.userAgent || '';
  const isMobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const cores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : 8;
  const memGb =
    typeof (navigator as Navigator & { deviceMemory?: number }).deviceMemory === 'number'
      ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory!
      : 8;

  let tier: DevicePerfTier = 'HIGH';
  if (memGb <= 2 || cores <= 2) {
    tier = 'LOW_POWER';
  } else if (isMobileUa) {
    tier = memGb <= 4 || cores <= 4 ? 'LOW_POWER' : 'BALANCED';
  } else if (memGb <= 4 || cores <= 4) {
    tier = 'BALANCED';
  }

  cachedProfile = PROFILES[tier];
  if (typeof document !== 'undefined' && !cachedProfile.allowBackdropBlur) {
    document.documentElement.classList.add('perf-low-power');
  }
  return cachedProfile;
}
