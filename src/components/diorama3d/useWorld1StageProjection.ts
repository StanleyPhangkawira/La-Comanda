import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { PanelScreenAnchor } from '../PowerOutageOverlay';
import type { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';
import {
  DIORAMA_3D_ELEVATIONS,
  DioramaRoomSize,
  FloorProjectorDelegate,
} from '../diorama2d/dioramaPerspective';
import {
  applyLockedPoseToCamera,
  applyOrbitPoseToCamera,
  createThreeFloorProjector,
} from './world1CameraMath';
import {
  ensureTextInputBlurTracker,
  isSoftKeyboardViewportResize,
} from '../../utils/mobileViewport';

interface UseWorld1StageProjectionArgs {
  stageRef: React.RefObject<HTMLDivElement | null>;
  svgRef: React.RefObject<SVGSVGElement | null>;
  allowOrbitInspect: boolean;
  isMobileLayout: boolean;
  roomSize: DioramaRoomSize;
  customLayout?: CustomRoomLayout | null;
  dioramaTheme: Diorama2DThemeSpec;
  panelX: number;
  panelY: number;
  hasElectricityPanel: boolean;
  electricityOutage: boolean;
  onPanelAnchorChange?: (anchor: PanelScreenAnchor | null) => void;
}

const LOCKED_OVERSCAN_FRAC = 0.14;
const TRANSLATE3D_RE = /translate3d\(\s*([-\d.]+)px\s*,\s*([-\d.]+)px/;

interface SvgAffine {
  elLeft: number;
  elTop: number;
  vbX: number;
  vbY: number;
  scaleX: number;
  scaleY: number;
}

/**
 * Pure zero-layout affine derivation from ResizeObserver-cached stage rect, SVG viewBox
 * attribute, and CSS `translate3d` pan transform — eliminates `svg.getScreenCTM()` forced
 * synchronous layout flushes during pointer drags, camera panning, and coin spawns.
 */
function computeSvgAffineNoLayout(
  svg: SVGSVGElement | null,
  stageRect: { left: number; top: number; width: number; height: number } | null,
  allowOrbit: boolean
): SvgAffine | null {
  if (!svg || !stageRect || stageRect.width <= 0 || stageRect.height <= 0) return null;
  const vbAttr = svg.getAttribute('viewBox');
  if (!vbAttr) return null;
  const parts = vbAttr.trim().split(/[\s,]+/);
  if (parts.length < 4) return null;
  const vbX = Number(parts[0]);
  const vbY = Number(parts[1]);
  const vbW = Number(parts[2]);
  const vbH = Number(parts[3]);
  if (!Number.isFinite(vbW) || !Number.isFinite(vbH) || vbW <= 0 || vbH <= 0) return null;

  let tx = 0;
  let ty = 0;
  if (!allowOrbit) {
    const tr = svg.style.transform;
    if (tr) {
      const m = TRANSLATE3D_RE.exec(tr);
      if (m) {
        tx = Number(m[1]) || 0;
        ty = Number(m[2]) || 0;
      }
    }
  }

  const overscan = allowOrbit ? 0 : LOCKED_OVERSCAN_FRAC;
  const elLeft = stageRect.left - overscan * stageRect.width + tx;
  const elTop = stageRect.top - overscan * stageRect.height + ty;
  const elW = stageRect.width * (1 + 2 * overscan);
  const elH = stageRect.height * (1 + 2 * overscan);
  return {
    elLeft,
    elTop,
    vbX,
    vbY,
    scaleX: elW / vbW,
    scaleY: elH / vbH,
  };
}

/**
 * Manages stage resize tracking, coarse-pointer detection, Three.js perspective cameras,
 * 3D->SVG projector delegate lifecycle, zero-layout SVG<->client coordinate transforms,
 * and breaker panel screen anchor alignment.
 */
export function useWorld1StageProjection({
  stageRef,
  svgRef,
  allowOrbitInspect,
  isMobileLayout,
  roomSize,
  customLayout = null,
  dioramaTheme,
  panelX,
  panelY,
  hasElectricityPanel,
  electricityOutage,
  onPanelAnchorChange,
}: UseWorld1StageProjectionArgs) {
  const updatePanelAnchorRef = useRef<(() => void) | null>(null);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? Math.max(1, Math.round(window.innerWidth)) : 1280,
    height: typeof window !== 'undefined' ? Math.max(1, Math.round(window.innerHeight)) : 720,
  }));
  const [keyboardLockedHeight, setKeyboardLockedHeight] = useState<number | null>(null);
  const stageSizeRef = useRef(stageSize);
  stageSizeRef.current = stageSize;

  const stageRectRef = useRef<{ left: number; top: number; width: number; height: number } | null>(
    null
  );

  const allowOrbitRef = useRef(allowOrbitInspect);
  allowOrbitRef.current = allowOrbitInspect;
  const customLayoutRef = useRef<CustomRoomLayout | null>(customLayout);
  customLayoutRef.current = customLayout;
  const [projectionRev, setProjectionRev] = useState(1);

  const lockedFullCameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  if (!lockedFullCameraRef.current) {
    const cam = new THREE.PerspectiveCamera();
    applyLockedPoseToCamera(cam);
    lockedFullCameraRef.current = cam;
  }

  const orbitCameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  if (!orbitCameraRef.current) {
    const cam = new THREE.PerspectiveCamera();
    applyOrbitPoseToCamera(cam, stageSizeRef.current.width, stageSizeRef.current.height);
    orbitCameraRef.current = cam;
  }

  const projectorRef = useRef<FloorProjectorDelegate | null>(null);
  if (!projectorRef.current) {
    projectorRef.current = createThreeFloorProjector(
      lockedFullCameraRef.current,
      orbitCameraRef.current,
      () => allowOrbitRef.current,
      () => stageSizeRef.current,
      () => customLayoutRef.current
    );
  }

  useEffect(() => {
    setProjectionRev((v) => v + 1);
  }, []);

  const handleOrbitCameraChange = useCallback(() => {
    setProjectionRev((v) => v + 1);
  }, []);

  useEffect(() => {
    setProjectionRev((v) => v + 1);
  }, [allowOrbitInspect, stageSize.width, stageSize.height]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    ensureTextInputBlurTracker();

    const syncStageRect = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        stageRectRef.current = { left: r.left, top: r.top, width: r.width, height: r.height };
      }
    };
    syncStageRect();

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            const rect = entries[0]?.contentRect;
            if (!rect || rect.width <= 0 || rect.height <= 0) return;
            syncStageRect();
            const nextW = Math.max(1, Math.round(rect.width));
            const nextH = Math.max(1, Math.round(rect.height));
            const prev = stageSizeRef.current;
            if (isSoftKeyboardViewportResize(prev.width, prev.height, nextW, nextH)) {
              setKeyboardLockedHeight((cur) => (cur === prev.height ? cur : prev.height));
              return;
            }
            setKeyboardLockedHeight((cur) => (cur === null ? cur : null));
            setStageSize((cur) =>
              cur.width === nextW && cur.height === nextH
                ? cur
                : { width: nextW, height: nextH }
            );
          })
        : null;
    ro?.observe(el);
    window.addEventListener('resize', syncStageRect, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncStageRect);
    };
  }, [stageRef]);

  const [isCoarsePointer, setIsCoarsePointer] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(pointer: coarse)').matches;
  });
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    const onChange = () => setIsCoarsePointer(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const followServerMode = isMobileLayout || isCoarsePointer;

  const resolveAffine = useCallback((): SvgAffine | null => {
    let rect = stageRectRef.current;
    if (!rect && stageRef.current) {
      const r = stageRef.current.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        rect = { left: r.left, top: r.top, width: r.width, height: r.height };
        stageRectRef.current = rect;
      }
    }
    return computeSvgAffineNoLayout(svgRef.current, rect, allowOrbitRef.current);
  }, [stageRef, svgRef]);

  const clientToSvgCoords = useCallback(
    (clientX: number, clientY: number) => {
      const aff = resolveAffine();
      if (aff) {
        return {
          x: aff.vbX + (clientX - aff.elLeft) / aff.scaleX,
          y: aff.vbY + (clientY - aff.elTop) / aff.scaleY,
        };
      }
      const svg = svgRef.current;
      if (!svg) return { x: clientX, y: clientY };
      const ctm = svg.getScreenCTM();
      if (!ctm) return { x: clientX, y: clientY };
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const svgPt = pt.matrixTransform(ctm.inverse());
      return { x: svgPt.x, y: svgPt.y };
    },
    [resolveAffine, svgRef]
  );

  const svgToClientCoords = useCallback(
    (svgX: number, svgY: number): { x: number; y: number; scale: number } | null => {
      const aff = resolveAffine();
      if (aff) {
        return {
          x: aff.elLeft + (svgX - aff.vbX) * aff.scaleX,
          y: aff.elTop + (svgY - aff.vbY) * aff.scaleY,
          scale: aff.scaleX,
        };
      }
      const svg = svgRef.current;
      const ctm = svg?.getScreenCTM();
      if (!svg || !ctm) return null;
      const pt = svg.createSVGPoint();
      pt.x = svgX;
      pt.y = svgY;
      const t = pt.matrixTransform(ctm);
      return { x: t.x, y: t.y, scale: ctm.a || 1 };
    },
    [resolveAffine, svgRef]
  );

  const clientToCanonCoords = useCallback(
    (clientX: number, clientY: number) => {
      const proj = projectorRef.current;
      if (!proj) return { x: 720, y: 410 };
      const svgPt = clientToSvgCoords(clientX, clientY);
      return proj.unprojectFloor(svgPt.x, svgPt.y, roomSize);
    },
    [roomSize, clientToSvgCoords]
  );

  const onPanelAnchorChangeRef = useRef(onPanelAnchorChange);
  onPanelAnchorChangeRef.current = onPanelAnchorChange;
  const lastPanelAnchorRef = useRef<PanelScreenAnchor | null>(null);

  useLayoutEffect(() => {
    if (!hasElectricityPanel || !electricityOutage) {
      updatePanelAnchorRef.current = null;
      if (lastPanelAnchorRef.current !== null) {
        lastPanelAnchorRef.current = null;
        onPanelAnchorChangeRef.current?.(null);
      }
      return;
    }
    const updateAnchor = () => {
      const emit = onPanelAnchorChangeRef.current;
      const proj = projectorRef.current;
      if (!emit || !proj) return;
      const panelElevY =
        dioramaTheme.layoutMode === 'OPEN_AIR'
          ? DIORAMA_3D_ELEVATIONS.BREAKER_OPEN_AIR_Y
          : DIORAMA_3D_ELEVATIONS.BREAKER_INDOOR_Y;
      const panelProj = proj.projectPoint3D
        ? proj.projectPoint3D(panelX, panelY, panelElevY, 'STANDARD')
        : proj.projectFloor(panelX, panelY, 'STANDARD');
      const clientPt = svgToClientCoords(panelProj.x, panelProj.y);
      if (!clientPt) return;
      const next: PanelScreenAnchor = {
        x: clientPt.x,
        y: clientPt.y,
        scale: clientPt.scale * panelProj.scale,
      };
      if (
        !Number.isFinite(next.x) ||
        !Number.isFinite(next.y) ||
        !Number.isFinite(next.scale)
      ) {
        return;
      }
      const prev = lastPanelAnchorRef.current;
      if (
        prev &&
        Math.abs(next.x - prev.x) < 0.75 &&
        Math.abs(next.y - prev.y) < 0.75 &&
        Math.abs(next.scale - prev.scale) < 0.005
      ) {
        return;
      }
      lastPanelAnchorRef.current = next;
      emit(next);
    };
    updatePanelAnchorRef.current = updateAnchor;
    updateAnchor();
    window.addEventListener('resize', updateAnchor);
    return () => {
      updatePanelAnchorRef.current = null;
      window.removeEventListener('resize', updateAnchor);
    };
  }, [
    svgToClientCoords,
    hasElectricityPanel,
    electricityOutage,
    panelX,
    panelY,
    dioramaTheme.layoutMode,
    projectionRev,
  ]);

  return {
    stageSize,
    keyboardLockedHeight,
    projectionRev,
    followServerMode,
    orbitCameraRef,
    projectorRef,
    updatePanelAnchorRef,
    handleOrbitCameraChange,
    clientToSvgCoords,
    svgToClientCoords,
    clientToCanonCoords,
  };
}
