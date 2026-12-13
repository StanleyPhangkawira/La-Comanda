import * as THREE from 'three';

export interface World36ShellExpansion {
  expStage: 0 | 1 | 2 | 3;
  padLeft: number;
  padRight: number;
  padBack: number;
  padFront: number;
}

const ZERO_EXPANSION: World36ShellExpansion = {
  expStage: 0,
  padLeft: 0,
  padRight: 0,
  padBack: 0,
  padFront: 0,
};

const WORLD36_IDS = new Set(['world-3', 'world-4', 'world-5', 'world-6', 'world-7']);

/**
 * Computes pure outward room-shell expansion margins for Worlds 3–6 based on the active
 * `decorTier` (0..4). Gameplay coordinates (waiting line, tables, podium, kitchen pass,
 * and the original inner floor tile) stay 100% locked in the center and untouched!
 *
 * Because `decorTier` toggles every 0.5s during the 3-second shift-start intro when crossing
 * an upgrade beat (L6, L11, L17), the expanded room shell + new floor apron automatically
 * flash/showcase the room expansion during the 3s intro.
 */
export function getWorld36ShellExpansion(
  themeId: string,
  decorTier: number | undefined,
  enabled: boolean
): World36ShellExpansion {
  if (!enabled || !WORLD36_IDS.has(themeId)) return ZERO_EXPANSION;
  const tier = typeof decorTier === 'number' && Number.isFinite(decorTier) ? Math.floor(decorTier) : 0;
  if (tier <= 0) return ZERO_EXPANSION;
  if (tier === 1) return { expStage: 1, padLeft: 64, padRight: 64, padBack: 44, padFront: 0 };
  if (tier === 2) return { expStage: 2, padLeft: 120, padRight: 120, padBack: 82, padFront: 0 };
  return { expStage: 3, padLeft: 184, padRight: 184, padBack: 128, padFront: 0 };
}

