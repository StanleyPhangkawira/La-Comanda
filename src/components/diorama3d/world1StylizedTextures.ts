import * as THREE from 'three';

function createCanvasTex(
  canvas: HTMLCanvasElement,
  repeat: boolean,
  maxAnisotropy = 8
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rich warm chestnut wood wainscoting wall texture (vertical tongue-and-groove planks,
 * chair rail molding, recessed beveled lower panels, baseboard, and baked floor AO).
 */
export function createStylizedWoodWainscotWallTexture(
  maxAnisotropy = 8
): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // 1. Vertical wood planks base centered on #6B3D21 (rich warm golden-hour diner wood)
    const plankCount = 8;
    const plankW = w / plankCount;
    const tones = ['#6B3D21', '#704124', '#65391E', '#734326', '#683B20', '#6E3F22', '#62371D', '#6D3E22'];
    for (let i = 0; i < plankCount; i++) {
      const px = i * plankW;
      const g = ctx.createLinearGradient(px, 0, px, h);
      g.addColorStop(0, tones[i % tones.length]);
      g.addColorStop(0.55, tones[(i + 2) % tones.length]);
      g.addColorStop(1, '#58311A');
      ctx.fillStyle = g;
      ctx.fillRect(px, 0, plankW, h);

      // Subtle vertical wood grain streaks
      ctx.fillStyle = 'rgba(34, 16, 8, 0.12)';
      ctx.fillRect(px + plankW * 0.24, 0, 2.5, h);
      ctx.fillStyle = 'rgba(255, 214, 168, 0.05)';
      ctx.fillRect(px + plankW * 0.62, 0, 3, h);

      // Soft plank seam groove + warm lip highlight
      ctx.fillStyle = 'rgba(32, 14, 6, 0.36)';
      ctx.fillRect(px, 0, 2, h);
      ctx.fillStyle = 'rgba(255, 214, 170, 0.1)';
      ctx.fillRect(px + 2, 0, 1.5, h);
    }

    // 2. Crown molding trim at top
    const topGrad = ctx.createLinearGradient(0, 0, 0, 30);
    topGrad.addColorStop(0, '#492713');
    topGrad.addColorStop(0.65, '#5C331A');
    topGrad.addColorStop(1, 'rgba(73, 39, 19, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, w, 30);

    // 3. Chair rail molding across middle (~56% down)
    const railY = Math.round(h * 0.56);
    ctx.fillStyle = '#855231';
    ctx.fillRect(0, railY - 4, w, 4);
    ctx.fillStyle = '#5F351C';
    ctx.fillRect(0, railY, w, 13);
    ctx.fillStyle = '#472512';
    ctx.fillRect(0, railY + 13, w, 5);
    ctx.fillStyle = 'rgba(30, 14, 6, 0.24)';
    ctx.fillRect(0, railY + 18, w, 8);

    // 4. Recessed beveled wainscot panels on lower half
    const panelCount = 2;
    const cellW = w / panelCount;
    const pTop = railY + 32;
    const pH = h - pTop - 42;
    for (let i = 0; i < panelCount; i++) {
      const x0 = i * cellW + 22;
      const pw = cellW - 44;
      // Outer recessed shadow frame
      ctx.fillStyle = '#532D16';
      ctx.fillRect(x0, pTop, pw, pH);
      // Inner raised wood face
      const innerG = ctx.createLinearGradient(x0, pTop, x0, pTop + pH);
      innerG.addColorStop(0, '#724325');
      innerG.addColorStop(1, '#61371D');
      ctx.fillStyle = innerG;
      ctx.fillRect(x0 + 10, pTop + 10, pw - 20, pH - 20);
      // Soft bevel edges
      ctx.strokeStyle = 'rgba(34, 16, 8, 0.42)';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(x0 + 2, pTop + 2, pw - 4, pH - 4);
      ctx.strokeStyle = 'rgba(255, 214, 170, 0.16)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x0 + 11, pTop + 11, pw - 22, pH - 22);
    }

    // 5. Baseboard + subtle warm floor-contact AO gradient
    ctx.fillStyle = '#4F2B16';
    ctx.fillRect(0, h - 26, w, 26);
    ctx.fillStyle = 'rgba(255, 218, 176, 0.18)';
    ctx.fillRect(0, h - 28, w, 3);
    const aoGrad = ctx.createLinearGradient(0, h - 56, 0, h);
    aoGrad.addColorStop(0, 'rgba(36, 16, 8, 0)');
    aoGrad.addColorStop(1, 'rgba(36, 16, 8, 0.24)');
    ctx.fillStyle = aoGrad;
    ctx.fillRect(0, h - 56, w, 56);
  }
  const tex = createCanvasTex(canvas, true, maxAnisotropy);
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Rich golden-amber checkered dining floor tile texture with per-tile tonal warmth,
 * crisp warm grout lines, and subtle satin tile sheen.
 */
export function createStylizedGoldenFloorTileTexture(
  maxAnisotropy = 8
): THREE.CanvasTexture {
  const size = 512;
  const cells = 2;
  const tile = size / cells;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const isDark = (r + c) % 2 === 0;
        const x = c * tile;
        const y = r * tile;
        ctx.fillStyle = isDark ? '#E59A38' : '#FCE08B';
        ctx.fillRect(x, y, tile, tile);

        // Soft warm grout seam (no bright white sheen that clips yellow tiles)
        ctx.strokeStyle = 'rgba(164, 102, 34, 0.18)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x + 1.25, y + 1.25, tile - 2.5, tile - 2.5);
      }
    }
  }
  return createCanvasTex(canvas, true, maxAnisotropy);
}

