import * as THREE from 'three';
import { Active3DRoomDims, WORLD1_CANON_CX, WORLD1_CANON_CY } from './world1CameraMath';
import type { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import {
  acquireCachedCanvasTexture,
  loadCachedImageElement,
} from './cache/pbrTextureCache';

export interface OuterVistaBackdropHandle {
  mesh: THREE.Mesh;
  updateDimsInPlace: (nextDims: Active3DRoomDims) => void;
  dispose: () => void;
}

/**
 * Paints a bright, crisp, high-resolution (1024x512) world-tailored outdoor vista
 * seen through pierced back-wall windows, market archways, and open coastal horizons.
 */
function createOuterVistaBackdropTex(
  themeId: Diorama2DThemeSpec['id'],
  skyTop: string,
  skyBottom: string
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isCoastal = themeId === 'world-5';
  const isStudioSunset = themeId === 'world-6';
  const isClockworkPlaza = themeId === 'world-3';
  const isMarketAtrium = themeId === 'world-4';
  const isBotanicalGarden = themeId === 'world-7';

  const topCol = isCoastal
    ? '#38BDF8'
    : isStudioSunset
    ? '#60A5FA'
    : isClockworkPlaza
    ? '#7DD3FC'
    : isMarketAtrium
    ? '#7DD3FC'
    : skyTop;
  const botCol = isCoastal
    ? '#E0F7FA'
    : isStudioSunset
    ? '#FDE68A'
    : isClockworkPlaza
    ? '#FEF9E7'
    : isMarketAtrium
    ? '#FEF3C7'
    : skyBottom;

  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  sky.addColorStop(0, topCol);
  sky.addColorStop(1, botCol);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Soft sunlit cumulus clouds
  ctx.fillStyle = isStudioSunset ? 'rgba(255, 245, 225, 0.8)' : 'rgba(255, 255, 255, 0.86)';
  [
    [150, 96, 95, 32],
    [220, 82, 72, 28],
    [520, 74, 118, 34],
    [600, 90, 78, 26],
    [840, 108, 92, 30],
  ].forEach(([cx, cy, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  if (isCoastal) {
    // 1. Distant Mediterranean coastal headland & sunlit cliffs (left & far right)
    ctx.fillStyle = '#5FA76B';
    ctx.beginPath();
    ctx.moveTo(0, 268);
    ctx.quadraticCurveTo(115, 162, 268, 232);
    ctx.quadraticCurveTo(340, 260, 410, 272);
    ctx.lineTo(0, 272);
    ctx.closePath();
    ctx.fill();

    // Warm limestone cliff face highlight
    ctx.fillStyle = '#DFC69E';
    ctx.beginPath();
    ctx.moveTo(0, 268);
    ctx.quadraticCurveTo(125, 218, 246, 268);
    ctx.closePath();
    ctx.fill();

    // Distant right headland silhouette
    ctx.fillStyle = '#6FAED4';
    ctx.beginPath();
    ctx.moveTo(760, 272);
    ctx.quadraticCurveTo(895, 214, 1024, 248);
    ctx.lineTo(1024, 272);
    ctx.closePath();
    ctx.fill();

    // 2. Sparkling multi-band turquoise & cobalt Mediterranean Sea
    const sea = ctx.createLinearGradient(0, 268, 0, 424);
    sea.addColorStop(0, '#0284C7');
    sea.addColorStop(0.35, '#0EA5E9');
    sea.addColorStop(0.7, '#22D3EE');
    sea.addColorStop(1, '#5EEAD4');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 268, w, 156);

    // Sunlit water shimmer streaks
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    for (let i = 0; i < 36; i++) {
      const gx = (i * 73 + 24) % (w - 60);
      const gy = 282 + (i % 7) * 18;
      ctx.fillRect(gx, gy, 24 + (i % 4) * 14, 3);
    }

    // Crisp white sailboats on the horizon
    [
      [430, 266, 0.8],
      [675, 258, 1.05],
      [810, 268, 0.72],
    ].forEach(([sx, sy, sc]) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 42 * sc);
      ctx.lineTo(sx + 22 * sc, sy);
      ctx.lineTo(sx - 6 * sc, sy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.moveTo(sx - 3 * sc, sy - 34 * sc);
      ctx.lineTo(sx - 18 * sc, sy);
      ctx.lineTo(sx - 3 * sc, sy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7C2D12';
      ctx.fillRect(sx - 18 * sc, sy, 40 * sc, 5 * sc);
    });

    // 3. Gentle white surf foam & sunlit golden-white sandy beach
    const sand = ctx.createLinearGradient(0, 414, 0, h);
    sand.addColorStop(0, '#FBF3DC');
    sand.addColorStop(0.45, '#F5E4BC');
    sand.addColorStop(1, '#E7CE9C');
    ctx.fillStyle = sand;
    ctx.beginPath();
    ctx.moveTo(0, 408);
    ctx.quadraticCurveTo(280, 434, 540, 412);
    ctx.quadraticCurveTo(800, 392, w, 422);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Surf foam ribbon
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 408);
    ctx.quadraticCurveTo(280, 434, 540, 412);
    ctx.quadraticCurveTo(800, 392, w, 422);
    ctx.stroke();
  } else if (isStudioSunset) {
    // Bright sunlit Madrid urban loft skyline with terracotta rooftops & soft sunset glow
    const sunGrad = ctx.createRadialGradient(540, 230, 18, 540, 230, 240);
    sunGrad.addColorStop(0, 'rgba(255, 251, 235, 0.95)');
    sunGrad.addColorStop(0.45, 'rgba(253, 224, 71, 0.42)');
    sunGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(240, 20, 600, 420);

    // Distant warm sandstone & terracotta Madrid facades
    const buildings = [
      [0, 270, 128, 242, '#D9A78B'],
      [124, 236, 112, 276, '#E6C2A3'],
      [232, 282, 146, 230, '#CFA084'],
      [374, 218, 124, 294, '#E8C6A8'],
      [494, 260, 152, 252, '#D49A7A'],
      [642, 228, 134, 284, '#E5BC9B'],
      [772, 276, 122, 236, '#CCA082'],
      [890, 242, 136, 270, '#E2B896'],
    ] as const;

    buildings.forEach(([x, y, bw, bh, col]) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, bw, bh);
      // Terracotta roof cap
      ctx.fillStyle = '#C25934';
      ctx.fillRect(x - 3, y - 10, bw + 6, 12);
      // Warm sunlit windows
      ctx.fillStyle = '#FEF3C7';
      for (let wy = y + 18; wy < h - 30; wy += 32) {
        for (let wx = x + 16; wx < x + bw - 22; wx += 26) {
          ctx.fillRect(wx, wy, 13, 19);
        }
      }
    });

    // Subtle sunlit green street tree canopies at lower edge
    ctx.fillStyle = '#529447';
    [90, 290, 520, 760, 940].forEach((tx, idx) => {
      ctx.beginPath();
      ctx.arc(tx, 468 + (idx % 2) * 14, 52, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (isMarketAtrium) {
    // Sunlit Barcelona market street promenade & warm golden courtyard facades
    const plaza = ctx.createLinearGradient(0, 340, 0, h);
    plaza.addColorStop(0, '#FDE6B8');
    plaza.addColorStop(1, '#E8B87E');
    ctx.fillStyle = plaza;
    ctx.fillRect(0, 340, w, h - 340);

    // Warm sunlit ochre & terracotta market hall facades flanking a central sunlit street
    const facades = [
      [0, 190, 190, 210, '#E8B07D'],
      [186, 210, 185, 190, '#F2C99A'],
      [650, 210, 185, 190, '#F2C99A'],
      [832, 190, 192, 210, '#E8B07D'],
    ] as const;
    facades.forEach(([x, y, fw, fh, col]) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, fw, fh);
      ctx.fillStyle = '#B84A27';
      ctx.fillRect(x, y - 12, fw, 14);
      // Striped crimson/gold market awnings
      for (let s = 0; s < 8; s++) {
        ctx.fillStyle = s % 2 === 0 ? '#B91C1C' : '#FACC15';
        ctx.fillRect(x + s * (fw / 8), y + 96, fw / 8, 22);
      }
    });

    // Distant sunlit Barcelona archway street in the center
    ctx.fillStyle = '#FFF5D6';
    ctx.fillRect(390, 220, 244, 180);
    ctx.fillStyle = '#E5BE8A';
    ctx.fillRect(420, 248, 72, 140);
    ctx.fillRect(536, 248, 72, 140);
  } else if (isClockworkPlaza) {
    // Sunlit Madrid Belle Epoque botanical courtyard & sunlit limestone boulevard
    ctx.fillStyle = '#F5E8CE';
    ctx.fillRect(0, 260, w, 252);
    // Warm sunlit Belle Epoque facade arches across the street
    for (let i = 0; i < 6; i++) {
      const bx = i * 172;
      ctx.fillStyle = i % 2 === 0 ? '#EFE0C2' : '#E8D4B0';
      ctx.fillRect(bx, 220, 168, 220);
      ctx.fillStyle = '#B47E44';
      ctx.fillRect(bx, 214, 168, 10);
      // Arched upper windows
      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(bx + 36, 254, 34, 58);
      ctx.fillRect(bx + 98, 254, 34, 58);
    }
    // Lush sunlit conservatory courtyard foliage along the lower horizon
    ctx.fillStyle = '#4B9142';
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.arc(54 + i * 102, 412 + (i % 2) * 16, 62, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6FB558';
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(98 + i * 108, 434 + (i % 3) * 10, 48, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Sunlit rolling hills & lush garden trees (World 1, World 2, standard indoor cafes)
    ctx.fillStyle = '#86C25A';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, 348);
    ctx.quadraticCurveTo(260, 276, 520, 336);
    ctx.quadraticCurveTo(780, 268, w, 340);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#559638';
    [96, 256, 396, 588, 752, 916].forEach((tx, idx) => {
      ctx.beginPath();
      ctx.arc(tx, 368 + (idx % 2) * 16, 56 + (idx % 3) * 12, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;

  if (isBotanicalGarden) {
    void loadCachedImageElement('./assets/worlds/w7/w7_backdrop_garden.jpg').then((img) => {
      if (!img) return;
      ctx.drawImage(img, 0, 0, w, h);
      tex.needsUpdate = true;
    });
  }
  return tex;
}

/**
 * Builds an opaque (`depthWrite: true`) outdoor sky/landscape backdrop tucked tightly
 * behind the pierced back wall so hardware depth is always populated inside window openings
 * while staying cleanly framed behind the room's wall silhouette.
 */
export function buildOuterVistaBackdrop3D(params: {
  theme: Diorama2DThemeSpec;
  dims: Active3DRoomDims;
  forceIndoorCourtyardWalls?: boolean;
  perimeterWallHeight?: number;
}): OuterVistaBackdropHandle {
  const { theme, dims, forceIndoorCourtyardWalls = false, perimeterWallHeight } = params;
  const wallH = perimeterWallHeight ?? 488;
  const isCoastal = theme.id === 'world-5';
  const isBotanical = theme.id === 'world-7';
  const baseW = Math.max(
    80,
    isCoastal ? dims.width + 3200 : isBotanical ? dims.width + 1400 : dims.width - 14
  );
  const baseH = Math.max(
    120,
    isCoastal ? wallH + 140 : isBotanical ? wallH + 220 : Math.min(548, wallH - 6)
  );

  const skyTop = forceIndoorCourtyardWalls ? '#7DD3FC' : theme.worldTheme.skyTop;
  const skyBottom = forceIndoorCourtyardWalls ? '#E0F2FE' : theme.worldTheme.skyBottom;
  const tex =
    typeof document !== 'undefined'
      ? acquireCachedCanvasTexture(`outer_vista|${theme.id}|${skyTop}|${skyBottom}`, () => {
          const created = createOuterVistaBackdropTex(theme.id, skyTop, skyBottom);
          return created ?? new THREE.CanvasTexture(document.createElement('canvas'));
        })
      : null;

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
    const nextW = Math.max(
      80,
      isCoastal ? d.width + 3200 : isBotanical ? d.width + 1400 : d.width - 14
    );
    mesh.scale.set(nextW / baseW, 1, 1);
    mesh.position.set(
      centerWx,
      (isCoastal ? 0 : isBotanical ? -20 : 8) + baseH * 0.5,
      backWz - (isCoastal ? 1480 : isBotanical ? 260 : 24)
    );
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
