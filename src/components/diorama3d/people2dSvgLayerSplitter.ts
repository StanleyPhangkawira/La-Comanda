import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as THREE from 'three';
import { ANIM_TRACKS, BODY_ANIM_CLASSES } from './people2dKeyframeEval';

export const PAPER_DOLL_VIEWBOX_SIZE = 192; // -96..+96 in SVG root space
export const PAPER_DOLL_CANVAS_PX = 384; // 2x supersampled crisp CanvasTexture

export interface ParsedLayerSpec {
  id: number;
  parentId: number; // -1 = direct child of bodyGroup
  zOrder: number;
  animClass: string | null;
  animDelaySec: number;
  pivotX: number; // SVG root coordinates (-96..+96)
  pivotY: number;
  scaleX: number; // positive ancestor scale magnitude
  scaleY: number;
  flipX: number; // 1 or -1
  transparentOnly: boolean;
  svgMarkup: string;
}

export interface ParsedSpriteBundle {
  bodyAnimClass: string | null;
  bodyAnimDelaySec: number;
  bodyPivotX: number;
  bodyPivotY: number;
  bodyScaleX: number;
  bodyScaleY: number;
  bodyFlipX: number;
  layers: ParsedLayerSpec[];
}

export interface CachedLayerTexture {
  spec: ParsedLayerSpec;
  texture: THREE.CanvasTexture | null;
}

export interface CachedSpriteBundle {
  key: string;
  parsed: ParsedSpriteBundle;
  layers: CachedLayerTexture[];
  ready: boolean;
}

// 2D affine matrix [a, b, c, d, e, f]: x' = a*x + c*y + e, y' = b*x + d*y + f
type Mat2D = [number, number, number, number, number, number];
const ID_MAT: Mat2D = [1, 0, 0, 1, 0, 0];

function mulMat(m1: Mat2D, m2: Mat2D): Mat2D {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function parseSvgTransform(attr: string | null): Mat2D {
  if (!attr) return ID_MAT;
  let m: Mat2D = [...ID_MAT];
  const re = /(translate|scale|rotate|matrix)\s*\(([^)]*)\)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(attr)) !== null) {
    const fn = match[1];
    const nums = match[2]
      .trim()
      .split(/[\s,]+/)
      .map(Number)
      .filter((n) => !Number.isNaN(n));
    if (fn === 'translate') {
      const tx = nums[0] ?? 0;
      const ty = nums[1] ?? 0;
      m = mulMat(m, [1, 0, 0, 1, tx, ty]);
    } else if (fn === 'scale') {
      const sx = nums[0] ?? 1;
      const sy = nums.length > 1 ? nums[1] : sx;
      m = mulMat(m, [sx, 0, 0, sy, 0, 0]);
    } else if (fn === 'rotate') {
      const rad = ((nums[0] ?? 0) * Math.PI) / 180;
      const c = Math.cos(rad);
      const s = Math.sin(rad);
      const cx = nums[1] ?? 0;
      const cy = nums[2] ?? 0;
      if (cx !== 0 || cy !== 0) {
        m = mulMat(m, [1, 0, 0, 1, cx, cy]);
        m = mulMat(m, [c, s, -s, c, 0, 0]);
        m = mulMat(m, [1, 0, 0, 1, -cx, -cy]);
      } else {
        m = mulMat(m, [c, s, -s, c, 0, 0]);
      }
    } else if (fn === 'matrix' && nums.length >= 6) {
      m = mulMat(m, [nums[0], nums[1], nums[2], nums[3], nums[4], nums[5]]);
    }
  }
  return m;
}

interface BBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

function expandPt(b: BBox, m: Mat2D, x: number, y: number) {
  const rx = m[0] * x + m[2] * y + m[4];
  const ry = m[1] * x + m[3] * y + m[5];
  if (rx < b.minX) b.minX = rx;
  if (rx > b.maxX) b.maxX = rx;
  if (ry < b.minY) b.minY = ry;
  if (ry > b.maxY) b.maxY = ry;
}

const DRAWABLE_TAGS = new Set([
  'rect',
  'circle',
  'ellipse',
  'line',
  'polygon',
  'polyline',
  'path',
  'text',
]);