/**
 * Crisp glossy turquoise-teal kitchen tile texture with clean grout lines.
 */
export function createStylizedTealKitchenTileTexture(
  maxAnisotropy = 8
): THREE.CanvasTexture {
  const size = 256;
  const cells = 2;
  const tile = size / cells;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const isDark = (r + c) % 2 === 0;
        const x = c * tile;
        const y = r * tile;
        ctx.fillStyle = isDark ? '#6EC3B4' : '#9ADDD0';
        ctx.fillRect(x, y, tile, tile);

        ctx.strokeStyle = 'rgba(40, 110, 100, 0.18)';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(x + 1, y + 1, tile - 2, tile - 2);
      }
    }
  }
  return createCanvasTex(canvas, true, maxAnisotropy);
}

/**
 * Rich burgundy velvet waiting carpet runner with stitched gold inner border & soft shadow.
 */
export function createStylizedBurgundyCarpetTexture(
  maxAnisotropy = 8
): THREE.CanvasTexture {
  const w = 256;
  const h = 736;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    // Soft outer contact shadow
    ctx.fillStyle = 'rgba(66, 30, 18, 0.22)';
    ctx.beginPath();
    ctx.roundRect(14, 18, w - 24, h - 28, 34);
    ctx.fill();

    // Deep burgundy velvet body (#7A283B) with subtle darker edge shading (never pink)
    const bg = ctx.createLinearGradient(0, 0, w, 0);
    bg.addColorStop(0, '#6B2233');
    bg.addColorStop(0.5, '#7A283B');
    bg.addColorStop(1, '#682031');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(16, 14, w - 32, h - 32, 30);
    ctx.fill();

    // Deep burgundy outer piping
    ctx.strokeStyle = '#531826';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(18, 16, w - 36, h - 36, 28);
    ctx.stroke();

    // #C89B54 stitched inner border
    ctx.save();
    ctx.strokeStyle = '#C89B54';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.roundRect(30, 28, w - 60, h - 60, 20);
    ctx.stroke();
    ctx.restore();

    // Subtle matte edge depth (no bright sheen wash)
    const edgeDepth = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, h * 0.52);
    edgeDepth.addColorStop(0, 'rgba(0, 0, 0, 0)');
    edgeDepth.addColorStop(1, 'rgba(32, 8, 14, 0.18)');
    ctx.fillStyle = edgeDepth;
    ctx.beginPath();
    ctx.roundRect(22, 20, w - 44, h - 44, 24);
    ctx.fill();
  }
  return createCanvasTex(canvas, false, maxAnisotropy);
}

/**
 * Generates 4 stylized framed wall artworks (2 warm bistro landscapes on the left wall,
 * culinary poster + dark-green chalkboard menu on the right kitchen wall).
 */
