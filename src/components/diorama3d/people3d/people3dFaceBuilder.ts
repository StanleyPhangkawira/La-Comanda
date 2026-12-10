import * as THREE from 'three';
import type { People3DGeometryPool } from './people3dGeometryPool';

export interface CharacterFaceHandles {
  neutralGrp: THREE.Group;
  happyGrp: THREE.Group;
  angryGrp: THREE.Group;
  draggedGrp: THREE.Group;
}

export type CharacterFaceMode = 'neutral' | 'happy' | 'angry' | 'dragged';

// Crisp 32x28 logical voxel pixel grid scaled 4x onto 128x112 canvas (NearestFilter)
const GRID_W = 32;
const GRID_H = 28;
const PX = 4;

function markFaceDecor(mesh: THREE.Mesh): THREE.Mesh {
  mesh.userData.skipPbrShadowCast = true;
  mesh.userData.skipPbrShadowReceive = true;
  return mesh;
}

function drawVoxelRect(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  gw: number,
  gh: number,
  fill: string
): void {
  ctx.fillStyle = fill;
  ctx.fillRect(Math.round(gx * PX), Math.round(gy * PX), Math.round(gw * PX), Math.round(gh * PX));
}

function paintVoxelFaceCanvas(params: {
  browHex: string;
  cheekHex: string;
  mode: CharacterFaceMode;
  hasFreckles: boolean;
}): HTMLCanvasElement {
  const { browHex, cheekHex, mode, hasFreckles } = params;
  const canvas = document.createElement('canvas');
  canvas.width = GRID_W * PX;
  canvas.height = GRID_H * PX;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 1. Subtle soft voxel cheek blush blocks (outer lower cheeks)
  ctx.save();
  ctx.globalAlpha = 0.28;
  drawVoxelRect(ctx, 4, 17, 4, 2, cheekHex);
  drawVoxelRect(ctx, 24, 17, 4, 2, cheekHex);
  ctx.restore();

  if (hasFreckles) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    drawVoxelRect(ctx, 5, 17, 1, 1, '#9E5A3E');
    drawVoxelRect(ctx, 7, 18, 1, 1, '#9E5A3E');
    drawVoxelRect(ctx, 24, 18, 1, 1, '#9E5A3E');
    drawVoxelRect(ctx, 26, 17, 1, 1, '#9E5A3E');
    ctx.restore();
  }

  // 2. Crisp dark voxel eyes (matching reference: clean solid dark rectangular pixel blocks!)
  const eyeInk = '#241816';
  if (mode === 'happy') {
    // Cheerful pixel ^ ^ happy eyes
    drawVoxelRect(ctx, 8, 13, 1, 2, eyeInk);
    drawVoxelRect(ctx, 9, 12, 2, 1, eyeInk);
    drawVoxelRect(ctx, 11, 13, 1, 2, eyeInk);

    drawVoxelRect(ctx, 20, 13, 1, 2, eyeInk);
    drawVoxelRect(ctx, 21, 12, 2, 1, eyeInk);
    drawVoxelRect(ctx, 23, 13, 1, 2, eyeInk);
  } else {
    // Clean bold vertical rectangular voxel eyes (3x4 grid blocks)
    drawVoxelRect(ctx, 8, 12, 3, 4, eyeInk);
    drawVoxelRect(ctx, 21, 12, 3, 4, eyeInk);
  }

  // 3. Crisp pixel eyebrows directly above each eye
  const activeBrow = mode === 'angry' ? '#241816' : browHex;
  if (mode === 'angry') {
    drawVoxelRect(ctx, 7, 8, 3, 2, activeBrow);
    drawVoxelRect(ctx, 10, 9, 2, 2, activeBrow);
    drawVoxelRect(ctx, 22, 8, 3, 2, activeBrow);
    drawVoxelRect(ctx, 20, 9, 2, 2, activeBrow);
  } else if (mode === 'happy') {
    drawVoxelRect(ctx, 8, 8, 4, 2, activeBrow);
    drawVoxelRect(ctx, 20, 8, 4, 2, activeBrow);
  } else {
    drawVoxelRect(ctx, 8, 9, 4, 2, activeBrow);
    drawVoxelRect(ctx, 20, 9, 4, 2, activeBrow);
  }

  // 4. Crisp voxel mouth (reference style: clean warm peach-coral horizontal pixel bar!)
  if (mode === 'happy') {
    drawVoxelRect(ctx, 12, 20, 1, 2, '#C8645C');
    drawVoxelRect(ctx, 13, 21, 6, 2, '#D97268');
    drawVoxelRect(ctx, 19, 20, 1, 2, '#C8645C');
  } else if (mode === 'angry') {
    drawVoxelRect(ctx, 12, 22, 2, 1, '#7E3E3A');
    drawVoxelRect(ctx, 14, 21, 4, 1, '#7E3E3A');
    drawVoxelRect(ctx, 18, 22, 2, 1, '#7E3E3A');
  } else {
    // Clean friendly voxel mouth bar (neutral & static drag)
    drawVoxelRect(ctx, 13, 20, 6, 2, '#D88274');
  }

  return canvas;
}

/**
 * Builds razor-sharp blocky voxel character faces (pixel-grid eyes, brows, clean coral
 * mouth bar, subtle blush) mapped flat onto the front of the voxel head cube, plus
 * crisp boxy voxel side ears.
 */
export function buildSculptedCharacterFace(params: {
  pool: People3DGeometryPool;
  headStaticGrp: THREE.Group;
  cheekHex: string;
  skinHex: string;
  browHex: string;
  hasFreckles?: boolean;
  isFeminine?: boolean;
}): CharacterFaceHandles {
  const {
    pool,
    headStaticGrp,
    cheekHex,
    skinHex,
    browHex,
    hasFreckles = false,
    isFeminine = false,
  } = params;

  const skinMat = pool.getSkinClay(skinHex);

  // Crisp blocky voxel side ears flush with head cube sides
  ([-13.8, 13.8] as const).forEach((ex) => {
    const ear = markFaceDecor(new THREE.Mesh(pool.earGeo, skinMat));
    ear.position.set(ex, -1.6, 0.2);
    headStaticGrp.add(ear);
  });

  const buildModeGroup = (mode: CharacterFaceMode, visible: boolean): THREE.Group => {
    const grp = new THREE.Group();
    grp.name = `face_${mode}`;
    const mat = pool.getFaceDecalMat(
      browHex,
      cheekHex,
      mode,
      isFeminine,
      hasFreckles,
      () => paintVoxelFaceCanvas({ browHex, cheekHex, mode, hasFreckles })
    );
    const patch = markFaceDecor(new THREE.Mesh(pool.facePatchGeo, mat));
    patch.position.set(0, 0, 12.16);
    patch.renderOrder = 2;
    grp.add(patch);
    grp.visible = visible;
    return grp;
  };

  return {
    neutralGrp: buildModeGroup('neutral', true),
    happyGrp: buildModeGroup('happy', false),
    angryGrp: buildModeGroup('angry', false),
    draggedGrp: buildModeGroup('dragged', false),
  };
}