function accumulateBounds(el: Element, mat: Mat2D, out: BBox): void {
  const m = mulMat(mat, parseSvgTransform(el.getAttribute('transform')));
  const tag = el.tagName.toLowerCase();
  const num = (k: string, def = 0) => {
    const v = el.getAttribute(k);
    const n = v !== null ? parseFloat(v) : def;
    return Number.isFinite(n) ? n : def;
  };

  if (tag === 'rect') {
    const x = num('x');
    const y = num('y');
    const w = num('width');
    const h = num('height');
    expandPt(out, m, x, y);
    expandPt(out, m, x + w, y);
    expandPt(out, m, x, y + h);
    expandPt(out, m, x + w, y + h);
  } else if (tag === 'circle') {
    const cx = num('cx');
    const cy = num('cy');
    const r = num('r');
    expandPt(out, m, cx - r, cy - r);
    expandPt(out, m, cx + r, cy + r);
  } else if (tag === 'ellipse') {
    const cx = num('cx');
    const cy = num('cy');
    const rx = num('rx');
    const ry = num('ry');
    expandPt(out, m, cx - rx, cy - ry);
    expandPt(out, m, cx + rx, cy + ry);
  } else if (tag === 'line') {
    expandPt(out, m, num('x1'), num('y1'));
    expandPt(out, m, num('x2'), num('y2'));
  } else if (tag === 'polygon' || tag === 'polyline') {
    const pts = (el.getAttribute('points') ?? '').trim().split(/[\s,]+/).map(Number);
    for (let i = 0; i + 1 < pts.length; i += 2) {
      if (Number.isFinite(pts[i]) && Number.isFinite(pts[i + 1])) {
        expandPt(out, m, pts[i], pts[i + 1]);
      }
    }
  } else if (tag === 'path') {
    const d = el.getAttribute('d') ?? '';
    const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g);
    if (tokens) {
      let cx = 0;
      let cy = 0;
      let cmd = '';
      let i = 0;
      const nextNum = () => parseFloat(tokens[i++] ?? '0');
      while (i < tokens.length) {
        if (/^[a-zA-Z]$/.test(tokens[i])) {
          cmd = tokens[i++];
          if (cmd === 'Z' || cmd === 'z') continue;
        }
        const isRel = cmd === cmd.toLowerCase();
        const u = cmd.toUpperCase();
        if (u === 'M' || u === 'L' || u === 'T') {
          const nx = nextNum();
          const ny = nextNum();
          cx = isRel ? cx + nx : nx;
          cy = isRel ? cy + ny : ny;
          expandPt(out, m, cx, cy);
        } else if (u === 'H') {
          const nx = nextNum();
          cx = isRel ? cx + nx : nx;
          expandPt(out, m, cx, cy);
        } else if (u === 'V') {
          const ny = nextNum();
          cy = isRel ? cy + ny : ny;
          expandPt(out, m, cx, cy);
        } else if (u === 'Q' || u === 'S') {
          const x1 = nextNum(), y1 = nextNum();
          const x2 = nextNum(), y2 = nextNum();
          expandPt(out, m, isRel ? cx + x1 : x1, isRel ? cy + y1 : y1);
          cx = isRel ? cx + x2 : x2;
          cy = isRel ? cy + y2 : y2;
          expandPt(out, m, cx, cy);
        } else if (u === 'C') {
          const x1 = nextNum(), y1 = nextNum();
          const x2 = nextNum(), y2 = nextNum();
          const x3 = nextNum(), y3 = nextNum();
          expandPt(out, m, isRel ? cx + x1 : x1, isRel ? cy + y1 : y1);
          expandPt(out, m, isRel ? cx + x2 : x2, isRel ? cy + y2 : y2);
          cx = isRel ? cx + x3 : x3;
          cy = isRel ? cy + y3 : y3;
          expandPt(out, m, cx, cy);
        } else if (u === 'A') {
          i += 5; // rx, ry, rot, largeArc, sweep
          const nx = nextNum(), ny = nextNum();
          cx = isRel ? cx + nx : nx;
          cy = isRel ? cy + ny : ny;
          expandPt(out, m, cx, cy);
        } else {
          i++;
        }
      }
    }
  } else if (tag === 'text') {
    expandPt(out, m, num('x'), num('y'));
  }

  for (let c = el.firstElementChild; c; c = c.nextElementSibling) {
    if (c.tagName.toLowerCase() !== 'defs') {
      accumulateBounds(c, m, out);
    }
  }
}

function parseAnimDelaySec(el: Element): number {
  const style = el.getAttribute('style') ?? '';
  const m = style.match(/animation-delay\s*:\s*([-+]?\d*\.?\d+)\s*(ms|s)/i);
  if (!m) return 0;
  const val = parseFloat(m[1]);
  return m[2].toLowerCase() === 'ms' ? val * 0.001 : val;
}

