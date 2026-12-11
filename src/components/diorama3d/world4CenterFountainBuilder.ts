import * as THREE from 'three';
import { enablePbrShadowsOnSubtree } from './worlds36DecorShared';

export interface World4CenterFountainHandle {
  group: THREE.Group;
  update: (elapsedSec: number, isOutage: boolean) => void;
  dispose: () => void;
}

/**
 * Generates a high-detail hand-crafted Gaudí trencadís ceramic mosaic CanvasTexture
 * (cobalt, turquoise, saffron gold, coral-terracotta, and warm ivory tiles with mortar lines).
 */
function createTrencadisMosaicTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    // Warm mortar background
    ctx.fillStyle = '#E8DFCF';
    ctx.fillRect(0, 0, 512, 256);

    const palette = [
      '#0E7490', // deep turquoise
      '#22D3EE', // bright seafoam turquoise
      '#1D4ED8', // Catalan cobalt
      '#F59E0B', // saffron gold
      '#D97706', // amber ochre
      '#C2410C', // warm terracotta
      '#E11D48', // crimson accent
      '#FAF3E3', // glazed ivory
    ];

    // Upper & lower geometric border bands
    const tileW = 16;
    for (let x = 0; x < 512; x += tileW) {
      const idx = (x / tileW) | 0;
      ctx.fillStyle = idx % 2 === 0 ? '#1D4ED8' : '#F59E0B';
      ctx.fillRect(x + 1.5, 4, tileW - 3, 24);
      ctx.fillStyle = idx % 2 === 0 ? '#0E7490' : '#FAF3E3';
      ctx.fillRect(x + 1.5, 228, tileW - 3, 24);
    }

    // Main trencadís shattered-tile mosaic field (deterministic pseudo-random)
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const cols = 22;
    const rows = 9;
    const cellW = 512 / cols;
    const cellH = 192 / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const cx = (col + 0.5) * cellW + (rand() - 0.5) * 4;
        const cy = 32 + (r + 0.5) * cellH + (rand() - 0.5) * 4;
        const rx = cellW * (0.36 + rand() * 0.14);
        const ry = cellH * (0.36 + rand() * 0.14);
        const sides = 4 + (rand() > 0.5 ? 1 : 0);
        const rot = rand() * Math.PI * 0.5;
        ctx.beginPath();
        for (let s = 0; s < sides; s++) {
          const a = rot + (s / sides) * Math.PI * 2;
          const px = cx + Math.cos(a) * rx;
          const py = cy + Math.sin(a) * ry;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        const color = palette[Math.floor(rand() * palette.length)];
        ctx.fillStyle = color;
        ctx.fill();
        // Subtle ceramic glaze highlight
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.arc(cx - rx * 0.2, cy - ry * 0.2, Math.min(rx, ry) * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a shimmering Mediterranean turquoise caustic water CanvasTexture.
 */
function createWaterCausticTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 128);
    grad.addColorStop(0, '#67E8F9');
    grad.addColorStop(0.55, '#22D3EE');
    grad.addColorStop(1, '#0891B2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Soft caustic web rings
    ctx.strokeStyle = 'rgba(236, 254, 255, 0.34)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const dist = 28 + (i % 4) * 24;
      const x = 128 + Math.cos(a) * dist;
      const y = 128 + Math.sin(a) * dist;
      ctx.beginPath();
      ctx.arc(x, y, 16 + (i % 3) * 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

interface DropletTrack {
  mesh: THREE.Mesh;
  curve: THREE.QuadraticBezierCurve3;
  phase: number;
  speed: number;
}

/**
 * Builds World 4's grand, high-detailed, animated Barcelona Trencadís Courtyard Centerpiece Fountain:
 * - Octagonal stepped limestone plinth & Gaudí trencadís ceramic mosaic basin (`r = 76u`)
 * - 4 corner terracotta floral planters with lush layered greenery & crimson/saffron blooms
 * - Shimmering caustic turquoise pool with submerged glinting wishing coins
 * - 3-tier sculpted limestone & mosaic pedestal with scalloped mid & crown bowls + golden finial
 * - Animated 60fps central vertical plume, 4 upper + 8 outer parabolic arched water jets,
 *   24 traveling water droplets, and concentric expanding splash ripple rings.
 */
export function buildWorld4CenterFountain3D(params: {
  centerX: number;
  centerZ: number;
  usePbr: boolean;
}): World4CenterFountainHandle {
  const { centerX, centerZ, usePbr } = params;
  const group = new THREE.Group();
  group.name = 'world4_center_courtyard_fountain_3d';
  group.position.set(centerX, 0, centerZ);
  group.scale.set(1.42, 1.55, 1.42);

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
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  const makeMat = (hex: string, roughness = 0.62, metalness = 0.05, map?: THREE.Texture) =>
    trackMat(
      usePbr
        ? new THREE.MeshStandardMaterial({
            color: map ? 0xffffff : new THREE.Color(hex),
            map,
            roughness,
            metalness,
            envMapIntensity: 0.72,
          })
        : new THREE.MeshLambertMaterial({
            color: map ? 0xffffff : new THREE.Color(hex),
            map,
          })
    );

  const mosaicTex = trackTex(createTrencadisMosaicTexture());
  const waterTex = trackTex(createWaterCausticTexture());

  const limestoneMat = makeMat('#F3E8D2', 0.74, 0.02);
  const warmStoneMat = makeMat('#E2CFAF', 0.78, 0.02);
  const mosaicMat = makeMat('#FFFFFF', 0.34, 0.08, mosaicTex);
  const cobaltMat = makeMat('#1E40AF', 0.36, 0.08);
  const terracottaMat = makeMat('#C85A32', 0.72, 0.04);
  const brassMat = makeMat('#EAB308', 0.24, 0.82);
  const leafDarkMat = makeMat('#1F6B3B', 0.68, 0.02);
  const leafLightMat = makeMat('#429E56', 0.62, 0.02);
  const crimsonMat = makeMat('#DC2626', 0.52, 0.04);
  const saffronMat = makeMat('#F59E0B', 0.48, 0.06);

  const waterPoolMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({
          map: waterTex,
          color: new THREE.Color('#67E8F9'),
          roughness: 0.14,
          metalness: 0.12,
          transparent: true,
          opacity: 0.9,
          emissive: new THREE.Color('#0E7490'),
          emissiveIntensity: 0.18,
          envMapIntensity: 1.15,
        })
      : new THREE.MeshBasicMaterial({
          map: waterTex,
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.88,
        })
  );

  const waterStreamMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#E0F7FF'),
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.76,
      emissive: new THREE.Color('#BAE6FD'),
      emissiveIntensity: 0.26,
    })
  );

  const foamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf0fdff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );

  const staticGroup = new THREE.Group();
  group.add(staticGroup);

  // =========================================================================
  // 1. OCTAGONAL STEPPED PLINTH & GAUDÍ TRENCADÍS MOSAIC BASIN (r = 76u)
  // =========================================================================
  const stepBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(80, 84, 6, 8)),
    warmStoneMat
  );
  stepBase.position.y = 3;
  stepBase.rotation.y = Math.PI / 8;
  staticGroup.add(stepBase);

  // Trencadís mosaic outer basin wall
  const basinWall = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(71, 74, 20, 8)),
    mosaicMat
  );
  basinWall.position.y = 15;
  basinWall.rotation.y = Math.PI / 8;
  staticGroup.add(basinWall);

  // Dark inner recess rim + sculpted octagonal limestone coping ledge
  const copingRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(69, 6.2, 10, 8)),
    limestoneMat
  );
  copingRim.rotation.x = Math.PI * 0.5;
  copingRim.rotation.z = Math.PI / 8;
  copingRim.position.y = 25.5;
  staticGroup.add(copingRim);

  // 8 decorative brass corner studs along the octagonal coping rim
  const studGeo = trackGeo(new THREE.SphereGeometry(3.4, 8, 8));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const stud = new THREE.Mesh(studGeo, brassMat);
    stud.position.set(Math.cos(a) * 69, 29.2, Math.sin(a) * 69);
    staticGroup.add(stud);
  }

  // 4 corner terracotta floral planters tucked at the 4 diagonal corners of the octagonal step
  const potGeo = trackGeo(new THREE.CylinderGeometry(9.5, 6.8, 12, 10));
  const potRimGeo = trackGeo(new THREE.TorusGeometry(9.4, 1.5, 7, 12));
  const leafGeo = trackGeo(new THREE.DodecahedronGeometry(6.8, 0));
  const bloomGeo = trackGeo(new THREE.SphereGeometry(2.4, 7, 7));

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const px = Math.cos(a) * 77;
    const pz = Math.sin(a) * 77;

    const pot = new THREE.Mesh(potGeo, terracottaMat);
    pot.position.set(px, 11, pz);
    staticGroup.add(pot);

    const pRim = new THREE.Mesh(potRimGeo, terracottaMat);
    pRim.rotation.x = Math.PI * 0.5;
    pRim.position.set(px, 17, pz);
    staticGroup.add(pRim);

    // Layered leafy bush + colorful blooms
    for (let k = 0; k < 4; k++) {
      const la = (k / 4) * Math.PI * 2 + i * 0.7;
      const leaf = new THREE.Mesh(leafGeo, k % 2 === 0 ? leafDarkMat : leafLightMat);
      leaf.position.set(px + Math.cos(la) * 4.2, 21 + (k % 2) * 3.2, pz + Math.sin(la) * 4.2);
      leaf.scale.set(1, 0.82, 1);
      staticGroup.add(leaf);
    }
    const topLeaf = new THREE.Mesh(leafGeo, leafLightMat);
    topLeaf.position.set(px, 25.5, pz);
    topLeaf.scale.set(0.85, 0.85, 0.85);
    staticGroup.add(topLeaf);

    const bloom = new THREE.Mesh(bloomGeo, i % 2 === 0 ? crimsonMat : saffronMat);
    bloom.position.set(px + Math.cos(a) * 3, 28, pz + Math.sin(a) * 3);
    staticGroup.add(bloom);
  }

  // Submerged glinting wishing coins on the pool bed
  const coinGeo = trackGeo(new THREE.CylinderGeometry(2.6, 2.6, 0.8, 8));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.3;
    const dist = 30 + (i % 3) * 11;
    const coin = new THREE.Mesh(coinGeo, brassMat);
    coin.position.set(Math.cos(a) * dist, 18.8, Math.sin(a) * dist);
    staticGroup.add(coin);
  }

  // =========================================================================
  // 2. THREE-TIER SCULPTED PEDESTAL, SCALLOPED BOWLS & GOLDEN FINIAL
  // =========================================================================
  // Lower plinth & fluted column
  const pedBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(21, 25, 16, 8)),
    limestoneMat
  );
  pedBase.position.y = 24;
  staticGroup.add(pedBase);

  const pedColLower = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(13, 16, 28, 12)),
    mosaicMat
  );
  pedColLower.position.y = 44;
  staticGroup.add(pedColLower);

  const collarMid = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(14.5, 2.4, 8, 12)),
    brassMat
  );
  collarMid.rotation.x = Math.PI * 0.5;
  collarMid.position.y = 56;
  staticGroup.add(collarMid);

  // Mid scalloped basin bowl (r = 39u)
  const midBowlOuter = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(39, 17, 13, 12)),
    limestoneMat
  );
  midBowlOuter.position.y = 63;
  staticGroup.add(midBowlOuter);

  const midBowlRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(38.5, 3.2, 8, 16)),
    cobaltMat
  );
  midBowlRim.rotation.x = Math.PI * 0.5;
  midBowlRim.position.y = 69.5;
  staticGroup.add(midBowlRim);

  // Upper fluted column
  const pedColUpper = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(9, 11.5, 24, 10)),
    warmStoneMat
  );
  pedColUpper.position.y = 81;
  staticGroup.add(pedColUpper);

  // Top crown bowl (r = 21u)
  const topBowlOuter = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(21, 9.5, 9, 12)),
    limestoneMat
  );
  topBowlOuter.position.y = 95;
  staticGroup.add(topBowlOuter);

  const topBowlRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(20.6, 2.2, 8, 14)),
    brassMat
  );
  topBowlRim.rotation.x = Math.PI * 0.5;
  topBowlRim.position.y = 99.5;
  staticGroup.add(topBowlRim);

  // Ornate golden finial spout at crown apex
  const finialBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(5, 7, 10, 10)),
    brassMat
  );
  finialBase.position.y = 104;
  staticGroup.add(finialBase);

  const finialBulb = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(6.2, 10, 10)),
    brassMat
  );
  finialBulb.position.y = 111;
  finialBulb.scale.set(1, 1.25, 1);
  staticGroup.add(finialBulb);

  // Enable PBR shadows across all sculpted stonework, mosaic, brass & corner planters
  enablePbrShadowsOnSubtree(staticGroup, usePbr);

  // =========================================================================
  // 3. SHIMMERING WATER POOLS & ANIMATED 60FPS JETS, ARCS, DROPLETS, RIPPLES
  // =========================================================================
  const mainPool = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(64, 64, 1.5, 8)),
    waterPoolMat
  );
  mainPool.position.y = 21.5;
  mainPool.rotation.y = Math.PI / 8;
  mainPool.receiveShadow = usePbr;
  group.add(mainPool);

  const midPool = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(35.5, 35.5, 1.2, 14)),
    waterPoolMat
  );
  midPool.position.y = 69.2;
  midPool.receiveShadow = usePbr;
  group.add(midPool);

  const topPool = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(18.5, 18.5, 1.0, 12)),
    waterPoolMat
  );
  topPool.position.y = 99.0;
  group.add(topPool);

  // Central pulsing crown plume
  const crownPlume = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.4, 5.2, 24, 10)),
    waterStreamMat
  );
  crownPlume.position.y = 126;
  group.add(crownPlume);

  const crownSprayCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(7.2, 10, 8)),
    foamMat
  );
  crownSprayCap.position.y = 138;
  crownSprayCap.scale.set(1.15, 0.55, 1.15);
  group.add(crownSprayCap);

  // Parabolic arched water jets + animated traveling droplets
  const waterArcMeshes: THREE.Mesh[] = [];
  const droplets: DropletTrack[] = [];
  const dropletGeo = trackGeo(new THREE.SphereGeometry(2.2, 7, 7));

  // 4 upper jets: finial (y=115) -> mid bowl water (r=26, y=70)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const p0 = new THREE.Vector3(Math.cos(a) * 4, 114, Math.sin(a) * 4);
    const p1 = new THREE.Vector3(Math.cos(a) * 18, 128, Math.sin(a) * 18);
    const p2 = new THREE.Vector3(Math.cos(a) * 27, 69.5, Math.sin(a) * 27);
    const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    const arcMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 12, 1.4, 6, false)),
      waterStreamMat
    );
    group.add(arcMesh);
    waterArcMeshes.push(arcMesh);

    for (let d = 0; d < 2; d++) {
      const drop = new THREE.Mesh(dropletGeo, foamMat);
      group.add(drop);
      droplets.push({ mesh: drop, curve, phase: (i * 0.25 + d * 0.5) % 1, speed: 1.35 });
    }
  }

  // 8 outer jets: mid bowl rim (r=38, y=69) -> main octagonal basin (r=53, y=22)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p0 = new THREE.Vector3(Math.cos(a) * 37, 69.5, Math.sin(a) * 37);
    const p1 = new THREE.Vector3(Math.cos(a) * 49, 76, Math.sin(a) * 49);
    const p2 = new THREE.Vector3(Math.cos(a) * 53, 22, Math.sin(a) * 53);
    const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    const arcMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 12, 1.5, 6, false)),
      waterStreamMat
    );
    group.add(arcMesh);
    waterArcMeshes.push(arcMesh);

    for (let d = 0; d < 2; d++) {
      const drop = new THREE.Mesh(dropletGeo, foamMat);
      group.add(drop);
      droplets.push({ mesh: drop, curve, phase: (i * 0.125 + d * 0.5) % 1, speed: 1.18 });
    }
  }

  // 3 concentric expanding ripple rings on the main turquoise pool surface
  const rippleMeshes: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }> = [];
  const rippleGeo = trackGeo(new THREE.RingGeometry(24, 26.8, 24));
  for (let i = 0; i < 3; i++) {
    const rMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xe0f7ff,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const rMesh = new THREE.Mesh(rippleGeo, rMat);
    rMesh.rotation.x = -Math.PI * 0.5;
    rMesh.position.y = 22.8;
    group.add(rMesh);
    rippleMeshes.push({ mesh: rMesh, mat: rMat, phase: i / 3 });
  }

  const tmpPos = new THREE.Vector3();

  return {
    group,
    update(elapsedSec, isOutage) {
      const running = !isOutage;
      crownPlume.visible = running;
      crownSprayCap.visible = running;
      for (let i = 0; i < waterArcMeshes.length; i++) {
        waterArcMeshes[i].visible = running;
      }
      for (let i = 0; i < droplets.length; i++) {
        droplets[i].mesh.visible = running;
      }
      if (!running) {
        rippleMeshes.forEach((r) => {
          r.mat.opacity = 0.08;
        });
        return;
      }

      // Gentle water caustic rotation
      waterTex.offset.x = (elapsedSec * 0.03) % 1;
      waterTex.offset.y = (elapsedSec * 0.022) % 1;

      // Pulsing central plume & frothy crown spray
      const plumeScaleY = 0.88 + Math.sin(elapsedSec * 6.2) * 0.14;
      crownPlume.scale.set(1 + Math.sin(elapsedSec * 8.4) * 0.08, plumeScaleY, 1 + Math.cos(elapsedSec * 8.4) * 0.08);
      crownSprayCap.position.y = 135 + Math.sin(elapsedSec * 6.2) * 3.5;
      const capPulse = 0.92 + Math.sin(elapsedSec * 9.5) * 0.14;
      crownSprayCap.scale.set(1.15 * capPulse, 0.55 * capPulse, 1.15 * capPulse);

      // Animated traveling water droplets along all 12 parabolic water arcs
      for (let i = 0; i < droplets.length; i++) {
        const d = droplets[i];
        const t = (elapsedSec * d.speed + d.phase) % 1;
        d.curve.getPoint(t, tmpPos);
        d.mesh.position.copy(tmpPos);
        const sc = 0.75 + Math.sin(t * Math.PI) * 0.55;
        d.mesh.scale.setScalar(sc);
      }

      // Concentric expanding splash ripples across the main turquoise basin
      for (let i = 0; i < rippleMeshes.length; i++) {
        const r = rippleMeshes[i];
        const p = (elapsedSec * 0.62 + r.phase) % 1;
        const sc = 0.72 + p * 1.52;
        r.mesh.scale.set(sc, sc, 1);
        r.mat.opacity = Math.max(0, (1 - p) * 0.58);
      }
    },
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
