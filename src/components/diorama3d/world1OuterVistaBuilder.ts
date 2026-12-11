import * as THREE from 'three';
import { Active3DRoomDims, WORLD1_CANON_CX, WORLD1_CANON_CY } from './world1CameraMath';
import type { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';

export interface OuterVistaBackdropHandle {
  mesh: THREE.Mesh;
  updateDimsInPlace: (nextDims: Active3DRoomDims) => void;
  dispose: () => void;
}

/**
 * Paints a bright, world-tailored outdoor sky + horizon vista canvas seen through
 * pierced back-wall windows and courtyard arches.
 */
function createOuterVistaBackdropTex(
  themeId: Diorama2DThemeSpec['id'],
  skyTop: string,
  skyBottom: string
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isCoastal = themeId === 'world-5';
  const isStudioSunset = themeId === 'world-6';
  const isClockworkPlaza = themeId === 'world-3';
  const isMarketAtrium = themeId === 'world-4';

  const topCol = isCoastal
    ? '#38BDF8'
    : isStudioSunset
    ? '#F59E0B'
    : isClockworkPlaza
    ? '#93C5FD'
    : isMarketAtrium
    ? '#BAE6FD'
    : skyTop;
  const botCol = isCoastal
    ? '#E0F7FA'
    : isStudioSunset
    ? '#FDE68A'
    : isClockworkPlaza
    ? '#FEF3C7'
    : isMarketAtrium
    ? '#FEF9C3'
    : skyBottom;

  const sky = ctx.createLinearGradient(0, 0, 0, 210);
  sky.addColorStop(0, topCol);
  sky.addColorStop(1, botCol);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 256);

  // Soft sunlit clouds
  ctx.fillStyle = isStudioSunset ? 'rgba(255, 237, 213, 0.72)' : 'rgba(255, 255, 255, 0.78)';
  [
    [88, 52, 46, 16],
    [264, 38, 58, 18],
    [422, 60, 42, 14],
  ].forEach(([cx, cy, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  if (isCoastal) {
    // Sparkling Mediterranean horizon & distant sunlit headland
    const sea = ctx.createLinearGradient(0, 152, 0, 256);
    sea.addColorStop(0, '#0EA5E9');
    sea.addColorStop(0.55, '#06B6D4');
    sea.addColorStop(1, '#2DD4BF');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 152, 512, 104);

    // Distant sunny white-village headland
    ctx.fillStyle = '#38A169';
    ctx.beginPath();
    ctx.moveTo(0, 154);
    ctx.quadraticCurveTo(90, 128, 175, 154);
    ctx.closePath();
    ctx.fill();

    // Sunlit water glints
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (let i = 0; i < 18; i++) {
      const gx = (i * 59 + 18) % 480;
      const gy = 166 + (i % 5) * 16;
      ctx.fillRect(gx, gy, 18 + (i % 3) * 10, 2.5);
    }
  } else if (isStudioSunset) {
    // Golden sunset disc + warm Madrid terracotta skyline silhouette
    const sunGrad = ctx.createRadialGradient(256, 134, 8, 256, 134, 96);
    sunGrad.addColorStop(0, 'rgba(255, 251, 235, 0.95)');
    sunGrad.addColorStop(0.45, 'rgba(251, 191, 36, 0.55)');
    sunGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(140, 20, 232, 200);

    const buildings = [
      [0, 146, 64, 110],
      [62, 128, 56, 128],
      [116, 152, 74, 104],
      [188, 118, 62, 138],
      [248, 140, 80, 116],
      [326, 122, 68, 134],
      [392, 146, 58, 110],
      [448, 132, 66, 124],
    ];
    ctx.fillStyle = '#9A3412';
    buildings.forEach(([x, y, w, h]) => ctx.fillRect(x, y, w, h));
    ctx.fillStyle = '#FDBA74';
    buildings.forEach(([x, y, w]) => {
      for (let wy = y + 12; wy < 236; wy += 18) {
        for (let wx = x + 10; wx < x + w - 12; wx += 14) {
          ctx.fillRect(wx, wy, 7, 10);
        }
      }
    });
  } else if (isClockworkPlaza || isMarketAtrium) {
    // Warm sunlit Spanish boulevard facades & lush courtyard cypress canopies
    ctx.fillStyle = isClockworkPlaza ? '#FDE68A' : '#FED7AA';
    ctx.fillRect(0, 148, 512, 108);
    ctx.fillStyle = isClockworkPlaza ? '#D97706' : '#C2410C';
    ctx.fillRect(0, 144, 512, 10);
    ctx.fillStyle = '#65A30D';
    [46, 146, 256, 366, 466].forEach((tx, idx) => {
      ctx.beginPath();
      ctx.arc(tx, 198 + (idx % 2) * 8, 30 + (idx % 3) * 6, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    // Sunlit rolling hills & lush garden trees (World 1, World 2, standard indoor cafes)
    ctx.fillStyle = '#86C25A';
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(0, 174);
    ctx.quadraticCurveTo(130, 138, 260, 168);
    ctx.quadraticCurveTo(390, 134, 512, 170);
    ctx.lineTo(512, 256);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#559638';
    [48, 128, 198, 294, 376, 458].forEach((tx, idx) => {
      ctx.beginPath();
      ctx.arc(tx, 184 + (idx % 2) * 8, 28 + (idx % 3) * 6, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds an opaque (`depthWrite: true`) outdoor sky/landscape backdrop tucked tightly
 * behind the pierced back wall so hardware depth is always populated inside window openings
 * (preventing staticBackdropCache from discarding window pixels or flickering black) while
 * staying strictly inside the room's wall silhouette.
 */
export function buildOuterVistaBackdrop3D(params: {
  theme: Diorama2DThemeSpec;
  dims: Active3DRoomDims;
  forceIndoorCourtyardWalls?: boolean;
  perimeterWallHeight?: number;
}): OuterVistaBackdropHandle {
  const { theme, dims, forceIndoorCourtyardWalls = false, perimeterWallHeight } = params;
  const wallH = perimeterWallHeight ?? 488;
  const baseW = Math.max(80, dims.width - 14);
  const baseH = Math.max(120, Math.min(466, wallH - 12));

  const tex = createOuterVistaBackdropTex(
    theme.id,
    forceIndoorCourtyardWalls ? '#7DD3FC' : theme.worldTheme.skyTop,
    forceIndoorCourtyardWalls ? '#E0F2FE' : theme.worldTheme.skyBottom
  );

  const geo = new THREE.PlaneGeometry(baseW, baseH);
  const mat = new THREE.MeshBasicMaterial(
    tex
      ? { map: tex, depthWrite: true, side: THREE.FrontSide }
      : {
          color: forceIndoorCourtyardWalls ? '#7DD3FC' : theme.worldTheme.skyTop,
          depthWrite: true,
          side: THREE.FrontSide,
        }
  );

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'outer_world_vista';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.noShadowCast = true;
  mesh.userData.skipEditorOutline = true;
  mesh.renderOrder = -2;

  const positionForDims = (d: Active3DRoomDims) => {
    const leftWx = d.leftX - WORLD1_CANON_CX;
    const rightWx = d.rightX - WORLD1_CANON_CX;
    const backWz = d.topY - WORLD1_CANON_CY;
    const centerWx = (leftWx + rightWx) * 0.5;
    const nextW = Math.max(80, d.width - 14);
    mesh.scale.set(nextW / baseW, 1, 1);
    // Tuck tightly behind the 16u-thick back wall so every pierced window ray hits it cleanly
    mesh.position.set(centerWx, 8 + baseH * 0.5, backWz - 24);
  };

  positionForDims(dims);

  return {
    mesh,
    updateDimsInPlace: positionForDims,
    dispose: () => {
      tex?.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}
