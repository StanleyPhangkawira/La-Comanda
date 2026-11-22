import * as THREE from 'three';

const FLOOR_OUTLINE_VERT = `
varying vec2 vLocalPos;
uniform vec2 uPlaneSize;
void main() {
  vLocalPos = (uv - 0.5) * uPlaneSize;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FLOOR_OUTLINE_FRAG = `
uniform vec2 uHalfSize;
uniform float uRadius;
uniform float uVisibility;
uniform float uTime;
uniform float uSolid;
uniform vec3 uFillColor;
uniform vec3 uStrokeColor;
uniform float uFillOpacity;
uniform float uStrokeWidth;
varying vec2 vLocalPos;

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - (b - r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float roundedBoxPerim(vec2 p, vec2 b, float r) {
  vec2 inner = b - r;
  float arcLen = 1.5707963 * r;
  float topLen = inner.x * 2.0;
  float sideLen = inner.y * 2.0;
  if (p.y <= -inner.y && abs(p.x) <= inner.x) {
    return p.x + inner.x;
  }
  if (p.x >= inner.x && p.y <= -inner.y) {
    vec2 d = p - vec2(inner.x, -inner.y);
    return topLen + (atan(d.y, d.x) + 1.5707963) * r;
  }
  if (p.x >= inner.x && abs(p.y) <= inner.y) {
    return topLen + arcLen + (p.y + inner.y);
  }
  if (p.x >= inner.x && p.y >= inner.y) {
    vec2 d = p - vec2(inner.x, inner.y);
    return topLen + arcLen + sideLen + atan(d.y, d.x) * r;
  }
  if (p.y >= inner.y && abs(p.x) <= inner.x) {
    return topLen + arcLen * 2.0 + sideLen + (inner.x - p.x);
  }
  if (p.x <= -inner.x && p.y >= inner.y) {
    vec2 d = p - vec2(-inner.x, inner.y);
    return topLen * 2.0 + arcLen * 2.0 + sideLen + (atan(d.y, d.x) - 1.5707963) * r;
  }
  if (p.x <= -inner.x && abs(p.y) <= inner.y) {
    return topLen * 2.0 + arcLen * 3.0 + sideLen + (inner.y - p.y);
  }
  vec2 d = p - vec2(-inner.x, -inner.y);
  return topLen * 2.0 + arcLen * 3.0 + sideLen * 2.0 + (atan(d.y, d.x) + 3.1415926) * r;
}

void main() {
  float vis = smoothstep(0.0, 1.0, uVisibility);
  if (vis <= 0.002) discard;

  float scale = mix(0.90, 1.0, vis);
  vec2 p = vLocalPos / scale;
  float sdf = sdRoundedBox(p, uHalfSize, uRadius);
  float aa = max(fwidth(sdf), 0.75);

  float breath = 0.90 + 0.10 * sin(uTime * 4.2);
  float fillMask = 1.0 - smoothstep(-aa, aa, sdf);
  float halfStroke = uStrokeWidth * 0.5;
  float strokeMask = 1.0 - smoothstep(halfStroke - aa, halfStroke + aa, abs(sdf));
  float outerGlowMask = (1.0 - smoothstep(halfStroke, halfStroke + 4.5, abs(sdf))) * 0.36;

  float perim = roundedBoxPerim(p, uHalfSize, uRadius);
  float dashPhase = fract(perim / 24.0 - uTime * 1.45);
  float dashMask = smoothstep(0.26, 0.32, dashPhase) * (1.0 - smoothstep(0.92, 0.98, dashPhase));
  float borderPattern = mix(dashMask, 1.0, uSolid);

  float fillA = fillMask * uFillOpacity * breath;
  float strokeA = max(strokeMask, outerGlowMask) * borderPattern * 0.98;

  vec3 col = mix(uFillColor, uStrokeColor, clamp(strokeA / max(fillA + strokeA, 0.001), 0.0, 1.0));
  float alpha = max(fillA, strokeA) * vis;
  if (alpha <= 0.003) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

export interface FloorOutlineHandle {
  mesh: THREE.Mesh;
  geo: THREE.BufferGeometry;
  mat: THREE.ShaderMaterial;
  setLayout: (
    width: number,
    height: number,
    offsetX?: number,
    offsetZ?: number,
    radius?: number
  ) => void;
  update: (opts: {
    active: boolean;
    dt: number;
    elapsedSec: number;
    solid?: boolean;
    fillHex?: string;
    strokeHex?: string;
    fillOpacity?: number;
    strokeWidth?: number;
  }) => void;
}

/**
 * Creates a floor-level rounded-rectangle outline mesh (depth-tested so 3D furniture
 * above it naturally occludes it) with appear, marching-dash middle, and disappear animations.
 */
export function createFloorOutline(opts: {
  width: number;
  height: number;
  radius: number;
  fillHex?: string;
  strokeHex?: string;
  y?: number;
  z?: number;
  animDurationSec?: number;
}): FloorOutlineHandle {
  const {
    width,
    height,
    radius,
    fillHex = '#34D399',
    strokeHex = '#34D399',
    y = 1.4,
    z = 0,
    animDurationSec = 0.18,
  } = opts;

  const planeW = width + 36;
  const planeH = height + 36;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uPlaneSize: { value: new THREE.Vector2(planeW, planeH) },
      uHalfSize: { value: new THREE.Vector2(width * 0.5, height * 0.5) },
      uRadius: { value: radius },
      uVisibility: { value: 0.0 },
      uTime: { value: 0.0 },
      uSolid: { value: 0.0 },
      uFillColor: { value: new THREE.Color(fillHex) },
      uStrokeColor: { value: new THREE.Color(strokeHex) },
      uFillOpacity: { value: 0.22 },
      uStrokeWidth: { value: 5.2 },
    },
    vertexShader: FLOOR_OUTLINE_VERT,
    fragmentShader: FLOOR_OUTLINE_FRAG,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });

  const geo = new THREE.PlaneGeometry(planeW, planeH);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, y, z);
  mesh.visible = false;
  mesh.renderOrder = 2;

  let vis = 0;
  const speed = 1 / Math.max(0.05, animDurationSec);

  const update: FloorOutlineHandle['update'] = ({
    active,
    dt,
    elapsedSec,
    solid = false,
    fillHex: nextFill,
    strokeHex: nextStroke,
    fillOpacity = 0.22,
    strokeWidth = 5.2,
  }) => {
    vis = active ? Math.min(1, vis + dt * speed) : Math.max(0, vis - dt * speed);
    if (vis <= 0.002) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    const u = mat.uniforms;
    u.uVisibility.value = vis;
    u.uTime.value = elapsedSec;
    u.uSolid.value = solid ? 1.0 : 0.0;
    u.uFillOpacity.value = fillOpacity;
    u.uStrokeWidth.value = strokeWidth;
    if (active) {
      if (nextFill) (u.uFillColor.value as THREE.Color).set(nextFill);
      if (nextStroke) (u.uStrokeColor.value as THREE.Color).set(nextStroke);
    }
  };

  const setLayout: FloorOutlineHandle['setLayout'] = (
    nextWidth,
    nextHeight,
    offsetX = 0,
    offsetZ = z,
    nextRadius
  ) => {
    const nextPlaneW = nextWidth + 36;
    const nextPlaneH = nextHeight + 36;
    mesh.scale.set(nextPlaneW / planeW, nextPlaneH / planeH, 1);
    mesh.position.set(offsetX, y, offsetZ);
    (mat.uniforms.uPlaneSize.value as THREE.Vector2).set(nextPlaneW, nextPlaneH);
    (mat.uniforms.uHalfSize.value as THREE.Vector2).set(nextWidth * 0.5, nextHeight * 0.5);
    if (nextRadius !== undefined) {
      mat.uniforms.uRadius.value = nextRadius;
    }
  };

  return { mesh, geo, mat, setLayout, update };
}
