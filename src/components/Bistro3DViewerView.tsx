import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Camera,
  Lock,
  Monitor,
  Move3d,
  Sliders,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { BISTRO_3D_THEMES, Bistro3DThemeId, Bistro3DThemeSpec } from './bistro3d/bistro3dThemes';
import { soundFX } from '../utils/sound';

interface Bistro3DViewerViewProps {
  onBack: () => void;
}

type FrameGuideMode = 'OFF' | 'DESKTOP' | 'MOBILE';

interface AnimatedActorRefs {
  vinylDisc: THREE.Object3D | null;
  chefGroup: THREE.Object3D | null;
  stylistGroup: THREE.Object3D | null;
  floatingMotes: Array<{
    mesh: THREE.Object3D;
    baseX: number;
    baseY: number;
    baseZ: number;
    speed: number;
    phase: number;
    kind: 'bubble' | 'fish' | 'firefly' | 'holo';
  }>;
  neonStrips: THREE.MeshStandardMaterial[];
  stringBulbs: THREE.MeshStandardMaterial[];
}

function detectSoftwareGl(gl: WebGLRenderingContext): boolean {
  const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
  const rendererName = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)) : '';
  return /SwiftShader|llvmpipe|Software|Microsoft Basic/i.test(rendererName);
}

function makeCheckeredFloorTexture(
  cA: string,
  cB: string,
  maxAniso: number,
  tileRepeatX: number,
  tileRepeatY: number,
  scallopMode = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  if (scallopMode) {
    ctx.fillStyle = cA;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = cB;
    ctx.lineWidth = 6;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const cx = col * 64 + (row % 2 === 1 ? 32 : 0);
        const cy = row * 64 + 64;
        ctx.beginPath();
        ctx.arc(cx, cy, 32, Math.PI, 0);
        ctx.stroke();
      }
    }
  } else {
    const s = 64;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? cA : cB;
        ctx.fillRect(x * s, y * s, s, s);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(tileRepeatX, tileRepeatY);
  tex.anisotropy = maxAniso;
  return tex;
}

function makeOpenMatTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#7A4E6B';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#4E8F69';
  ctx.beginPath();
  ctx.roundRect(14, 14, 228, 100, 18);
  ctx.fill();
  ctx.strokeStyle = '#E8FFF1';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'italic 900 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OPEN', 128, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeNeonSignTexture(label: string, accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#12081F';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 488, 104);
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#FFFDF7';
  ctx.font = '900 52px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export const Bistro3DViewerView: React.FC<Bistro3DViewerViewProps> = ({ onBack }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeThemeId, setActiveThemeId] = useState<Bistro3DThemeId>('classic');
  const [orbitEnabled, setOrbitEnabled] = useState<boolean>(false);
  const [frameGuide, setFrameGuide] = useState<FrameGuideMode>('OFF');
  const [animateAmbient, setAnimateAmbient] = useState<boolean>(true);
  const [controlsCollapsed, setControlsCollapsed] = useState<boolean>(false);

  const orbitRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const resetCamRef = useRef<(() => void) | null>(null);
  const animateAmbientRef = useRef<boolean>(true);

  useEffect(() => {
    animateAmbientRef.current = animateAmbient;
  }, [animateAmbient]);

  useEffect(() => {
    if (orbitRef.current) {
      orbitRef.current.enabled = orbitEnabled;
      if (!orbitEnabled && resetCamRef.current) {
        resetCamRef.current();
      }
    }
  }, [orbitEnabled]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const theme: Bistro3DThemeSpec =
      BISTRO_3D_THEMES.find((t) => t.id === activeThemeId) || BISTRO_3D_THEMES[0];

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Renderer + Hardware/Software Probe
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const gl = renderer.getContext();
    const isSoftware = detectSoftwareGl(gl);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftware ? 1 : 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

    // Scene + Fog + PMREM Studio/Interior Environment
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(theme.skyBottom);
    scene.fog = new THREE.FogExp2(theme.fogColor, theme.fogDensity);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();
    track(envTarget);

    // Static Diorama Perspective Camera (responsive distance so full width fits mobile & desktop)
    const camera = new THREE.PerspectiveCamera(
      34,
      Math.max(0.5, container.clientWidth / Math.max(1, container.clientHeight)),
      0.2,
      160
    );
    cameraRef.current = camera;

    const applyFramedStaticCamera = () => {
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      const aspect = w / h;
      camera.aspect = aspect;
      // Pull camera back seamlessly on narrow mobile viewports so the full 28-unit room fits cleanly
      const distanceScale = aspect < 1.35 ? 1.35 / Math.max(0.56, aspect) : 1;
      const baseZ = 21.5 * Math.min(2.15, Math.pow(distanceScale, 0.72));
      const baseY = 17.5 * Math.min(2.0, Math.pow(distanceScale, 0.65));
      camera.position.set(0, baseY, baseZ);
      camera.lookAt(0, 0.2, 0.4);
      camera.updateProjectionMatrix();
    };
    applyFramedStaticCamera();
    resetCamRef.current = applyFramedStaticCamera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.2, 0.4);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minPolarAngle = Math.PI * 0.14;
    controls.minDistance = 12;
    controls.maxDistance = 42;
    controls.enabled = orbitEnabled;
    orbitRef.current = controls;

    // Automated Lights Rig
    const hemiLight = new THREE.HemisphereLight(
      theme.ambientSkyColor,
      theme.ambientGroundColor,
      theme.ambientIntensity
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(theme.keyLightColor, theme.keyLightIntensity);
    keyLight.position.set(-10, 18, 12);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(isSoftware ? 1024 : 2048, isSoftware ? 1024 : 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 55;
    keyLight.shadow.camera.left = -18;
    keyLight.shadow.camera.right = 18;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    keyLight.shadow.bias = -0.0006;
    scene.add(keyLight);

    const warmAccent = new THREE.PointLight(theme.accentLightColor, theme.accentLightIntensity, 28, 1.5);
    warmAccent.position.set(0, 6.2, 1.5);
    scene.add(warmAccent);

    const rimLight = new THREE.DirectionalLight(theme.rimLightColor, theme.rimLightIntensity);
    rimLight.position.set(14, 9, -12);
    scene.add(rimLight);

    const actors: AnimatedActorRefs = {
      vinylDisc: null,
      chefGroup: null,
      stylistGroup: null,
      floatingMotes: [],
      neonStrips: [],
      stringBulbs: [],
    };

    const root = new THREE.Group();
    scene.add(root);

    // Helper Materials
    const mat = (params: THREE.MeshStandardMaterialParameters) =>
      track(new THREE.MeshStandardMaterial(params));

    const slabMat = mat({ color: theme.slabBase, roughness: 0.72, metalness: 0.05 });
    const wallMat = mat({ color: theme.wallMain, roughness: 0.76, metalness: 0.04 });
    const trimMat = mat({ color: theme.wallTrim, roughness: 0.4, metalness: 0.22 });
    const skirtMat = mat({ color: theme.tableSkirt, roughness: 0.68, metalness: 0.04 });
    const tableTopMat = mat({ color: theme.tableTop, roughness: 0.45, metalness: 0.02 });
    const runnerMat = mat({ color: theme.tableRunner, roughness: 0.62, metalness: 0.02 });
    const passMat = mat({ color: theme.passCounter, roughness: 0.62, metalness: 0.08 });
    const passTopMat = mat({ color: theme.passTop, roughness: 0.5, metalness: 0.12 });

    // 1. Diorama Base Plinth & Tiled Dining/Kitchen Floors
    const basePlinth = new THREE.Mesh(
      track(new THREE.BoxGeometry(27.2, 0.7, 15.6)),
      slabMat
    );
    basePlinth.position.set(0, -0.35, 0);
    basePlinth.receiveShadow = true;
    root.add(basePlinth);

    const diningTex = track(
      makeCheckeredFloorTexture(
        theme.floorDiningA,
        theme.floorDiningB,
        maxAniso,
        9,
        6,
        theme.id === 'classic'
      )
    );
    const diningFloor = new THREE.Mesh(
      track(new THREE.PlaneGeometry(18.6, 14.4)),
      mat({
        map: diningTex,
        roughness: theme.id === 'neon' ? 0.28 : 0.78,
        metalness: theme.id === 'neon' ? 0.25 : 0.02,
      })
    );
    diningFloor.rotation.x = -Math.PI / 2;
    diningFloor.position.set(-3.7, 0.01, 0);
    diningFloor.receiveShadow = true;
    root.add(diningFloor);

    const kitchenTex = track(
      makeCheckeredFloorTexture(theme.floorKitchenA, theme.floorKitchenB, maxAniso, 4, 8, false)
    );
    const kitchenFloor = new THREE.Mesh(
      track(new THREE.PlaneGeometry(7.2, 14.4)),
      mat({
        map: kitchenTex,
        roughness: 0.5,
        metalness: 0.06,
      })
    );
    kitchenFloor.rotation.x = -Math.PI / 2;
    kitchenFloor.position.set(9.35, 0.03, 0);
    kitchenFloor.receiveShadow = true;
    root.add(kitchenFloor);

    // 2. Environment-Specific Architecture & Exterior Backdrop
    const buildClassicWall = (openWindowMode: boolean) => {
      const backWall = new THREE.Mesh(
        track(new THREE.BoxGeometry(27.0, 4.4, 0.5)),
        wallMat
      );
      backWall.position.set(0, 2.2, -7.55);
      backWall.castShadow = true;
      backWall.receiveShadow = true;
      root.add(backWall);

      const wallCap = new THREE.Mesh(
        track(new THREE.BoxGeometry(27.3, 0.35, 0.72)),
        trimMat
      );
      wallCap.position.set(0, 4.48, -7.55);
      wallCap.castShadow = true;
      root.add(wallCap);

      const winMat = mat({
        color: theme.windowGlow,
        emissive: theme.windowGlow,
        emissiveIntensity: openWindowMode ? 0.32 : 0.55,
        roughness: 0.2,
        transparent: openWindowMode,
        opacity: openWindowMode ? 0.36 : 1,
      });
      const curtainM = mat({ color: theme.curtainColor, roughness: 0.7 });

      [-7.4, -1.6, 4.2].forEach((wx) => {
        const frame = new THREE.Mesh(
          track(new THREE.BoxGeometry(3.6, 2.5, 0.14)),
          mat({ color: 0x3a2030, roughness: 0.65 })
        );
        frame.position.set(wx, 2.5, -7.28);
        root.add(frame);

        const glass = new THREE.Mesh(track(new THREE.BoxGeometry(3.15, 2.1, 0.08)), winMat);
        glass.position.set(wx, 2.5, -7.23);
        root.add(glass);

        if (!openWindowMode) {
          [-1.32, 1.32].forEach((cx) => {
            const curtain = new THREE.Mesh(
              track(new THREE.BoxGeometry(0.55, 2.15, 0.18)),
              curtainM
            );
            curtain.position.set(wx + cx, 2.52, -7.18);
            root.add(curtain);
          });
        }
        const sill = new THREE.Mesh(track(new THREE.BoxGeometry(3.9, 0.18, 0.35)), trimMat);
        sill.position.set(wx, 1.3, -7.18);
        root.add(sill);
      });

      [-4.5, 1.3].forEach((sx) => {
        const sconce = new THREE.Mesh(
          track(new THREE.ConeGeometry(0.28, 0.52, 12)),
          mat({
            color: theme.emissiveAccent,
            emissive: theme.emissiveAccent,
            emissiveIntensity: 0.9,
          })
        );
        sconce.position.set(sx, 2.95, -7.15);
        root.add(sconce);
      });
    };

    if (theme.id === 'classic') {
      buildClassicWall(false);
    } else if (theme.id === 'underwater') {
      // Curved panoramic aquarium glass + outer reef + animated swimming fish + bubbles
      const frameRing = new THREE.Mesh(
        track(new THREE.BoxGeometry(27.0, 0.45, 0.55)),
        wallMat
      );
      frameRing.position.set(0, 4.45, -7.55);
      root.add(frameRing);

      const lowerWainscot = new THREE.Mesh(
        track(new THREE.BoxGeometry(27.0, 1.15, 0.55)),
        wallMat
      );
      lowerWainscot.position.set(0, 0.58, -7.55);
      root.add(lowerWainscot);

      const glassWall = new THREE.Mesh(
        track(new THREE.BoxGeometry(26.4, 3.1, 0.12)),
        mat({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.24,
          roughness: 0.1,
          metalness: 0.15,
        })
      );
      glassWall.position.set(0, 2.7, -7.55);
      root.add(glassWall);

      [-13.2, -6.6, 0, 6.6, 13.2].forEach((px) => {
        const pillar = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.45, 4.4, 0.6)),
          wallMat
        );
        pillar.position.set(px, 2.2, -7.55);
        root.add(pillar);
      });

      // Outer seabed & vibrant coral spires behind the aquarium glass
      const seaFloor = new THREE.Mesh(
        track(new THREE.PlaneGeometry(54, 24)),
        mat({ color: 0x093148, roughness: 0.9 })
      );
      seaFloor.rotation.x = -Math.PI / 2;
      seaFloor.position.set(0, -0.5, -18);
      root.add(seaFloor);

      const coralColors = [0xf472b6, 0x2dd4bf, 0xfb923c, 0x818cf8];
      for (let i = 0; i < 12; i++) {
        const cx = -13 + i * 2.4;
        const h = 1.4 + (i % 3) * 0.95;
        const coral = new THREE.Mesh(
          track(new THREE.CapsuleGeometry(0.32, h, 4, 8)),
          mat({
            color: coralColors[i % coralColors.length],
            emissive: coralColors[i % coralColors.length],
            emissiveIntensity: 0.22,
            roughness: 0.65,
          })
        );
        coral.position.set(cx, h * 0.5 - 0.2, -10.5 - (i % 3) * 1.8);
        coral.rotation.z = ((i % 2) * 2 - 1) * 0.14;
        root.add(coral);
      }

      // Swimming Fish
      for (let f = 0; f < 6; f++) {
        const fishGroup = new THREE.Group();
        const fColor = f % 2 === 0 ? 0xfbbf24 : 0xf472b6;
        const body = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.28, 10, 8)),
          mat({ color: fColor, emissive: fColor, emissiveIntensity: 0.35 })
        );
        body.scale.set(1.5, 0.85, 0.6);
        fishGroup.add(body);
        const tail = new THREE.Mesh(
          track(new THREE.ConeGeometry(0.22, 0.36, 4)),
          mat({ color: 0xfef08a })
        );
        tail.rotation.z = Math.PI / 2;
        tail.position.x = -0.42;
        fishGroup.add(tail);
        const bx = -9 + f * 3.6;
        const by = 1.8 + (f % 3) * 0.75;
        const bz = -9.4 - (f % 2) * 1.4;
        fishGroup.position.set(bx, by, bz);
        root.add(fishGroup);
        actors.floatingMotes.push({
          mesh: fishGroup,
          baseX: bx,
          baseY: by,
          baseZ: bz,
          speed: 0.45 + f * 0.1,
          phase: f * 1.3,
          kind: 'fish',
        });
      }

      // Floating Air Bubbles
      for (let b = 0; b < 16; b++) {
        const bubble = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.11 + (b % 3) * 0.04, 8, 8)),
          mat({
            color: 0xe0f2fe,
            transparent: true,
            opacity: 0.65,
            roughness: 0.1,
            emissive: 0x38bdf8,
            emissiveIntensity: 0.25,
          })
        );
        const bx = -11.5 + b * 1.55;
        const by = 0.6 + (b % 4) * 0.9;
        const bz = -8.6 - (b % 3) * 0.9;
        bubble.position.set(bx, by, bz);
        root.add(bubble);
        actors.floatingMotes.push({
          mesh: bubble,
          baseX: bx,
          baseY: by,
          baseZ: bz,
          speed: 0.7 + (b % 3) * 0.25,
          phase: b * 0.7,
          kind: 'bubble',
        });
      }
    } else if (theme.id === 'streetside') {
      // Exterior Evening Cobblestone Promenade + Café Fence + Striped Awning + Streetlamps
      const streetTex = track(makeCheckeredFloorTexture('#473B4E', '#3A3040', maxAniso, 14, 10));
      const streetPlane = new THREE.Mesh(
        track(new THREE.PlaneGeometry(52, 34)),
        mat({ map: streetTex, roughness: 0.88 })
      );
      streetPlane.rotation.x = -Math.PI / 2;
      streetPlane.position.set(0, -0.72, -1);
      streetPlane.receiveShadow = true;
      root.add(streetPlane);

      // Wrought-iron low perimeter fence along back
      const railTop = new THREE.Mesh(
        track(new THREE.BoxGeometry(27.0, 0.14, 0.18)),
        mat({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 })
      );
      railTop.position.set(0, 1.35, -7.5);
      root.add(railTop);
      for (let p = -12.5; p <= 12.5; p += 2.5) {
        const post = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.1, 0.12, 1.45, 8)),
          mat({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 })
        );
        post.position.set(p, 0.72, -7.5);
        root.add(post);
      }

      // Striped Bistro Awning Overhang Along Back Terrace
      for (let a = 0; a < 18; a++) {
        const stripe = new THREE.Mesh(
          track(new THREE.BoxGeometry(1.48, 0.14, 2.2)),
          mat({ color: a % 2 === 0 ? 0xd9485b : 0xfff8eb, roughness: 0.65 })
        );
        stripe.position.set(-12.6 + a * 1.48, 3.85, -7.0);
        stripe.rotation.x = 0.28;
        stripe.castShadow = true;
        root.add(stripe);
      }

      // Twin Parisian Streetlamps Behind Fence
      [-9.5, 4.5].forEach((lx) => {
        const pole = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.11, 0.16, 4.8, 8)),
          mat({ color: 0x1f2937, metalness: 0.65, roughness: 0.35 })
        );
        pole.position.set(lx, 2.1, -9.2);
        root.add(pole);

        const globe = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.42, 12, 10)),
          mat({
            color: 0xfef08a,
            emissive: 0xfbbf24,
            emissiveIntensity: 1.4,
            roughness: 0.2,
          })
        );
        globe.position.set(lx, 4.65, -9.2);
        root.add(globe);
      });
    } else if (theme.id === 'rooftop') {
      // Glass Safety Balustrade + City Skyline Silhouettes + Overhead String Lights + Moon
      const glassRail = new THREE.Mesh(
        track(new THREE.BoxGeometry(26.8, 1.3, 0.1)),
        mat({ color: 0x93c5fd, transparent: true, opacity: 0.28, roughness: 0.15 })
      );
      glassRail.position.set(0, 0.7, -7.55);
      root.add(glassRail);

      const topHandrail = new THREE.Mesh(
        track(new THREE.BoxGeometry(27.0, 0.12, 0.18)),
        mat({ color: 0x475569, metalness: 0.6, roughness: 0.3 })
      );
      topHandrail.position.set(0, 1.38, -7.55);
      root.add(topHandrail);

      // Skyline Towers Behind Terrace
      for (let t = 0; t < 13; t++) {
        const tx = -20 + t * 3.3;
        const th = 4.5 + ((t * 7) % 6) * 1.4;
        const tower = new THREE.Mesh(
          track(new THREE.BoxGeometry(2.6, th, 2.4)),
          mat({ color: 0x18233d, roughness: 0.85 })
        );
        tower.position.set(tx, th * 0.5 - 3.5, -14.5 - (t % 3) * 2.2);
        root.add(tower);

        const litStrip = new THREE.Mesh(
          track(new THREE.BoxGeometry(1.7, 0.22, 0.1)),
          mat({
            color: 0xfef08a,
            emissive: 0xfbbf24,
            emissiveIntensity: 0.9,
          })
        );
        litStrip.position.set(tx, th - 4.2, -13.25 - (t % 3) * 2.2);
        root.add(litStrip);
      }

      // Moon Orb
      const moon = new THREE.Mesh(
        track(new THREE.SphereGeometry(1.5, 18, 14)),
        mat({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.95 })
      );
      moon.position.set(11.5, 9.5, -18);
      root.add(moon);

      // Overhead String Light Posts & Glowing Bulbs
      [-13.0, 0, 13.0].forEach((px) => {
        const post = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.1, 0.1, 4.4, 8)),
          mat({ color: 0x334155, metalness: 0.5 })
        );
        post.position.set(px, 2.2, -7.45);
        root.add(post);
      });
      for (let b = 0; b < 15; b++) {
        const bx = -12 + b * 1.72;
        const sag = Math.sin((b / 14) * Math.PI) * 0.65;
        const bulbMat = mat({
          color: 0xfef08a,
          emissive: 0xfbbf24,
          emissiveIntensity: 1.5,
        });
        actors.stringBulbs.push(bulbMat);
        const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 8, 8)), bulbMat);
        bulb.position.set(bx, 4.35 - sag, -7.35);
        root.add(bulb);
      }
    } else if (theme.id === 'neon') {
      // Cyberpunk Neon Alley Wall + Glowing Tube Signage + Holographic Motes
      const backWall = new THREE.Mesh(
        track(new THREE.BoxGeometry(27.0, 4.4, 0.5)),
        wallMat
      );
      backWall.position.set(0, 2.2, -7.55);
      root.add(backWall);

      const neonPinkMat = mat({
        color: 0xf472b6,
        emissive: 0xec4899,
        emissiveIntensity: 1.7,
      });
      const neonCyanMat = mat({
        color: 0x67e8f9,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.7,
      });
      actors.neonStrips.push(neonPinkMat, neonCyanMat);

      const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(26.6, 0.14, 0.14)), neonCyanMat);
      topBar.position.set(0, 4.2, -7.25);
      root.add(topBar);

      const signTex1 = track(makeNeonSignTexture('LA COMANDA', '#22D3EE', maxAniso));
      const sign1 = new THREE.Mesh(
        track(new THREE.PlaneGeometry(5.2, 1.3)),
        mat({ map: signTex1, emissive: 0xffffff, emissiveMap: signTex1, emissiveIntensity: 0.9 })
      );
      sign1.position.set(-5.8, 2.6, -7.26);
      root.add(sign1);

      const signTex2 = track(makeNeonSignTexture('TAPAS · 24H', '#EC4899', maxAniso));
      const sign2 = new THREE.Mesh(
        track(new THREE.PlaneGeometry(5.2, 1.3)),
        mat({ map: signTex2, emissive: 0xffffff, emissiveMap: signTex2, emissiveIntensity: 0.9 })
      );
      sign2.position.set(3.4, 2.6, -7.26);
      root.add(sign2);

      // Glowing cyber rain motes
      for (let m = 0; m < 14; m++) {
        const mote = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.08, 0.42, 0.08)),
          m % 2 === 0 ? neonCyanMat : neonPinkMat
        );
        const mx = -12 + m * 1.85;
        const my = 1.4 + (m % 4) * 1.1;
        const mz = -6.8 + (m % 5) * 2.8;
        mote.position.set(mx, my, mz);
        root.add(mote);
        actors.floatingMotes.push({
          mesh: mote,
          baseX: mx,
          baseY: my,
          baseZ: mz,
          speed: 1.4 + (m % 3) * 0.4,
          phase: m * 0.5,
          kind: 'holo',
        });
      }
    } else if (theme.id === 'futuristic') {
      // Orbital Pod Panoramic Viewport + Planet Horizon + Starfield
      const lowerBulkhead = new THREE.Mesh(
        track(new THREE.BoxGeometry(27.0, 1.1, 0.5)),
        wallMat
      );
      lowerBulkhead.position.set(0, 0.55, -7.55);
      root.add(lowerBulkhead);

      const upperBulkhead = new THREE.Mesh(
        track(new THREE.BoxGeometry(27.0, 0.55, 0.5)),
        wallMat
      );
      upperBulkhead.position.set(0, 4.3, -7.55);
      root.add(upperBulkhead);

      [-12.8, -4.3, 4.3, 12.8].forEach((px) => {
        const rib = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.55, 4.3, 0.65)),
          wallMat
        );
        rib.position.set(px, 2.25, -7.55);
        root.add(rib);
      });

      const holoRing = new THREE.Mesh(
        track(new THREE.TorusGeometry(2.1, 0.07, 10, 40)),
        mat({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 1.5 })
      );
      holoRing.rotation.x = Math.PI / 2;
      holoRing.position.set(-1.6, 3.6, -0.3);
      root.add(holoRing);
      actors.floatingMotes.push({
        mesh: holoRing,
        baseX: -1.6,
        baseY: 3.6,
        baseZ: -0.3,
        speed: 1.1,
        phase: 0,
        kind: 'holo',
      });

      // Distant Glowing Exoplanet Curve + Stars
      const planet = new THREE.Mesh(
        track(new THREE.SphereGeometry(11.5, 28, 20)),
        mat({
          color: 0x0284c7,
          emissive: 0x0369a1,
          emissiveIntensity: 0.45,
          roughness: 0.7,
        })
      );
      planet.position.set(-3, -6.5, -24);
      root.add(planet);

      for (let s = 0; s < 24; s++) {
        const star = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.08 + (s % 3) * 0.03, 6, 6)),
          mat({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 1.4 })
        );
        star.position.set(-22 + s * 1.9, 2.5 + ((s * 5) % 8), -16 - (s % 4) * 2.5);
        root.add(star);
      }
    }

    // 3. Entrance OPEN Mat (Bottom-Left) + Waiting Carpet + Host Podium + Queued Guests
    const openMatTex = track(makeOpenMatTexture(maxAniso));
    const openMat = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.2, 0.08, 1.35)),
      mat({ map: openMatTex, roughness: 0.7 })
    );
    openMat.position.set(-10.4, 0.05, 6.25);
    openMat.receiveShadow = true;
    root.add(openMat);

    // Waiting Carpet Track
    const waitCarpet = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.45, 0.05, 10.2)),
      mat({ color: theme.waitCarpet, roughness: 0.85 })
    );
    waitCarpet.position.set(-10.2, 0.03, -0.5);
    waitCarpet.receiveShadow = true;
    root.add(waitCarpet);

    // Host Podium Top-Left
    const podiumGroup = new THREE.Group();
    const podiumBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.4, 1.35, 1.2)),
      mat({ color: 0x3b8f74, roughness: 0.62 })
    );
    podiumBody.position.y = 0.68;
    podiumBody.castShadow = true;
    podiumGroup.add(podiumBody);
    const podiumTop = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.56, 0.18, 1.34)),
      trimMat
    );
    podiumTop.position.y = 1.42;
    podiumGroup.add(podiumTop);
    const podiumMenu = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.7, 0.08, 0.5)),
      mat({ color: 0xfff8f0 })
    );
    podiumMenu.position.set(0, 1.54, 0.1);
    podiumMenu.rotation.x = 0.2;
    podiumGroup.add(podiumMenu);
    podiumGroup.position.set(-9.5, 0, -5.6);
    root.add(podiumGroup);

    // Helper: Composite Voxel Character (Head, Eyes, Shirt/Pants)
    const createVoxelPerson = (
      shirtColor: number,
      hairColor = 0x5c382e,
      isChef = false,
      isStylist = false
    ) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.56, 0.64, 0.44)),
        mat({ color: shirtColor, roughness: 0.68 })
      );
      body.position.y = 0.42;
      body.castShadow = true;
      g.add(body);

      const head = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.58, 0.56, 0.56)),
        mat({ color: 0xfad3b6, roughness: 0.65 })
      );
      head.position.y = 1.04;
      head.castShadow = true;
      g.add(head);

      const hair = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.6, 0.22, 0.58)),
        mat({ color: hairColor, roughness: 0.78 })
      );
      hair.position.set(0, 1.34, -0.02);
      g.add(hair);

      const eyeMat = mat({ color: 0x1e141c });
      [-0.14, 0.14].forEach((ex) => {
        const eye = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.1, 0.06)), eyeMat);
        eye.position.set(ex, 1.04, 0.28);
        g.add(eye);
      });

      if (isChef) {
        const toque = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.36, 12, 10)),
          mat({ color: 0xffffff, roughness: 0.5 })
        );
        toque.position.y = 1.66;
        toque.castShadow = true;
        g.add(toque);
      }
      if (isStylist) {
        const beret = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.34, 0.28, 0.14, 10)),
          mat({ color: 0xec4899, roughness: 0.55 })
        );
        beret.position.set(0.04, 1.46, 0);
        beret.rotation.z = -0.15;
        g.add(beret);
      }
      return g;
    };

    // Queued Guest Parties along the Left Carpet
    const queueRowColors = [0xf87171, 0xfbbf24, 0x38bdf8, 0x60a5fa];
    queueRowColors.forEach((col, rowIdx) => {
      const count = rowIdx === 0 ? 2 : 3;
      for (let m = 0; m < count; m++) {
        const guest = createVoxelPerson(col, m % 2 === 0 ? 0x6b4433 : 0x3f2a22);
        guest.position.set(-10.7 + m * 0.68, 0.05, -3.6 + rowIdx * 2.05);
        guest.rotation.y = 0.2;
        root.add(guest);
      }
    });

    // 4. Center Elliptical Two-Tone Rug
    const outerRug = new THREE.Mesh(
      track(new THREE.CylinderGeometry(4.4, 4.4, 0.04, 40)),
      mat({ color: theme.rugOuter, roughness: 0.88 })
    );
    outerRug.scale.set(1.25, 1, 0.88);
    outerRug.position.set(-1.55, 0.025, 0.15);
    outerRug.receiveShadow = true;
    root.add(outerRug);

    const innerRug = new THREE.Mesh(
      track(new THREE.CylinderGeometry(3.15, 3.15, 0.05, 36)),
      mat({ color: theme.rugInner, roughness: 0.86 })
    );
    innerRug.scale.set(1.22, 1, 0.84);
    innerRug.position.set(-1.55, 0.032, 0.15);
    innerRug.receiveShadow = true;
    root.add(innerRug);

    // 5. Composite Multi-Part Dining Tables + Chairs (Matching Reference Layout)
    const createTableAndChairs = (
      x: number,
      z: number,
      width: number,
      depth: number,
      leftChairColor: number,
      rightChairColor: number,
      seatsPerSide: number
    ) => {
      const tg = new THREE.Group();
      tg.position.set(x, 0, z);

      // Draped table skirt + gold band + tablecloth top + center runner + pad
      const skirt = new THREE.Mesh(
        track(new THREE.BoxGeometry(width, 0.92, depth)),
        skirtMat
      );
      skirt.position.y = 0.46;
      skirt.castShadow = true;
      skirt.receiveShadow = true;
      tg.add(skirt);

      const band = new THREE.Mesh(
        track(new THREE.BoxGeometry(width + 0.04, 0.1, depth + 0.04)),
        trimMat
      );
      band.position.y = 0.12;
      tg.add(band);

      const top = new THREE.Mesh(
        track(new THREE.BoxGeometry(width + 0.08, 0.12, depth + 0.08)),
        tableTopMat
      );
      top.position.y = 0.96;
      top.castShadow = true;
      top.receiveShadow = true;
      tg.add(top);

      const runner = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.54, 0.03, depth + 0.1)),
        runnerMat
      );
      runner.position.y = 1.03;
      tg.add(runner);

      const pad = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 14)),
        mat({ color: theme.curtainColor, roughness: 0.5 })
      );
      pad.position.y = 1.05;
      tg.add(pad);

      // Cyber neon underglow strip
      if (theme.id === 'neon') {
        const glowMat = mat({
          color: 0x22d3ee,
          emissive: 0x06b6d4,
          emissiveIntensity: 1.4,
        });
        actors.neonStrips.push(glowMat);
        const strip = new THREE.Mesh(
          track(new THREE.BoxGeometry(width + 0.12, 0.06, depth + 0.12)),
          glowMat
        );
        strip.position.y = 0.04;
        tg.add(strip);
      }

      const makeChair = (colHex: number, dir: 1 | -1) => {
        const cg = new THREE.Group();
        const cMat = mat({ color: colHex, roughness: 0.55 });
        const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.22, 0.62)), cMat);
        seat.position.y = 0.38;
        seat.castShadow = true;
        cg.add(seat);
        const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.78, 0.6)), cMat);
        back.position.set(dir * 0.22, 0.76, 0);
        back.castShadow = true;
        cg.add(back);
        return cg;
      };

      const zStep = seatsPerSide > 1 ? (depth - 0.75) / (seatsPerSide - 1) : 0;
      const zStart = seatsPerSide > 1 ? -(depth - 0.75) / 2 : 0;
      for (let s = 0; s < seatsPerSide; s++) {
        const sz = zStart + s * zStep;
        const cLeft = makeChair(leftChairColor, -1);
        cLeft.position.set(-width / 2 - 0.45, 0, sz);
        tg.add(cLeft);

        const cRight = makeChair(rightChairColor, 1);
        cRight.position.set(width / 2 + 0.45, 0, sz);
        tg.add(cRight);
      }

      root.add(tg);
    };

    // Match reference table layout (2p top row, 4p center, 4p & 6p bottom row)
    createTableAndChairs(-4.6, -4.6, 2.2, 1.55, 0x3b82f6, 0xf97316, 1);
    createTableAndChairs(-0.6, -4.6, 2.2, 1.55, 0xf8fafc, 0xf8fafc, 1);
    createTableAndChairs(3.4, -4.4, 2.5, 2.15, 0xf8fafc, 0x3b82f6, 2);

    createTableAndChairs(-1.55, -0.3, 2.45, 2.4, 0x3b82f6, 0x3b82f6, 2);

    createTableAndChairs(-5.5, 3.6, 2.45, 2.4, 0xfacc15, 0xfacc15, 2);
    createTableAndChairs(-1.1, 3.6, 2.45, 2.4, 0x3b82f6, 0xf97316, 2);
    createTableAndChairs(3.5, 3.6, 2.65, 3.05, 0xf97316, 0xf97316, 3);

    // 6. Kitchen Pass Counter, Stove Counter, Chef NPC
    const passGroup = new THREE.Group();
    const passBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.7, 1.12, 8.2)),
      passMat
    );
    passBody.position.set(6.55, 0.56, -1.2);
    passBody.castShadow = true;
    passBody.receiveShadow = true;
    passGroup.add(passBody);

    for (let i = 0; i < 4; i++) {
      const slot = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.3, 0.1, 1.45)),
        passTopMat
      );
      slot.position.set(6.55, 1.15, -4.0 + i * 1.85);
      passGroup.add(slot);
    }
    const bell = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.18, 10, 8)),
      mat({ color: 0xfde047, metalness: 0.75, roughness: 0.2 })
    );
    bell.position.set(6.55, 1.24, -5.05);
    passGroup.add(bell);
    root.add(passGroup);

    // Back-Right Stove Counter + Skillet
    const stoveCounter = new THREE.Mesh(
      track(new THREE.BoxGeometry(5.2, 1.12, 1.65)),
      passMat
    );
    stoveCounter.position.set(9.8, 0.56, -5.6);
    stoveCounter.castShadow = true;
    root.add(stoveCounter);

    const skillet = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.55, 0.52, 0.14, 16)),
      mat({ color: 0x334155, metalness: 0.65, roughness: 0.35 })
    );
    skillet.position.set(11.3, 1.18, -5.6);
    root.add(skillet);

    const chef = createVoxelPerson(0xfffdf7, 0x8d5b4c, true, false);
    chef.position.set(8.45, 0.03, -4.2);
    chef.rotation.y = -0.35;
    root.add(chef);
    actors.chefGroup = chef;

    // 7. Bottom Row Stations (Vinyl Turntable, Dessert Cloche, Phone Desk, Drink Cooler, Stylist NPC)
    // Vinyl Station
    const vinylGroup = new THREE.Group();
    const vCab = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.15, 1.05, 1.45)),
      mat({ color: 0xb68973, roughness: 0.68 })
    );
    vCab.position.y = 0.52;
    vCab.castShadow = true;
    vinylGroup.add(vCab);
    const vTop = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.25, 0.14, 1.55)),
      mat({ color: 0x7dd3fc, roughness: 0.38 })
    );
    vTop.position.y = 1.1;
    vinylGroup.add(vTop);
    const disc = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.52, 0.52, 0.06, 20)),
      mat({ color: 0x1e293b, roughness: 0.3, metalness: 0.3 })
    );
    disc.position.set(-0.2, 1.2, 0);
    vinylGroup.add(disc);
    const labelDot = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 14)),
      mat({ color: 0xf43f5e })
    );
    labelDot.position.set(-0.2, 1.21, 0);
    vinylGroup.add(labelDot);
    vinylGroup.position.set(-5.3, 0, 6.2);
    root.add(vinylGroup);
    actors.vinylDisc = disc;

    // Dessert Stand
    const desGroup = new THREE.Group();
    const desBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.1, 1.05, 1.4)),
      passMat
    );
    desBody.position.y = 0.52;
    desBody.castShadow = true;
    desGroup.add(desBody);
    const desTop = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.22, 0.14, 1.5)),
      mat({ color: 0xfffdf7, roughness: 0.3 })
    );
    desTop.position.y = 1.1;
    desGroup.add(desTop);
    const cloche = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.45, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      mat({ color: 0xbae6fd, transparent: true, opacity: 0.42, roughness: 0.1 })
    );
    cloche.position.set(0.35, 1.16, 0);
    desGroup.add(cloche);
    desGroup.position.set(-1.3, 0, 6.2);
    root.add(desGroup);

    // Rotary Phone Desk
    const phoneGroup = new THREE.Group();
    const pBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.05, 1.05, 1.4)),
      passMat
    );
    pBody.position.y = 0.52;
    pBody.castShadow = true;
    phoneGroup.add(pBody);
    const pTop = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.15, 0.14, 1.5)),
      mat({ color: 0xf9a8d4, roughness: 0.45 })
    );
    pTop.position.y = 1.1;
    phoneGroup.add(pTop);
    const rotary = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.62, 0.34, 0.55)),
      mat({ color: 0x3b2331, roughness: 0.4 })
    );
    rotary.position.set(-0.25, 1.34, 0);
    phoneGroup.add(rotary);
    phoneGroup.position.set(2.5, 0, 6.2);
    root.add(phoneGroup);

    // Drink Cooler + Stylist NPC + Side Cooler (Bottom-Right)
    const coolerGroup = new THREE.Group();
    const cBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.2, 1.65, 1.9)),
      mat({ color: 0x64748b, roughness: 0.42, metalness: 0.2 })
    );
    cBody.position.y = 0.82;
    cBody.castShadow = true;
    coolerGroup.add(cBody);
    const cDoor = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.75, 1.05, 0.12)),
      mat({
        color: 0x67e8f9,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.45,
        roughness: 0.15,
      })
    );
    cDoor.position.set(0, 0.85, 0.94);
    coolerGroup.add(cDoor);
    coolerGroup.position.set(7.4, 0.03, 4.65);
    root.add(coolerGroup);

    const stylist = createVoxelPerson(0xf43f5e, 0x6b3a2e, false, true);
    stylist.position.set(9.75, 0.03, 5.1);
    stylist.rotation.y = -0.25;
    root.add(stylist);
    actors.stylistGroup = stylist;

    const sideMini = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.4, 1.25, 1.35)),
      mat({ color: 0x64748b, roughness: 0.45, metalness: 0.2 })
    );
    sideMini.position.set(11.6, 0.65, 5.2);
    sideMini.castShadow = true;
    root.add(sideMini);

    // 8. Corner Theme Foliage / Planters
    const createCornerPlanter = (px: number, pz: number) => {
      const pg = new THREE.Group();
      const pot = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.55, 0.4, 0.82, 12)),
        mat({ color: theme.potColor, roughness: 0.6 })
      );
      pot.position.y = 0.41;
      pot.castShadow = true;
      pg.add(pot);

      const trunk = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.11, 0.14, 0.85, 8)),
        mat({ color: 0x78350f, roughness: 0.85 })
      );
      trunk.position.y = 1.1;
      pg.add(trunk);

      const crown = new THREE.Mesh(
        track(
          theme.id === 'neon' || theme.id === 'futuristic'
            ? new THREE.OctahedronGeometry(0.72, 0)
            : new THREE.IcosahedronGeometry(0.72, 1)
        ),
        mat({
          color: theme.foliageA,
          emissive: theme.id === 'neon' || theme.id === 'underwater' ? theme.foliageA : 0x000000,
          emissiveIntensity: theme.id === 'neon' || theme.id === 'underwater' ? 0.35 : 0,
          roughness: 0.65,
        })
      );
      crown.position.y = 1.75;
      crown.castShadow = true;
      pg.add(crown);

      [
        [0.32, 1.85, 0.44],
        [-0.3, 1.65, 0.42],
      ].forEach(([ox, oy, oz]) => {
        const fruit = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.14, 8, 8)),
          mat({
            color: theme.foliageB,
            emissive: theme.id === 'neon' ? theme.foliageB : 0x000000,
            emissiveIntensity: 0.6,
          })
        );
        fruit.position.set(ox, oy, oz);
        pg.add(fruit);
      });

      pg.position.set(px, 0, pz);
      root.add(pg);
    };

    createCornerPlanter(-8.6, -6.0);
    createCornerPlanter(5.0, -6.0);
    createCornerPlanter(-8.2, 6.2);
    createCornerPlanter(5.15, 6.2);

    // Resize Observer + Window Resize
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h);
      if (!orbitRef.current?.enabled) {
        applyFramedStaticCamera();
      } else {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    // Render Loop
    let animId = 0;
    const clock = new THREE.Clock();
    const tick = () => {
      animId = window.requestAnimationFrame(tick);
      const t = clock.getElapsedTime();

      if (animateAmbientRef.current) {
        if (actors.vinylDisc) {
          actors.vinylDisc.rotation.y = t * 1.4;
        }
        if (actors.chefGroup) {
          actors.chefGroup.position.y = 0.03 + Math.abs(Math.sin(t * 2.5)) * 0.05;
        }
        if (actors.stylistGroup) {
          actors.stylistGroup.position.y = 0.03 + Math.abs(Math.sin(t * 2.2 + 1)) * 0.05;
        }
        for (const mote of actors.floatingMotes) {
          if (mote.kind === 'bubble') {
            mote.mesh.position.y = mote.baseY + ((t * mote.speed + mote.phase) % 2.8);
            mote.mesh.position.x = mote.baseX + Math.sin(t * 1.5 + mote.phase) * 0.2;
          } else if (mote.kind === 'fish') {
            mote.mesh.position.x = mote.baseX + Math.sin(t * mote.speed + mote.phase) * 2.6;
            mote.mesh.position.y = mote.baseY + Math.cos(t * 1.2 + mote.phase) * 0.18;
          } else if (mote.kind === 'holo') {
            if (mote.mesh instanceof THREE.Mesh && mote.mesh.geometry instanceof THREE.TorusGeometry) {
              mote.mesh.rotation.z = t * 0.5;
              mote.mesh.position.y = mote.baseY + Math.sin(t * 1.5) * 0.16;
            } else {
              mote.mesh.position.y =
                3.8 - ((t * mote.speed + mote.phase) % 3.5);
            }
          }
        }
        actors.stringBulbs.forEach((bMat, idx) => {
          bMat.emissiveIntensity = 1.2 + Math.sin(t * 3 + idx * 0.6) * 0.35;
        });
      }

      if (orbitRef.current?.enabled) {
        orbitRef.current.update();
      }
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      window.cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
    };
  }, [activeThemeId]);

  const currentTheme =
    BISTRO_3D_THEMES.find((t) => t.id === activeThemeId) || BISTRO_3D_THEMES[0];

  return (
    <div className="fixed inset-0 w-full h-[100dvh] bg-[#0B0609] overflow-hidden select-none">
      {/* WebGL Canvas Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Optional Safe-Frame Preview Overlay (evaluate Mobile 9:16 vs Desktop 16:9 framing) */}
      {frameGuide !== 'OFF' && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div
            className={`border-2 border-dashed border-[#FDE047]/80 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] flex items-start justify-end p-2 ${
              frameGuide === 'MOBILE' ? 'aspect-[9/16] h-[88dvh]' : 'aspect-video w-[86vw] max-h-[82dvh]'
            }`}
          >
            <span className="px-2 py-0.5 rounded bg-[#1E1118] text-[#FDE047] font-mono text-[10px] font-bold">
              {frameGuide === 'MOBILE' ? 'MOBILE 9:16 CROP' : 'DESKTOP 16:9 CROP'}
            </span>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Floating Controls (no backdrop-blur over WebGL) */}
      <header className="fixed top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiBack();
              onBack();
            }}
            className="px-3 py-2 rounded-xl bg-[#1E1118]/92 text-[#FDE68A] border border-[#5E3E4D] font-display font-bold text-xs shadow-lg hover:bg-[#2F1B26] active:translate-y-[1px] flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Menu</span>
          </button>

          <div className="px-3 py-1.5 rounded-xl bg-[#1E1118]/92 border border-[#5E3E4D] shadow-lg">
            <div className="text-[10px] font-mono font-bold text-[#F7BA55]">
              EXPERIMENTAL 3D DIORAMA
            </div>
            <div className="text-xs font-display font-bold text-[#FFFDF7]">
              {currentTheme.name} · {currentTheme.tag}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            setControlsCollapsed((c) => !c);
          }}
          className="pointer-events-auto px-3 py-2 rounded-xl bg-[#1E1118]/92 text-[#FFFDF7] border border-[#5E3E4D] font-display font-bold text-xs shadow-lg hover:bg-[#2F1B26] flex items-center gap-1.5 cursor-pointer"
        >
          <Sliders className="w-3.5 h-3.5 text-[#F7BA55]" />
          <span>{controlsCollapsed ? 'Controls' : 'Hide'}</span>
        </button>
      </header>

      {/* Collapsible Bottom Dock */}
      {!controlsCollapsed && (
        <footer className="fixed bottom-3 inset-x-3 z-20 flex justify-center pointer-events-none">
          <div className="pointer-events-auto max-w-[920px] w-full rounded-2xl bg-[#1E1118]/94 border border-[#5E3E4D] shadow-2xl p-2.5 sm:p-3 space-y-2 text-[#FFFDF7]">
            {/* Environment Theme Picker */}
            <div className="flex items-center gap-1.5 overflow-x-auto bistro-scroll-none">
              {BISTRO_3D_THEMES.map((t) => {
                const active = t.id === activeThemeId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      soundFX.playUiNode();
                      setActiveThemeId(t.id);
                    }}
                    className={`px-3 py-1.5 rounded-xl font-display font-bold text-xs shrink-0 transition-all cursor-pointer flex flex-col items-start ${
                      active
                        ? 'bg-[#F7BA55] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                        : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
                    }`}
                  >
                    <span>{t.name}</span>
                    <span
                      className={`text-[10px] font-normal ${
                        active ? 'text-[#5C2D24]' : 'text-[#C8B28E]'
                      }`}
                    >
                      {t.tag}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Camera & Viewport Safe-Frame Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setOrbitEnabled((v) => !v);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg font-display font-bold text-[11px] flex items-center gap-1.5 cursor-pointer ${
                    orbitEnabled
                      ? 'bg-[#38BDF8] text-[#0F172A]'
                      : 'bg-[#311B29] text-[#FDE68A] hover:bg-[#422638]'
                  }`}
                >
                  {orbitEnabled ? <Move3d className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  <span>{orbitEnabled ? 'Orbit Inspect' : 'Static Camera'}</span>
                </button>

                {orbitEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setOrbitEnabled(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638] font-display font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Snap Static</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setAnimateAmbient((v) => !v);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg font-display font-bold text-[11px] flex items-center gap-1 cursor-pointer ${
                    animateAmbient
                      ? 'bg-[#2E856E] text-white'
                      : 'bg-[#311B29] text-[#D7C4AB]'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Motion</span>
                </button>
              </div>

              <div className="flex items-center gap-1">
                <span className="text-[10px] font-mono text-[#C8B28E] mr-1 hidden sm:inline">
                  Safe-Frame:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setFrameGuide((m) => (m === 'DESKTOP' ? 'OFF' : 'DESKTOP'));
                  }}
                  className={`px-2 py-1 rounded-lg font-mono font-bold text-[11px] flex items-center gap-1 cursor-pointer ${
                    frameGuide === 'DESKTOP'
                      ? 'bg-[#FDE047] text-[#2A1824]'
                      : 'bg-[#311B29] text-[#D7C4AB]'
                  }`}
                >
                  <Monitor className="w-3 h-3" />
                  <span>16:9</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setFrameGuide((m) => (m === 'MOBILE' ? 'OFF' : 'MOBILE'));
                  }}
                  className={`px-2 py-1 rounded-lg font-mono font-bold text-[11px] flex items-center gap-1 cursor-pointer ${
                    frameGuide === 'MOBILE'
                      ? 'bg-[#FDE047] text-[#2A1824]'
                      : 'bg-[#311B29] text-[#D7C4AB]'
                  }`}
                >
                  <Smartphone className="w-3 h-3" />
                  <span>9:16</span>
                </button>
              </div>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};
