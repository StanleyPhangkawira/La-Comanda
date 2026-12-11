import * as THREE from 'three';

export type IndoorShadowRoofStyle = 'bistro-rafters' | 'clockwork-skylight' | 'studio-loft';

export interface IndoorShadowRoofParams {
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  wallH: number;
  style: IndoorShadowRoofStyle;
  usePbr: boolean;
}

export interface IndoorShadowRoofHandle {
  group: THREE.Group;
  dispose: () => void;
}

const NOOP_RAYCAST = () => {};

/**
 * Builds an invisible-to-camera, shadow-casting indoor roof at `y = wallH` so indoor worlds
 * (World 1 Bistro, World 3 Clockwork Brasserie, World 6 Downtown Studio) never receive
 * unrealistic open-sky top-down sunlight across their upper walls and corners.
 *
 * Uses `colorWrite: false, depthWrite: false` + no-op raycast so the player's bird's-eye
 * camera sees cleanly into the room and pointer clicks pass straight through, while Three.js's
 * directional shadow map pass still renders full architectural eaves, skylights, and rafters.
 */
export function buildIndoorShadowRoof3D(params: IndoorShadowRoofParams): IndoorShadowRoofHandle {
  const { leftX, rightX, backZ, frontZ, wallH, style, usePbr } = params;
  const group = new THREE.Group();
  group.name = `indoor_shadow_roof_${style}`;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  if (!usePbr) {
    return {
      group,
      dispose: () => {},
    };
  }

  const shadowOnlyMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  mats.push(shadowOnlyMat);

  const roomW = rightX - leftX;
  const roomD = frontZ - backZ;
  const centerX = (leftX + rightX) * 0.5;
  const centerZ = (backZ + frontZ) * 0.5;
  const roofY = wallH + 6;
  const slabT = 16;

  const addSlab = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    if (w <= 2 || d <= 2) return;
    const geo = new THREE.BoxGeometry(w, h, d);
    geos.push(geo);
    const mesh = new THREE.Mesh(geo, shadowOnlyMat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    mesh.renderOrder = -1000;
    mesh.raycast = NOOP_RAYCAST;
    group.add(mesh);
  };

  // Helper to frame a rectangular skylight opening with solid perimeter eaves
  const addEavesAroundOpening = (
    eaveLeft: number,
    eaveRight: number,
    eaveBack: number,
    eaveFront: number
  ) => {
    const overhang = 48;
    const outerL = leftX - overhang;
    const outerR = rightX + overhang;
    const outerB = backZ - overhang;
    const outerF = frontZ + overhang;
    const totalW = outerR - outerL;

    const openL = leftX + eaveLeft;
    const openR = rightX - eaveRight;
    const openB = backZ + eaveBack;
    const openF = frontZ - eaveFront;

    // Back eave band (full width)
    const backBandD = openB - outerB;
    addSlab(totalW, slabT, backBandD, (outerL + outerR) * 0.5, roofY, outerB + backBandD * 0.5);

    // Front eave band (full width)
    const frontBandD = outerF - openF;
    addSlab(totalW, slabT, frontBandD, (outerL + outerR) * 0.5, roofY, openF + frontBandD * 0.5);

    // Left & right side eave bands between back & front bands
    const midD = Math.max(0, openF - openB);
    const midZ = (openB + openF) * 0.5;
    const leftBandW = openL - outerL;
    addSlab(leftBandW, slabT, midD, outerL + leftBandW * 0.5, roofY, midZ);

    const rightBandW = outerR - openR;
    addSlab(rightBandW, slabT, midD, openR + rightBandW * 0.5, roofY, midZ);

    return { openL, openR, openB, openF };
  };

  if (style === 'bistro-rafters') {
    // World 1 Warm Bistro: deep cozy perimeter eaves sheltering walls & corners +
    // exposed timber ceiling rafters casting subtle architectural shadow bars across the floor.
    const { openL, openR, openB, openF } = addEavesAroundOpening(
      Math.min(240, roomW * 0.17),
      Math.min(240, roomW * 0.17),
      Math.min(185, roomD * 0.24),
      Math.min(145, roomD * 0.19)
    );
    const openW = openR - openL;
    const openD = openF - openB;
    const rafterCount = 4;
    for (let i = 1; i <= rafterCount; i++) {
      const rx = openL + (i / (rafterCount + 1)) * openW;
      addSlab(28, 24, openD + 16, rx, roofY - 4, (openB + openF) * 0.5);
    }
    // Central cross purlin
    addSlab(openW + 16, 20, 24, centerX, roofY - 2, centerZ - 12);
  } else if (style === 'clockwork-skylight') {
    // World 3 Belle Époque Clockwork Brasserie: solid conservatory perimeter eaves +
    // wide central glass skylight crossed by iron conservatory ribs & ridge beam.
    const { openL, openR, openB, openF } = addEavesAroundOpening(
      Math.min(220, roomW * 0.14),
      Math.min(220, roomW * 0.14),
      Math.min(160, roomD * 0.19),
      Math.min(140, roomD * 0.17)
    );
    const openW = openR - openL;
    const openD = openF - openB;
    const ribCount = 5;
    for (let i = 1; i <= ribCount; i++) {
      const rx = openL + (i / (ribCount + 1)) * openW;
      addSlab(18, 22, openD + 16, rx, roofY - 2, (openB + openF) * 0.5);
    }
    // Longitudinal conservatory ridge beam
    addSlab(openW + 16, 24, 22, centerX, roofY + 2, (openB + openF) * 0.5);
  } else {
    // World 6 Downtown Studio & Tapas: industrial loft roof with deeper outer bays +
    // factory clerestory skylight crossed by bold steel roof trusses.
    const { openL, openR, openB, openF } = addEavesAroundOpening(
      Math.min(260, roomW * 0.17),
      Math.min(260, roomW * 0.17),
      Math.min(200, roomD * 0.24),
      Math.min(180, roomD * 0.22)
    );
    const openW = openR - openL;
    const openD = openF - openB;
    const trussCount = 4;
    for (let i = 1; i <= trussCount; i++) {
      const rx = openL + (i / (trussCount + 1)) * openW;
      addSlab(38, 28, openD + 16, rx, roofY - 6, (openB + openF) * 0.5);
    }
    addSlab(openW + 16, 20, 26, centerX, roofY - 4, (openB + openF) * 0.5);
  }

  return {
    group,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