function findMatchedAnimClass(el: Element): { body: string | null; part: string | null } {
  const cls = el.getAttribute('class');
  if (!cls) return { body: null, part: null };
  const parts = cls.split(/\s+/);
  for (const p of parts) {
    if (BODY_ANIM_CLASSES.has(p)) return { body: p, part: null };
    if (ANIM_TRACKS[p]) return { body: null, part: p };
  }
  return { body: null, part: null };
}

function isFloorShadowElement(el: Element): boolean {
  const tag = el.tagName.toLowerCase();
  if (tag !== 'ellipse') return false;
  const fill = el.getAttribute('fill') ?? '';
  if (
    fill.includes('shadow') ||
    fill.includes('Shadow') ||
    fill.includes('stationGolden')
  ) {
    return true;
  }
  // CustomerBackSpriteSVG stool contact shadow ellipse
  const cy = parseFloat(el.getAttribute('cy') ?? '0');
  const op = parseFloat(el.getAttribute('opacity') ?? '1');
  if (Math.abs(cy - 18.5) < 0.2 && op <= 0.25) return true;
  return false;
}

function stripShadowsFromTree(root: Element): void {
  const toRemove: Element[] = [];
  const walk = (el: Element) => {
    if (isFloorShadowElement(el)) {
      toRemove.push(el);
      return;
    }
    for (let c = el.firstElementChild; c; c = c.nextElementSibling) {
      if (c.tagName.toLowerCase() !== 'defs') walk(c);
    }
  };
  walk(root);
  toRemove.forEach((n) => n.parentNode?.removeChild(n));
}

function getMatrixScaleAndFlip(m: Mat2D): { sx: number; sy: number; flipX: number } {
  const sx = Math.hypot(m[0], m[1]) || 1;
  const sy = Math.hypot(m[2], m[3]) || 1;
  const det = m[0] * m[3] - m[1] * m[2];
  return { sx, sy, flipX: det < 0 ? -1 : 1 };
}

/**
 * Parses a React character SVG into an ordered hierarchy of static and animated
 * paper-doll layers, preserving exact paint order, ancestor transforms, and <defs>.
 */