function createExpansionApronTex(themeId: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    if (themeId === 'world-3') {
      // Warm Madrid travertine promenade pavers with subtle gold mortar lines
      ctx.fillStyle = '#C9AE84';
      ctx.fillRect(0, 0, size, size);
      const tile = 64;
      for (let y = 0; y < size; y += tile) {
        for (let x = 0; x < size; x += tile) {
          ctx.fillStyle = ((x + y) / tile) % 2 === 0 ? '#D4BA92' : '#C6AA7E';
          ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
          ctx.strokeStyle = 'rgba(116, 82, 42, 0.34)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 2, y + 2, tile - 4, tile - 4);
        }
      }
    } else if (themeId === 'world-4') {
      // Barcelona sunlit terracotta & warm ochre market promenade tiles
      ctx.fillStyle = '#B86642';
      ctx.fillRect(0, 0, size, size);
      const tile = 64;
      for (let y = 0; y < size; y += tile) {
        for (let x = 0; x < size; x += tile) {
          ctx.fillStyle = ((x + y) / tile) % 2 === 0 ? '#C9754E' : '#BA6843';
          ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
          ctx.strokeStyle = 'rgba(92, 42, 22, 0.38)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 2, y + 2, tile - 4, tile - 4);
        }
      }
    } else if (themeId === 'world-5') {
      // Sunlit Mediterranean coastal limestone & terracotta deck pavers
      ctx.fillStyle = '#DFC49C';
      ctx.fillRect(0, 0, size, size);
      const tile = 64;
      for (let y = 0; y < size; y += tile) {
        for (let x = 0; x < size; x += tile) {
          ctx.fillStyle = ((x + y) / tile) % 2 === 0 ? '#E8D2AE' : '#D9BE94';
          ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
          ctx.strokeStyle = 'rgba(148, 114, 76, 0.30)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 2, y + 2, tile - 4, tile - 4);
        }
      }
    } else if (themeId === 'world-7') {
      // World 7: Sunlit Botanical Invernadero mossy terracotta & stone conservatory promenade
      ctx.fillStyle = '#5C6C49';
      ctx.fillRect(0, 0, size, size);
      const tile = 64;
      for (let y = 0; y < size; y += tile) {
        for (let x = 0; x < size; x += tile) {
          ctx.fillStyle = ((x + y) / tile) % 2 === 0 ? '#C87D5B' : '#BC7150';
          ctx.beginPath();
          ctx.roundRect(x + 3, y + 3, tile - 6, tile - 6, 6);
          ctx.fill();
          ctx.strokeStyle = 'rgba(72, 96, 54, 0.45)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    } else {
      // World 6: Sunlit Madrid brushed loft concrete promenade slabs
      ctx.fillStyle = '#ACA59B';
      ctx.fillRect(0, 0, size, size);
      const tile = 128;
      for (let y = 0; y < size; y += tile) {
        for (let x = 0; x < size; x += tile) {
          ctx.fillStyle = ((x + y) / tile) % 2 === 0 ? '#B5AEA4' : '#A69F95';
          ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
          ctx.strokeStyle = 'rgba(62, 58, 54, 0.35)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 2, y + 2, tile - 4, tile - 4);
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface ExpansionApronHandle {
  group: THREE.Group;
  dispose: () => void;
}

/**
 * Builds ONLY the newly expanded outer floor promenade strips (left, right, back)
 * around the untouched original inner floor (`baseLeftX..baseRightX`, `baseBackZ..baseFrontZ`),
 * framed with an architectural brass/mosaic/terracotta/steel inlay seam trim.
 */
export function buildWorld36ExpansionFloorApron(params: {
  themeId: string;
  baseLeftX: number;
  baseRightX: number;
  baseBackZ: number;
  baseFrontZ: number;
  expansion: World36ShellExpansion;
  usePbr: boolean;
}): ExpansionApronHandle {
  const { themeId, baseLeftX, baseRightX, baseBackZ, baseFrontZ, expansion, usePbr } = params;
  const group = new THREE.Group();
  group.name = `w36_expansion_apron_${expansion.expStage}`;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  if (expansion.expStage === 0) {
    return { group, dispose: () => {} };
  }

  const { padLeft, padRight, padBack, padFront } = expansion;
  const expLeftX = baseLeftX - padLeft;
  const expRightX = baseRightX + padRight;
  const expBackZ = baseBackZ - padBack;
  const expFrontZ = baseFrontZ + padFront;
  const expD = expFrontZ - expBackZ;
  const baseW = baseRightX - baseLeftX;

  const apronTex = createExpansionApronTex(themeId);
  texs.push(apronTex);
  apronTex.repeat.set(4, 4);

  const apronMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({
          map: apronTex,
          roughness: 0.68,
          metalness: 0.05,
          envMapIntensity: 0.45,
        })
      : new THREE.MeshBasicMaterial({ map: apronTex })
  );

  const trimHex =
    themeId === 'world-3'
      ? '#C89B42'
      : themeId === 'world-4'
      ? '#1D6FA5'
      : themeId === 'world-5'
      ? '#0891B2'
      : themeId === 'world-7'
      ? '#3B664A'
      : '#2C2A2E';
  const trimMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color(trimHex),
          roughness: 0.36,
          metalness: themeId === 'world-3' || themeId === 'world-6' ? 0.65 : 0.14,
          envMapIntensity: 0.85,
        })
      : new THREE.MeshBasicMaterial({ color: new THREE.Color(trimHex) })
  );

  const slabH = 14;
  const slabY = -slabH * 0.5 - 0.15;

  const addStrip = (w: number, d: number, cx: number, cz: number) => {
    if (w <= 0.5 || d <= 0.5) return;
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, slabH, d)), apronMat);
    mesh.position.set(cx, slabY, cz);
    mesh.receiveShadow = usePbr;
    group.add(mesh);
  };

  // Left expansion promenade strip (full expanded depth)
  addStrip(padLeft, expD, expLeftX + padLeft * 0.5, (expBackZ + expFrontZ) * 0.5);
  // Right expansion promenade strip (full expanded depth)
  addStrip(padRight, expD, baseRightX + padRight * 0.5, (expBackZ + expFrontZ) * 0.5);
  // Back expansion promenade strip (between baseLeftX and baseRightX)
  addStrip(baseW, padBack, (baseLeftX + baseRightX) * 0.5, expBackZ + padBack * 0.5);

  // Crisp architectural inlay threshold trim along the seam with the untouched inner floor
  const trimH = 1.2;
  const trimW = 5.5;
  if (padLeft > 0) {
    const tL = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(trimW, trimH, baseFrontZ - baseBackZ)),
      trimMat
    );
    tL.position.set(baseLeftX - trimW * 0.5, 0.3, (baseBackZ + baseFrontZ) * 0.5);
    tL.receiveShadow = usePbr;
    group.add(tL);
  }
  if (padRight > 0) {
    const tR = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(trimW, trimH, baseFrontZ - baseBackZ)),
      trimMat
    );
    tR.position.set(baseRightX + trimW * 0.5, 0.3, (baseBackZ + baseFrontZ) * 0.5);
    tR.receiveShadow = usePbr;
    group.add(tR);
  }
  if (padBack > 0) {
    const tB = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(baseW + trimW * 2, trimH, trimW)),
      trimMat
    );
    tB.position.set((baseLeftX + baseRightX) * 0.5, 0.3, baseBackZ - trimW * 0.5);
    tB.receiveShadow = usePbr;
    group.add(tB);
  }

  return {
    group,
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
