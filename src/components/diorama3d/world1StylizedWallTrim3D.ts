import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';

export interface StylizedWallTrim3DHandle {
  group: THREE.Group;
  miniMenuGroup: THREE.Group | null;
  dispose: () => void;
}

function createMiniSpecialsChalkboardTex(): THREE.CanvasTexture {
  const w = 192;
  const h = 240;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1E332C';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255, 248, 225, 0.34)';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    ctx.fillStyle = '#FDE68A';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('MENU', w * 0.5, 42);

    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(42, 52, w - 84, 2.5);

    ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
    [76, 102, 128, 154, 180, 204].forEach((ly, idx) => {
      ctx.fillRect(24, ly, 86 + (idx % 3) * 14, 5);
      ctx.fillRect(142, ly, 24, 5);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds real 3D architectural honey-chestnut wood moldings (stepped baseboard, protruding
 * chair rail, upper crown molding, corner trim pilasters, and a back-left mini menu plaque)
 * so Stylized PBR walls exhibit genuine 3D bevel highlights & depth instead of flat boxes.
 */
export function buildStylizedWallTrim3D(params: {
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  winWorldXs: readonly number[];
}): StylizedWallTrim3DHandle {
  const { leftX, rightX, backZ, frontZ, winWorldXs } = params;
  const group = new THREE.Group();
  group.name = 'stylized_wall_trim_3d';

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

  const roomW = Math.max(80, rightX - leftX);
  const roomD = Math.max(80, frontZ - backZ);
  const centerX = (leftX + rightX) * 0.5;
  const centerZ = (backZ + frontZ) * 0.5;

  const woodMainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#743F1D'),
      roughness: 0.4,
      metalness: 0.04,
      envMapIntensity: 0.52,
    })
  );
  woodMainMat.userData.lookRole = 'wallTrimMain';
  const woodLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#9C5F34'),
      roughness: 0.34,
      metalness: 0.05,
      envMapIntensity: 0.62,
    })
  );
  woodLightMat.userData.lookRole = 'wallTrimLight';
  const woodDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#4B240E'),
      roughness: 0.5,
      metalness: 0.03,
      envMapIntensity: 0.34,
    })
  );
  woodDarkMat.userData.lookRole = 'wallTrimDark';

  // Helper: adds a 3-wall horizontal molding run (back, left, right)
  const addMoldingRun = (
    yCenter: number,
    height: number,
    depth: number,
    mat: THREE.Material
  ) => {
    const backGeo = trackGeo(new THREE.BoxGeometry(roomW, height, depth));
    const backMesh = new THREE.Mesh(backGeo, mat);
    backMesh.position.set(centerX, yCenter, backZ + depth * 0.5);
    backMesh.receiveShadow = true;
    group.add(backMesh);

    const sideGeo = trackGeo(new THREE.BoxGeometry(depth, height, roomD));
    const leftMesh = new THREE.Mesh(sideGeo, mat);
    leftMesh.position.set(leftX + depth * 0.5, yCenter, centerZ);
    leftMesh.receiveShadow = true;
    group.add(leftMesh);

    const rightMesh = new THREE.Mesh(sideGeo, mat);
    rightMesh.position.set(rightX - depth * 0.5, yCenter, centerZ);
    rightMesh.receiveShadow = true;
    group.add(rightMesh);
  };

  // 1. Stepped Baseboard Molding (y = 0..23)
  addMoldingRun(10, 20, 7, woodDarkMat);
  addMoldingRun(21.5, 4.2, 9, woodLightMat);

  // 2. Protruding Stepped Chair Rail Molding (y = 136..155) — catches golden window specular!
  addMoldingRun(139, 5, 7, woodDarkMat);
  addMoldingRun(146, 10, 10, woodMainMat);
  addMoldingRun(152.5, 4.2, 11.5, woodLightMat);

  // 3. Upper Crown Molding Frieze (y = 458..484) framing top of visible room
  addMoldingRun(461, 6, 8, woodDarkMat);
  addMoldingRun(471, 14, 11, woodMainMat);
  addMoldingRun(480, 6, 14, woodLightMat);

  // 4. Sculpted Inside Corner Trim Pilasters (back-left & back-right seams)
  const cornerPilasterGeo = trackGeo(new THREE.BoxGeometry(16, 486, 16));
  const cornerCapGeo = trackGeo(new THREE.BoxGeometry(20, 14, 20));
  ([leftX + 6, rightX - 6] as const).forEach((cx) => {
    const post = new THREE.Mesh(cornerPilasterGeo, woodDarkMat);
    post.position.set(cx, 243, backZ + 6);
    post.receiveShadow = true;
    group.add(post);

    const railCap = new THREE.Mesh(cornerCapGeo, woodLightMat);
    railCap.position.set(cx, 146, backZ + 7);
    group.add(railCap);
  });

  // 5. Cozy Mini Back-Left Menu Chalkboard Plaque (unlocked at x17 decor beat)
  let miniMenuGroup: THREE.Group | null = null;
  const firstWinX = winWorldXs[0] ?? leftX + 260;
  const gapLeft = leftX + 54;
  const gapRight = firstWinX - 96;
  if (gapRight - gapLeft >= 72) {
    const mx = (gapLeft + gapRight) * 0.5;
    const menuGrp = new THREE.Group();
    menuGrp.name = 'stylized_back_mini_menu';
    menuGrp.position.set(mx, 286, backZ + 3);

    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(62, 78, 8)), woodDarkMat);
    frame.castShadow = true;
    frame.userData.noMerge = true;
    menuGrp.add(frame);

    const rim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(56, 72, 9)), woodLightMat);
    rim.userData.noMerge = true;
    menuGrp.add(rim);

    const menuTex = createMiniSpecialsChalkboardTex();
    texs.push(menuTex);
    const boardMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: menuTex,
        roughness: 0.78,
        metalness: 0.02,
      })
    );
    const board = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(48, 64)), boardMat);
    board.position.z = 4.9;
    board.userData.noMerge = true;
    menuGrp.add(board);

    miniMenuGroup = menuGrp;
    group.add(menuGrp);
  }

  // Collapse ~28 molding & pilaster boxes into 3 batched draw calls (1 per wood material)
  mergeStaticMeshesByMaterial(group, trackGeo);

  return {
    group,
    miniMenuGroup,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
      group.clear();
    },
  };
}