export function createStylizedWallArtTextures(maxAnisotropy = 4): {
  left0: THREE.CanvasTexture;
  left1: THREE.CanvasTexture;
  right0: THREE.CanvasTexture;
  right1: THREE.CanvasTexture;
  dispose: () => void;
} {
  const makeArt = (draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 320;
    const ctx = c.getContext('2d');
    if (ctx) draw(ctx, 256, 320);
    return createCanvasTex(c, false, maxAnisotropy);
  };

  // Left-back: Sunlit Tuscan Hills & Cypress
  const left0 = makeArt((ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
    sky.addColorStop(0, '#93C5FD');
    sky.addColorStop(0.55, '#FDE68A');
    sky.addColorStop(1, '#FDBA74');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // Warm sun
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(178, 86, 26, 0, Math.PI * 2);
    ctx.fill();
    // Rolling hills
    ctx.fillStyle = '#C27D38';
    ctx.beginPath();
    ctx.ellipse(75, 225, 140, 65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#738C45';
    ctx.beginPath();
    ctx.ellipse(185, 255, 145, 78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#536B30';
    ctx.beginPath();
    ctx.ellipse(80, 300, 165, 70, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cypress trees
    ctx.fillStyle = '#2F4824';
    [54, 74, 198].forEach((tx, idx) => {
      ctx.beginPath();
      ctx.ellipse(tx, 196 + idx * 14, 10, 38, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  // Left-front: Warm Sunset Bistro Street
  const left1 = makeArt((ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#EA580C');
    bg.addColorStop(0.45, '#F59E0B');
    bg.addColorStop(1, '#78350F');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    // Sun glow
    ctx.fillStyle = 'rgba(255, 247, 214, 0.85)';
    ctx.beginPath();
    ctx.arc(128, 138, 36, 0, Math.PI * 2);
    ctx.fill();
    // Warm silhouettes of cafe buildings
    ctx.fillStyle = '#5C2612';
    ctx.fillRect(0, 155, 76, 165);
    ctx.fillRect(184, 142, 72, 178);
    // Warm lit cafe windows
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(20, 185, 26, 36);
    ctx.fillRect(206, 178, 26, 38);
    // Cobblestone road glow
    ctx.fillStyle = '#9A4A1C';
    ctx.beginPath();
    ctx.moveTo(72, 320);
    ctx.lineTo(116, 192);
    ctx.lineTo(142, 192);
    ctx.lineTo(188, 320);
    ctx.closePath();
    ctx.fill();
  });

  // Right-back: Warm Culinary Food Poster
  const right0 = makeArt((ctx, w, h) => {
    ctx.fillStyle = '#F7EBD5';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 6;
    ctx.strokeRect(16, 16, w - 32, h - 32);
    // Stylized loaf / burger / herbs icons
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.ellipse(128, 118, 56, 34, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(92, 206, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16A34A';
    ctx.beginPath();
    ctx.ellipse(162, 204, 34, 22, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78350F';
    ctx.fillRect(58, 260, 140, 10);
    ctx.fillRect(82, 280, 92, 7);
  });

  // Right-front: Dark Green Kitchen Chalkboard Menu
  const right1 = makeArt((ctx, w, h) => {
    ctx.fillStyle = '#1E342D';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255, 253, 240, 0.28)';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    // Gold chalk title
    ctx.fillStyle = '#FDE68A';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('LA COMANDA', 128, 64);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(54, 78, 148, 3);
    // Chalk menu lines
    ctx.fillStyle = 'rgba(248, 250, 252, 0.8)';
    [114, 148, 182, 216, 250, 280].forEach((ly, i) => {
      ctx.fillRect(36, ly, 118 + (i % 3) * 14, 7);
      ctx.fillRect(194, ly, 26, 7);
    });
  });

  return {
    left0,
    left1,
    right0,
    right1,
    dispose: () => {
      left0.dispose();
      left1.dispose();
      right0.dispose();
      right1.dispose();
    },
  };
}

/**
 * Warm sunlit sky + soft sunlit garden foliage window glass texture for Stylized 3D mode.
 */
export function createStylizedSunnyWindowGlassTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#DCEFFA');
    sky.addColorStop(0.38, '#FFFDF5');
    sky.addColorStop(0.74, '#FEF6DC');
    sky.addColorStop(1, '#E5F0C6');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Soft sunlit garden tree canopies outside the window (painterly sage & olive)
    ctx.fillStyle = 'rgba(154, 196, 110, 0.78)';
    ctx.beginPath();
    ctx.arc(46, 405, 88, 0, Math.PI * 2);
    ctx.arc(204, 420, 86, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(116, 164, 78, 0.65)';
    ctx.beginPath();
    ctx.arc(124, 464, 102, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(208, 232, 152, 0.55)';
    ctx.beginPath();
    ctx.arc(76, 378, 44, 0, Math.PI * 2);
    ctx.arc(182, 392, 40, 0, Math.PI * 2);
    ctx.fill();

    // Warm sunlit diagonal glass gleam
    ctx.fillStyle = 'rgba(255, 255, 250, 0.55)';
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(106, 0);
    ctx.lineTo(0, 260);
    ctx.lineTo(0, 125);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 253, 238, 0.34)';
    ctx.beginPath();
    ctx.moveTo(132, 0);
    ctx.lineTo(168, 0);
    ctx.lineTo(0, 380);
    ctx.lineTo(0, 320);
    ctx.closePath();
    ctx.fill();
  }
  return createCanvasTex(canvas, false, 4);
}
