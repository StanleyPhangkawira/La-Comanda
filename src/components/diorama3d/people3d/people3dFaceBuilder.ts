import * as THREE from 'three';
import type { People3DGeometryPool } from './people3dGeometryPool';

export interface CharacterFaceHandles {
  neutralGrp: THREE.Group;
  happyGrp: THREE.Group;
  angryGrp: THREE.Group;
  draggedGrp: THREE.Group;
  blinkGrp: THREE.Group;
  eatingGrp: THREE.Group;
}

export type CharacterFaceMode =
  | 'neutral'
  | 'happy'
  | 'angry'
  | 'dragged'
  | 'blink'
  | 'eating';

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
  ctx.globalAlpha = mode === 'happy' ? 0.46 : 0.34;
  drawVoxelRect(ctx, 3, 17, 4, 2, cheekHex);
  drawVoxelRect(ctx, 25, 17, 4, 2, cheekHex);
  ctx.restore();

  if (hasFreckles) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    drawVoxelRect(ctx, 4, 17, 1, 1, '#9E5A3E');
    drawVoxelRect(ctx, 6, 18, 1, 1, '#9E5A3E');
    drawVoxelRect(ctx, 25, 18, 1, 1, '#9E5A3E');
    drawVoxelRect(ctx, 27, 17, 1, 1, '#9E5A3E');
    ctx.restore();
  }

  // 2. Bold high-contrast dark voxel eyes with crisp catchlight pixel
  const eyeInk = '#201412';
  if (mode === 'happy') {
    // Cheerful pixel ^ ^ happy eyes
    drawVoxelRect(ctx, 7, 13, 1, 2, eyeInk);
    drawVoxelRect(ctx, 8, 12, 3, 1, eyeInk);
    drawVoxelRect(ctx, 11, 13, 1, 2, eyeInk);

    drawVoxelRect(ctx, 20, 13, 1, 2, eyeInk);
    drawVoxelRect(ctx, 21, 12, 3, 1, eyeInk);
    drawVoxelRect(ctx, 24, 13, 1, 2, eyeInk);
  } else if (mode === 'blink') {
    // Crisp closed natural blink eyelids
    drawVoxelRect(ctx, 7, 14, 4, 1, eyeInk);
    drawVoxelRect(ctx, 21, 14, 4, 1, eyeInk);
  } else {
    // Bold vertical rectangular voxel eyes (4x5 grid blocks) for high readability from above
    drawVoxelRect(ctx, 7, 11, 4, 5, eyeInk);
    drawVoxelRect(ctx, 21, 11, 4, 5, eyeInk);
    if (mode !== 'angry') {
      drawVoxelRect(ctx, 8, 12, 1, 1, '#FFFDF9');
      drawVoxelRect(ctx, 22, 12, 1, 1, '#FFFDF9');
    }
  }

  // 3. Crisp pixel eyebrows directly above each eye
  const activeBrow = mode === 'angry' ? '#201412' : browHex;
  if (mode === 'angry') {
    drawVoxelRect(ctx, 6, 7, 3, 2, activeBrow);
    drawVoxelRect(ctx, 9, 8, 3, 2, activeBrow);
    drawVoxelRect(ctx, 23, 7, 3, 2, activeBrow);
    drawVoxelRect(ctx, 20, 8, 3, 2, activeBrow);
  } else if (mode === 'happy' || mode === 'dragged') {
    drawVoxelRect(ctx, 7, 7, 5, 2, activeBrow);
    drawVoxelRect(ctx, 20, 7, 5, 2, activeBrow);
  } else {
    drawVoxelRect(ctx, 7, 8, 5, 2, activeBrow);
    drawVoxelRect(ctx, 20, 8, 5, 2, activeBrow);
  }

  // 4. Expressive curved pixel mouths (friendly smile, joyful grin, furrowed frown, surprised o)
  if (mode === 'happy') {
    // Joyful open D-smile with subtle teeth highlight
    drawVoxelRect(ctx, 11, 19, 10, 1, '#B84E48');
    drawVoxelRect(ctx, 12, 20, 8, 1, '#FFF6F0');
    drawVoxelRect(ctx, 12, 21, 8, 1, '#D86A60');
    drawVoxelRect(ctx, 13, 22, 6, 1, '#C45850');
  } else if (mode === 'angry') {
    // Clear upturned-center frown arc
    drawVoxelRect(ctx, 14, 20, 4, 1, '#7A3430');
    drawVoxelRect(ctx, 12, 21, 2, 1, '#7A3430');
    drawVoxelRect(ctx, 18, 21, 2, 1, '#7A3430');
    drawVoxelRect(ctx, 11, 22, 2, 1, '#7A3430');
    drawVoxelRect(ctx, 19, 22, 2, 1, '#7A3430');
  } else if (mode === 'dragged') {
    // Cute surprised pixel 'o' mouth
    drawVoxelRect(ctx, 14, 20, 4, 3, '#C45F57');
    drawVoxelRect(ctx, 15, 21, 2, 1, '#8C3B37');
  } else if (mode === 'eating') {
    // Happy chewing open 'nom' mouth
    drawVoxelRect(ctx, 13, 19, 6, 4, '#C45A52');
    drawVoxelRect(ctx, 14, 20, 4, 2, '#8F3834');
    drawVoxelRect(ctx, 14, 19, 4, 1, '#FFF4EC');
  } else {
    // Warm, expressive gentle pixel smile (upturned corners + curved lower lip)
    drawVoxelRect(ctx, 12, 19, 1, 1, '#B85A52');
    drawVoxelRect(ctx, 19, 19, 1, 1, '#B85A52');
    drawVoxelRect(ctx, 13, 20, 6, 1, '#D47266');
    drawVoxelRect(ctx, 14, 21, 4, 1, '#C46056');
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

  // Crisp blocky voxel side ears flush with 25x24x18 head sides
  ([-13.2, 13.2] as const).forEach((ex) => {
    const ear = markFaceDecor(new THREE.Mesh(pool.earGeo, skinMat));
    ear.position.set(ex, -1.6, 0);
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
    patch.position.set(0, 0, 9.08);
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
    blinkGrp: buildModeGroup('blink', false),
    eatingGrp: buildModeGroup('eating', false),
  };
}