export function splitReactSvgIntoLayers(element: React.ReactElement): ParsedSpriteBundle {
  const half = PAPER_DOLL_VIEWBOX_SIZE * 0.5;
  const wrapper = React.createElement(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      width: PAPER_DOLL_CANVAS_PX,
      height: PAPER_DOLL_CANVAS_PX,
      viewBox: `${-half} ${-half} ${PAPER_DOLL_VIEWBOX_SIZE} ${PAPER_DOLL_VIEWBOX_SIZE}`,
    },
    element
  );
  const rawMarkup = renderToStaticMarkup(wrapper);
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawMarkup, 'image/svg+xml');
  const svgRoot = doc.documentElement;
  stripShadowsFromTree(svgRoot);

  // Strip CSS animation classes from clones later via node-to-layer tagging
  let nextLayerId = 0;
  let bodyAnimClass: string | null = null;
  let bodyAnimDelaySec = 0;
  let bodyPivotX = 0;
  let bodyPivotY = 22;
  let bodyScaleX = 1;
  let bodyScaleY = 1;
  let bodyFlipX = 1;

  interface LayerBuilder {
    id: number;
    parentId: number;
    animClass: string | null;
    animDelaySec: number;
    pivotX: number;
    pivotY: number;
    scaleX: number;
    scaleY: number;
    flipX: number;
    transparentOnly: boolean;
    hasDrawable: boolean;
  }

  const builders: LayerBuilder[] = [];
  const leafOwner = new WeakMap<Element, number>();

  const createLayer = (
    parentId: number,
    animClass: string | null,
    animDelaySec: number,
    pivotX: number,
    pivotY: number,
    scaleX: number,
    scaleY: number,
    flipX: number
  ): number => {
    const id = nextLayerId++;
    const track = animClass ? ANIM_TRACKS[animClass] : undefined;
    builders.push({
      id,
      parentId,
      animClass,
      animDelaySec,
      pivotX,
      pivotY,
      scaleX,
      scaleY,
      flipX,
      transparentOnly: Boolean(track?.transparentOnly),
      hasDrawable: false,
    });
    return id;
  };

  // Track active static bucket per parent layer so static elements split cleanly around animated parts
  const activeStaticBucket = new Map<number, number>();

  const getStaticBucket = (parentId: number): number => {
    let bid = activeStaticBucket.get(parentId);
    if (bid === undefined) {
      bid = createLayer(parentId, null, 0, 0, 0, 1, 1, 1);
      activeStaticBucket.set(parentId, bid);
    }
    return bid;
  };

  const walkAssign = (el: Element, parentId: number, ancestorMat: Mat2D): void => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'defs') return;

    const localMat = parseSvgTransform(el.getAttribute('transform'));
    const curMat = mulMat(ancestorMat, localMat);
    const matched = findMatchedAnimClass(el);

    if (matched.body && !bodyAnimClass) {
      bodyAnimClass = matched.body;
      bodyAnimDelaySec = parseAnimDelaySec(el);
      const { sx, sy, flipX } = getMatrixScaleAndFlip(curMat);
      bodyScaleX = sx;
      bodyScaleY = sy;
      bodyFlipX = flipX;
      const track = ANIM_TRACKS[matched.body];
      const localBox: BBox = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
      accumulateBounds(el, ID_MAT, localBox);
      if (Number.isFinite(localBox.minX)) {
        const lx = localBox.minX + (localBox.maxX - localBox.minX) * (track?.originFx ?? 0.5);
        const ly = localBox.minY + (localBox.maxY - localBox.minY) * (track?.originFy ?? 1);
        bodyPivotX = curMat[0] * lx + curMat[2] * ly + curMat[4];
        bodyPivotY = curMat[1] * lx + curMat[3] * ly + curMat[5];
      }
      el.removeAttribute('class');
    }

    if (matched.part) {
      // Close parent's active static bucket so subsequent static siblings layer ABOVE this part
      activeStaticBucket.delete(parentId);

      const track = ANIM_TRACKS[matched.part];
      const localBox: BBox = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
      // Measure bounds in el's own local space (excluding el's own transform since curMat includes it)
      for (let c = el.firstElementChild; c; c = c.nextElementSibling) {
        if (c.tagName.toLowerCase() !== 'defs') accumulateBounds(c, ID_MAT, localBox);
      }
      if (!Number.isFinite(localBox.minX)) {
        accumulateBounds(el, ID_MAT, localBox);
      }
      let px = curMat[4];
      let py = curMat[5];
      if (Number.isFinite(localBox.minX)) {
        const lx = localBox.minX + (localBox.maxX - localBox.minX) * (track?.originFx ?? 0.5);
        const ly = localBox.minY + (localBox.maxY - localBox.minY) * (track?.originFy ?? 0.5);
        px = curMat[0] * lx + curMat[2] * ly + curMat[4];
        py = curMat[1] * lx + curMat[3] * ly + curMat[5];
      }
      const { sx, sy, flipX } = getMatrixScaleAndFlip(curMat);
      const partLayerId = createLayer(
        parentId,
        matched.part,
        parseAnimDelaySec(el),
        px,
        py,
        sx,
        sy,
        flipX
      );
      el.removeAttribute('class');

      // Direct static children of this animated part belong to partLayerId itself until a nested anim occurs
      activeStaticBucket.set(partLayerId, partLayerId);

      if (DRAWABLE_TAGS.has(tag)) {
        leafOwner.set(el, partLayerId);
        builders[partLayerId].hasDrawable = true;
      } else {
        for (let c = el.firstElementChild; c; c = c.nextElementSibling) {
          walkAssign(c, partLayerId, curMat);
        }
      }
      activeStaticBucket.delete(partLayerId);
      return;
    }

    if (DRAWABLE_TAGS.has(tag)) {
      const bucket = getStaticBucket(parentId);
      leafOwner.set(el, bucket);
      builders[bucket].hasDrawable = true;
      return;
    }

    for (let c = el.firstElementChild; c; c = c.nextElementSibling) {
      walkAssign(c, parentId, curMat);
    }
  };

  for (let c = svgRoot.firstElementChild; c; c = c.nextElementSibling) {
    walkAssign(c, -1, ID_MAT);
  }

  // Filter to non-empty layers (or parent layers that have active descendants)
  const hasDescendantDrawable = new Set<number>();
  builders.forEach((b) => {
    if (!b.hasDrawable) return;
    let cur = b.id;
    while (cur >= 0) {
      hasDescendantDrawable.add(cur);
      cur = builders[cur]?.parentId ?? -1;
    }
  });

  const serializer = new XMLSerializer();
  const keptOldToNew = new Map<number, number>();
  const finalLayers: ParsedLayerSpec[] = [];

  // Helper to clone svgRoot keeping ONLY nodes belonging to targetLayerId (plus <defs> and ancestor <g>s)
  const buildLayerMarkup = (targetLayerId: number): string => {
    const clone = svgRoot.cloneNode(true) as Element;
    const prune = (orig: Element, copy: Element): boolean => {
      const tag = orig.tagName.toLowerCase();
      if (tag === 'defs') return true;
      if (DRAWABLE_TAGS.has(tag)) {
        return leafOwner.get(orig) === targetLayerId;
      }
      let keepAny = false;
      const origChildren = Array.from(orig.children);
      const copyChildren = Array.from(copy.children);
      for (let i = 0; i < origChildren.length; i++) {
        const oc = origChildren[i];
        const cc = copyChildren[i];
        if (!cc) continue;
        if (prune(oc, cc)) {
          if (oc.tagName.toLowerCase() !== 'defs') keepAny = true;
        } else {
          copy.removeChild(cc);
        }
      }
      return keepAny;
    };
    prune(svgRoot, clone);
    return serializer.serializeToString(clone);
  };

  builders.forEach((b) => {
    if (!hasDescendantDrawable.has(b.id)) return;
    const newIdx = finalLayers.length;
    keptOldToNew.set(b.id, newIdx);
    const mappedParent = b.parentId >= 0 ? (keptOldToNew.get(b.parentId) ?? -1) : -1;
    finalLayers.push({
      id: newIdx,
      parentId: mappedParent,
      zOrder: newIdx,
      animClass: b.animClass,
      animDelaySec: b.animDelaySec,
      pivotX: b.pivotX,
      pivotY: b.pivotY,
      scaleX: b.scaleX,
      scaleY: b.scaleY,
      flipX: b.flipX,
      transparentOnly: b.transparentOnly,
      svgMarkup: b.hasDrawable ? buildLayerMarkup(b.id) : '',
    });
  });

  return {
    bodyAnimClass,
    bodyAnimDelaySec,
    bodyPivotX,
    bodyPivotY,
    bodyScaleX,
    bodyScaleY,
    bodyFlipX,
    layers: finalLayers,
  };
}

