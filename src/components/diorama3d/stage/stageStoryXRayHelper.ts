import * as THREE from 'three';

const XRAY_FADE_OPACITY = 0.22;

function applyOpacityToObjectTree(root: THREE.Object3D, fade: boolean): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat) continue;
      if (mat.userData.__xrayBaseSaved !== true) {
        mat.userData.__xrayBaseSaved = true;
        mat.userData.__xrayBaseTransparent = mat.transparent;
        mat.userData.__xrayBaseOpacity = mat.opacity;
        mat.userData.__xrayBaseDepthWrite = mat.depthWrite;
      }
      const baseTransparent = Boolean(mat.userData.__xrayBaseTransparent);
      const baseOpacity =
        typeof mat.userData.__xrayBaseOpacity === 'number'
          ? (mat.userData.__xrayBaseOpacity as number)
          : 1;
      const baseDepthWrite =
        typeof mat.userData.__xrayBaseDepthWrite === 'boolean'
          ? (mat.userData.__xrayBaseDepthWrite as boolean)
          : true;

      if (baseOpacity <= 0.01) continue;

      const targetTransparent = fade ? true : baseTransparent;
      const targetOpacity = fade ? Math.min(baseOpacity, XRAY_FADE_OPACITY) : baseOpacity;
      const targetDepthWrite = fade ? false : baseDepthWrite;

      if (
        mat.transparent !== targetTransparent ||
        Math.abs(mat.opacity - targetOpacity) > 0.005 ||
        mat.depthWrite !== targetDepthWrite
      ) {
        mat.transparent = targetTransparent;
        mat.opacity = targetOpacity;
        mat.depthWrite = targetDepthWrite;
        mat.needsUpdate = true;
      }
    }
  });
}

/**
 * Applies smooth 60fps Story Focus X-Ray transparency (`opacity: 0.22`) to floor slabs,
 * props, wall panels, and staircases strictly above `activeStoryElevY + 32` while editing,
 * restoring original opacity/transparency cleanly when toggled off or exiting the editor.
 */
export function applyStoryXRayFadeToScene(params: {
  active: boolean;
  activeStoryElevY: number;
  storyXRayFade: boolean;
  groups: Array<THREE.Object3D | null | undefined>;
}): void {
  const { active, activeStoryElevY, storyXRayFade, groups } = params;
  const xRayEnabled = active && storyXRayFade;
  const thresholdY = activeStoryElevY + 32;

  for (let i = 0; i < groups.length; i++) {
    const grp = groups[i];
    if (!grp) continue;
    for (let c = 0; c < grp.children.length; c++) {
      const child = grp.children[c];
      const elevY =
        typeof child.userData.storyElevY === 'number'
          ? (child.userData.storyElevY as number)
          : typeof child.userData.baseY === 'number'
          ? (child.userData.baseY as number)
          : null;
      const shouldFade = xRayEnabled && elevY !== null && elevY > thresholdY;
      applyOpacityToObjectTree(child, shouldFade);
    }
  }
}
