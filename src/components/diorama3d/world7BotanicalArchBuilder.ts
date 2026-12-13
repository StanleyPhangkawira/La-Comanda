import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import { enablePbrShadowsOnSubtree } from './worlds36DecorShared';
import { buildIndoorShadowRoof3D } from './indoorShadowRoofBuilder';
import type { World1UnlitMaterialPool } from './world1LightingAndMats';
import { mountWorld7GlbProp } from './world7GlbLoader';
import {
  buildWorld7BotanicalDecor,
  World7BotanicalDecorHandle,
} from './world7BotanicalDecorBuilder';

export interface World7BotanicalArchHandle {
  group: THREE.Group;
  update: (
    elapsedSec: number,
    isDecorUpgraded: boolean,
    isOutage: boolean,
    decorTier?: number
  ) => void;
  dispose: () => void;
}

function createInvernaderoCrestTex(): THREE.CanvasTexture {
  const w = 512;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    // Warm botanical cream ribbon plaque with dark emerald trim
    ctx.fillStyle = 'rgba(24, 52, 36, 0.92)';
    ctx.beginPath();
    ctx.roundRect(14, 14, w - 28, h - 28, 28);
    ctx.fill();
    ctx.strokeStyle = '#D9B15F';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = '#FBF4E1';
    ctx.font = 'bold 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('INVERNADERO', w * 0.5, h * 0.44);

    ctx.fillStyle = '#A7E3B5';
    ctx.font = 'italic 20px Georgia, serif';
    ctx.fillText('~ Jardín Botánico ~', w * 0.5, h * 0.74);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBotanicalCocinaSignTex(): THREE.CanvasTexture {
  const w = 256;
  const h = 88;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#4B2E1A';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#D9A75A';
    ctx.lineWidth = 5;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = '#FFF5DC';
    ctx.font = 'bold 38px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('COCINA', w * 0.5, h * 0.54);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createContactAoGradientTex(): THREE.CanvasTexture {
  const w = 16;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(14, 26, 18, 0.44)');
    grad.addColorStop(0.38, 'rgba(14, 26, 18, 0.16)');
    grad.addColorStop(1, 'rgba(14, 26, 18, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds World 7 (Botanical Invernadero) sunlit Victorian glasshouse conservatory architecture:
 * - Deep forest-emerald conservatory cornice beams & angled side-eave glasshouse skylights
 * - 3 tall arched Blender-crafted conservatory windows (`w7_arched_window.glb`) backed by
 *   sunlit Nano Banana 3 botanical garden vistas (`w7_window_garden.jpg`)
 * - 6 Blender-crafted antique brass conservatory lantern sconces (`w7_lantern_sconce.glb`)
 * - Centered INVERNADERO botanical crest sign + rustic wood & copper-pan COCINA alcove
 * - Lush full-frame 3D botanical garden exterior surround (zero void on orbit/ultrawide!)
 * - 5-tier progressive conservatory decor via `buildWorld7BotanicalDecor`
 */
export function buildWorld7BotanicalArch(params: {
  mats: World1UnlitMaterialPool;
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  wallH?: number;
  usePbr: boolean;
}): World7BotanicalArchHandle {
  const { mats: matPool, leftX, rightX, backZ, frontZ, wallH = 490, usePbr } = params;
  const group = new THREE.Group();
  group.name = 'world7_botanical_arch_3d';
  const staticGroup = new THREE.Group();
  group.add(staticGroup);

  let disposed = false;
  const isDisposed = () => disposed;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const lanternGlowMats: THREE.MeshStandardMaterial[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  const makeMat = (hex: string, roughness: number, metalness: number, envMapIntensity = 0.68) =>
    trackMat(
      usePbr
        ? new THREE.MeshStandardMaterial({
            color: new THREE.Color(hex),
            roughness,
            metalness,
            envMapIntensity,
          })
        : new THREE.MeshBasicMaterial({ color: new THREE.Color(hex) })
    );

  const emeraldBeamMat = makeMat('#1F412E', 0.48, 0.14, 0.72);
  const sageTrimMat = makeMat('#3B664B', 0.52, 0.08, 0.62);
  const warmWoodMat = makeMat('#7B4E2B', 0.54, 0.05, 0.62);
  const copperMat = makeMat('#D97843', 0.24, 0.86, 1.26);
  const brassMat = makeMat('#D6A648', 0.28, 0.84, 1.2);
  const skylightGlassMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color('#DCFCE7'),
          roughness: 0.12,
          metalness: 0.1,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshBasicMaterial({
          color: new THREE.Color('#DCFCE7'),
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
        })
  );

  const roomW = rightX - leftX;
  const roomD = frontZ - backZ;
  const centerX = (leftX + rightX) * 0.5;
  const centerZ = (backZ + frontZ) * 0.5;

  // 1. Perimeter Conservatory Beams & Angled Glasshouse Skylight Eaves (Open Center!)
  const backHeader = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(roomW + 24, 14, 16)),
    emeraldBeamMat
  );
  backHeader.position.set(centerX, wallH - 6, backZ + 6);
  staticGroup.add(backHeader);

  ([-1, 1] as const).forEach((side) => {
    const wx = side < 0 ? leftX : rightX;
    const sideCrown = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(14, 14, roomD + 20)),
      emeraldBeamMat
    );
    sideCrown.position.set(wx - side * 6, wallH - 6, centerZ);
    staticGroup.add(sideCrown);

    // Angled glasshouse conservatory roof skylight strip extending outward along top wall edge
    const glassW = 148;
    const glassPane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(glassW, roomD + 20)),
      skylightGlassMat
    );
    glassPane.rotation.x = -Math.PI * 0.5;
    glassPane.rotation.y = side * 0.36;
    glassPane.position.set(wx + side * (glassW * 0.44), wallH + 22, centerZ);
    staticGroup.add(glassPane);

    // Conservatory skylight rafters
    const rafterCount = 7;
    for (let r = 0; r <= rafterCount; r++) {
      const rz = backZ + (r / rafterCount) * roomD;
      const rafter = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(glassW + 8, 7, 7)),
        sageTrimMat
      );
      rafter.rotation.z = side * 0.36;
      rafter.position.set(wx + side * (glassW * 0.44), wallH + 20, rz);
      staticGroup.add(rafter);
    }

    // Pilaster columns framing the conservatory side walls
    for (let p = 0; p <= 3; p++) {
      const pz = backZ + 32 + (p / 3) * (roomD - 64);
      const pilaster = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(10, wallH - 18, 12)),
        emeraldBeamMat
      );
      pilaster.position.set(wx - side * 4, (wallH - 18) * 0.5, pz);
      staticGroup.add(pilaster);
    }
  });

  // 2. Three Transparent Arched Conservatory Windows (0.17, 0.42, 0.67)
  //    Windows stay genuinely transparent so the single panoramic exterior backdrop
  //    (`outer_world_vista` -> w7_backdrop_garden.jpg) shines cleanly through all 3 arches!
  const winFracs = [0.17, 0.42, 0.67];
  const windowGlassMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color('#E6FAF0'),
          roughness: 0.08,
          metalness: 0.12,
          transparent: true,
          opacity: 0.13,
          depthWrite: false,
        })
      : new THREE.MeshBasicMaterial({
          color: new THREE.Color('#E6FAF0'),
          transparent: true,
          opacity: 0.13,
          depthWrite: false,
        })
  );

  winFracs.forEach((frac) => {
    const wx = leftX + roomW * frac;
    // Ultra-light translucent glass sheen inside the open arch (zero opaque image!)
    const glassPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(182, 246)), windowGlassMat);
    glassPane.position.set(wx, 212, backZ + 4);
    glassPane.renderOrder = 2;
    group.add(glassPane);

    // Blender-crafted arched conservatory window frame & overflowing flower box
    mountWorld7GlbProp(
      {
        id: 'arched_window',
        parent: group,
        position: [wx, 80, backZ + 12],
        targetHeight: 268,
        rotationY: Math.PI, // Flower box faces inward (+Z)
        scaleXZ: 0.96,
      },
      isDisposed
    );
  });

  // 2b. Zero-SSAO Lightweight Contact Ambient Occlusion (Wall-Floor & Corner Gradients)
  const aoTex = trackTex(createContactAoGradientTex());
  const aoMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: aoTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: THREE.DoubleSide,
    })
  );
  const aoBandD = 54;
  // Back wall floor contact AO
  const backFloorAo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(roomW, aoBandD)), aoMat);
  backFloorAo.rotation.x = -Math.PI * 0.5;
  backFloorAo.position.set(centerX, 0.45, backZ + aoBandD * 0.5);
  group.add(backFloorAo);

  // Left & Right wall floor contact AO
  const leftFloorAo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(roomD, aoBandD)), aoMat);
  leftFloorAo.rotation.x = -Math.PI * 0.5;
  leftFloorAo.rotation.z = -Math.PI * 0.5;
  leftFloorAo.position.set(leftX + aoBandD * 0.5, 0.45, centerZ);
  group.add(leftFloorAo);

  const rightFloorAo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(roomD, aoBandD)), aoMat);
  rightFloorAo.rotation.x = -Math.PI * 0.5;
  rightFloorAo.rotation.z = Math.PI * 0.5;
  rightFloorAo.position.set(rightX - aoBandD * 0.5, 0.45, centerZ);
  group.add(rightFloorAo);

  // Subtle vertical crease AO in the back-left and back-right wall corners
  const cornerAoW = 46;
  const cornerAoL = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(cornerAoW, wallH - 16)), aoMat);
  cornerAoL.rotation.z = -Math.PI * 0.5;
  cornerAoL.position.set(leftX + cornerAoW * 0.5, (wallH - 16) * 0.5, backZ + 2.2);
  group.add(cornerAoL);

  const cornerAoR = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(cornerAoW, wallH - 16)), aoMat);
  cornerAoR.rotation.z = Math.PI * 0.5;
  cornerAoR.position.set(rightX - cornerAoW * 0.5, (wallH - 16) * 0.5, backZ + 2.2);
  group.add(cornerAoR);

  // 3. Centered Botanical INVERNADERO Crest Sign above Middle Arched Window
  const crestTex = trackTex(createInvernaderoCrestTex());
  const crestMat = trackMat(
    new THREE.MeshBasicMaterial({ map: crestTex, transparent: true, toneMapped: false })
  );
  const crestMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(236, 74)), crestMat);
  crestMesh.position.set(leftX + roomW * 0.42, 396, backZ + 14);
  staticGroup.add(crestMesh);

  // 4. Rustic Wood & Hanging Copper-Pot-Rack COCINA Alcove (Back-Right Kitchen Wall)
  const kitchenX = leftX + roomW * 0.855;
  const cocinaTex = trackTex(createBotanicalCocinaSignTex());
  const cocinaMat = trackMat(new THREE.MeshBasicMaterial({ map: cocinaTex }));
  const cocinaSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(124, 42)), cocinaMat);
  cocinaSign.position.set(kitchenX, 326, backZ + 10);
  staticGroup.add(cocinaSign);

  const potRackBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(132, 6, 8)), warmWoodMat);
  potRackBar.position.set(kitchenX, 286, backZ + 14);
  staticGroup.add(potRackBar);

  // 4 gleaming hanging copper pans beneath the COCINA beam
  for (let p = 0; p < 4; p++) {
    const px = kitchenX - 42 + p * 28;
    const handle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.4, 18, 6)), brassMat);
    handle.position.set(px, 274, backZ + 15);
    const pan = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(11 - (p % 2) * 2, 10 - (p % 2) * 2, 4, 14)),
      copperMat
    );
    pan.rotation.x = Math.PI * 0.5;
    pan.position.set(px, 256, backZ + 15);
    staticGroup.add(handle, pan);
  }

  // 5. Six Blender-Crafted Conservatory Lantern Sconces along Back & Side Piers
  const sconcePlacements: Array<[number, number, number, number]> = [
    [leftX + roomW * 0.06, 268, backZ + 8, Math.PI],
    [leftX + roomW * 0.295, 268, backZ + 8, Math.PI],
    [leftX + roomW * 0.545, 268, backZ + 8, Math.PI],
    [leftX + roomW * 0.765, 268, backZ + 8, Math.PI],
    [leftX + 8, 258, backZ + roomD * 0.46, -Math.PI * 0.5],
    [rightX - 8, 258, backZ + roomD * 0.58, Math.PI * 0.5],
  ];
  sconcePlacements.forEach(([sx, sy, sz, rotY]) => {
    mountWorld7GlbProp(
      {
        id: 'lantern_sconce',
        parent: group,
        position: [sx, sy, sz],
        targetHeight: 46,
        rotationY: rotY,
        onLoaded: (inst) => {
          inst.traverse((obj) => {
            if (
              obj instanceof THREE.Mesh &&
              obj.name.toLowerCase().includes('glow') &&
              obj.material instanceof THREE.MeshStandardMaterial
            ) {
              const clonedMat = obj.material.clone();
              obj.material = clonedMat;
              mats.push(clonedMat);
              lanternGlowMats.push(clonedMat);
            }
          });
        },
      },
      isDisposed
    );
  });

  // 6. Full-Frame 3D Sunlit Botanical Garden Exterior Surround (Zero Void!)
  const gardenGroundMat = makeMat('#487A45', 0.86, 0.01, 0.36);
  const stoneWalkMat = makeMat('#D6C8AC', 0.78, 0.02, 0.44);
  const hedgeDarkMat = makeMat('#245230', 0.78, 0.02, 0.42);
  const hedgeLightMat = makeMat('#3B7843', 0.74, 0.02, 0.46);
  const roseBloomMat = makeMat('#F26D85', 0.56, 0.02, 0.52);

  const lawn = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(roomW + 2600, roomD + 2200)),
    gardenGroundMat
  );
  lawn.rotation.x = -Math.PI * 0.5;
  lawn.position.set(centerX, -36, centerZ - 140);
  staticGroup.add(lawn);

  // Sunlit exterior garden stone patio wrapping the glasshouse perimeter
  const patio = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(roomW + 460, 12, roomD + 380)),
    stoneWalkMat
  );
  patio.position.set(centerX, -28, centerZ);
  staticGroup.add(patio);

  // Manicured exterior botanical hedges & rose bushes outside all 3 walls
  const bushGeo = trackGeo(new THREE.IcosahedronGeometry(52, 1));
  const bloomGeo = trackGeo(new THREE.IcosahedronGeometry(12, 0));
  for (let i = 0; i < 10; i++) {
    const bx = leftX - 160 + (i / 9) * (roomW + 320);
    const bz = backZ - 160 - (i % 2) * 56;
    const bush = new THREE.Mesh(bushGeo, i % 2 === 0 ? hedgeDarkMat : hedgeLightMat);
    bush.scale.set(1.4, 1.15, 1.1);
    bush.position.set(bx, 18, bz);
    staticGroup.add(bush);

    const bl = new THREE.Mesh(bloomGeo, roseBloomMat);
    bl.position.set(bx + 12, 54, bz + 26);
    staticGroup.add(bl);
  }
  ([-1, 1] as const).forEach((side) => {
    for (let i = 0; i < 6; i++) {
      const bx = (side < 0 ? leftX - 180 : rightX + 180) + side * (i % 2) * 44;
      const bz = backZ - 40 + (i / 5) * (roomD + 140);
      const bush = new THREE.Mesh(bushGeo, i % 2 === 0 ? hedgeLightMat : hedgeDarkMat);
      bush.scale.set(1.15, 1.05, 1.35);
      bush.position.set(bx, 14, bz);
      staticGroup.add(bush);
    }
  });

  enablePbrShadowsOnSubtree(staticGroup, usePbr);
  mergeStaticMeshesByMaterial(staticGroup, trackGeo);

  // Invisible shadow-casting conservatory roof for dappled daylight floor shadows
  const roofHandle = buildIndoorShadowRoof3D({
    leftX,
    rightX,
    backZ,
    frontZ,
    wallH,
    style: 'clockwork-skylight',
    usePbr,
  });
  group.add(roofHandle.group);

  // 7. 5-Tier Progressive Conservatory Decor
  const decorHandle: World7BotanicalDecorHandle = buildWorld7BotanicalDecor({
    parent: group,
    leftX,
    rightX,
    backZ,
    frontZ,
    wallH,
    usePbr,
    matPool,
  });

  return {
    group,
    update(elapsedSec, isDecorUpgraded, isOutage, decorTier) {
      const glow = isOutage ? 0.2 : 1.75 + Math.sin(elapsedSec * 2.8) * 0.22;
      for (let i = 0; i < lanternGlowMats.length; i++) {
        lanternGlowMats[i].emissiveIntensity = glow;
      }
      decorHandle.update(elapsedSec, isDecorUpgraded, isOutage, decorTier);
    },
    dispose() {
      disposed = true;
      roofHandle.dispose();
      decorHandle.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