/**
 * Shared LRU cache of rasterized Paper-Doll sprite bundles across all active characters.
 */
export function createPaperDollSpriteCache(maxBundles = 160, maxAnisotropy = 4) {
  const cache = new Map<string, CachedSpriteBundle>();
  let disposed = false;

  const disposeBundle = (bundle: CachedSpriteBundle) => {
    bundle.layers.forEach((l) => l.texture?.dispose());
  };

  const touch = (key: string, bundle: CachedSpriteBundle) => {
    if (cache.has(key)) cache.delete(key);
    cache.set(key, bundle);
    if (cache.size > maxBundles) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) {
        const old = cache.get(oldestKey);
        cache.delete(oldestKey);
        if (old) disposeBundle(old);
      }
    }
  };

  const rasterizeSvgMarkup = (
    markup: string,
    onDone: (tex: THREE.CanvasTexture | null) => void
  ) => {
    const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (disposed) {
        onDone(null);
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = PAPER_DOLL_CANVAS_PX;
      canvas.height = PAPER_DOLL_CANVAS_PX;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        onDone(null);
        return;
      }
      ctx.clearRect(0, 0, PAPER_DOLL_CANVAS_PX, PAPER_DOLL_CANVAS_PX);
      ctx.drawImage(img, 0, 0, PAPER_DOLL_CANVAS_PX, PAPER_DOLL_CANVAS_PX);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = Math.min(4, maxAnisotropy);
      tex.needsUpdate = true;
      onDone(tex);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      onDone(null);
    };
    img.src = url;
  };

  const getOrRequest = (
    key: string,
    elementFactory: () => React.ReactElement
  ): CachedSpriteBundle => {
    const existing = cache.get(key);
    if (existing) {
      touch(key, existing);
      return existing;
    }

    const parsed = splitReactSvgIntoLayers(elementFactory());
    const bundle: CachedSpriteBundle = {
      key,
      parsed,
      layers: parsed.layers.map((spec) => ({ spec, texture: null })),
      ready: false,
    };
    touch(key, bundle);

    const pendingIndices = bundle.layers
      .map((l, idx) => (l.spec.svgMarkup ? idx : -1))
      .filter((idx) => idx >= 0);

    if (pendingIndices.length === 0) {
      bundle.ready = true;
      return bundle;
    }

    let remaining = pendingIndices.length;
    pendingIndices.forEach((idx) => {
      rasterizeSvgMarkup(bundle.layers[idx].spec.svgMarkup, (tex) => {
        if (disposed || cache.get(key) !== bundle) {
          tex?.dispose();
          return;
        }
        bundle.layers[idx].texture = tex;
        remaining--;
        if (remaining <= 0) {
          bundle.ready = true;
        }
      });
    });

    return bundle;
  };

  const dispose = () => {
    disposed = true;
    cache.forEach(disposeBundle);
    cache.clear();
  };

  return { getOrRequest, dispose };
}
