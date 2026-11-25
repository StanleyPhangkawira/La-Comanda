import React, { useEffect, useRef } from 'react';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection, RoomProjectionApi } from '../perspective/RoomProjectionContext';
import { RoomEditorTarget, WallItemTransform } from '../../../utils/customRoomLayout';
import {
  getWallSpecCanonPose,
  isFixtureSupportedByWallPanels,
} from '../../../utils/editor/wallFixtureAttachment';
import { unprojectSvgToWallCoords, WallItemSpec } from '../../diorama3d/world1DecorZoneSync';
import { getActiveWallPanelBridge } from '../viewer/editor/useWallPanelActions';

interface WindowResizeSession {
  pointerId: number;
  spec: WallItemSpec;
  edge: 'left' | 'right' | 'top' | 'bottom';
  svgEl: SVGSVGElement | null;
  along: number;
  height: number;
  scaleX: number;
  scaleY: number;
  didMutate: boolean;
}

function projectWallQuad(
  proj: RoomProjectionApi,
  spec: WallItemSpec,
  along: number,
  height: number,
  scaleX: number,
  scaleY: number,
  roomSize: DioramaRoomSize
) {
  const b = proj.getRoomBounds(roomSize);
  const hw = spec.halfW * scaleX;
  const hh = spec.halfH * scaleY;
  const loA = along - hw;
  const hiA = along + hw;
  const loH = height - hh;
  const hiH = height + hh;

  const at = (a: number, h: number) =>
    spec.wall === 'back'
      ? proj.projectFloorAtHeight(a, b.canonTopY, h, roomSize)
      : proj.projectFloorAtHeight(
          spec.wall === 'left' ? b.canonLeftX : b.canonRightX,
          a,
          h,
          roomSize
        );

  const cTL = at(loA, hiH);
  const cTR = at(hiA, hiH);
  const cBR = at(hiA, loH);
  const cBL = at(loA, loH);
  // Front-face check in screen space (X right, Y down): hide SVG quads when orbiting behind a ducked wall
  const p0 = spec.wall === 'left' ? cTR : cTL;
  const p1 = spec.wall === 'left' ? cTL : cTR;
  const p2 = spec.wall === 'left' ? cBR : cBL;
  const isFrontFacing =
    (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x) > 0;
  const pts = [cTL, cTR, cBR, cBL].map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const center = at(along, height);
  return {
    pts,
    isFrontFacing,
    centerX: center.x,
    centerY: center.y,
    edgeL: at(loA, height),
    edgeR: at(hiA, height),
    edgeT: at(along, hiH),
    edgeB: at(along, loH),
  };
}

interface DioramaWallFixturesOverlaySVGProps {
  roomSize: DioramaRoomSize;
  wallSpecs: WallItemSpec[];
  wallItemsMap?: Record<string, WallItemTransform>;
  overlappingWallIds: Set<string>;
  editorSelection: RoomEditorTarget | null;
  hoveredId: string | null;
  setHoveredId: React.Dispatch<React.SetStateAction<string | null>>;
  onEditorHoverTarget?: (
    target: RoomEditorTarget | null,
    label: string | null,
    clientX?: number,
    clientY?: number
  ) => void;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent<SVGElement>,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
}

/**
 * Zero-resting-outline hit handles for wall-mounted fixtures, with sleek 4-edge
 * width/height resize bars on selected room windows (`window_3d_*`).
 */
export const DioramaWallFixturesOverlaySVG: React.FC<DioramaWallFixturesOverlaySVGProps> = ({
  roomSize,
  wallSpecs,
  wallItemsMap,
  overlappingWallIds,
  editorSelection,
  hoveredId,
  setHoveredId,
  onEditorHoverTarget,
  onEditorTargetPointerDown,
}) => {
  const proj = useRoomProjection();
  const wallPanels = proj.env.customizationExtra?.wallPanels;
  const bounds = proj.getRoomBounds(roomSize);
  const resizeRef = useRef<WindowResizeSession | null>(null);
  const latestRef = useRef({ proj, roomSize });
  latestRef.current = { proj, roomSize };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const s = resizeRef.current;
      if (!s || s.pointerId !== e.pointerId) return;
      const bridge = getActiveWallPanelBridge();
      if (!bridge?.resizeWallItem) return;

      let svgX = e.clientX;
      let svgY = e.clientY;
      if (s.svgEl) {
        const ctm = s.svgEl.getScreenCTM();
        if (ctm) {
          const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
          svgX = pt.x;
          svgY = pt.y;
        }
      }
      const wallPt = unprojectSvgToWallCoords(
        s.spec.wall,
        svgX,
        svgY,
        s.along,
        s.height,
        latestRef.current.roomSize,
        latestRef.current.proj.env
      );
      let nextScaleX = s.scaleX;
      let nextScaleY = s.scaleY;
      if (s.edge === 'left' || s.edge === 'right') {
        const halfDist = Math.max(36, Math.abs(wallPt.along - s.along));
        const raw = halfDist / Math.max(20, s.spec.halfW);
        nextScaleX = e.shiftKey ? raw : Math.round(raw * 20) / 20;
      } else {
        const halfDist = Math.max(48, Math.abs(wallPt.height - s.height));
        const raw = halfDist / Math.max(20, s.spec.halfH);
        nextScaleY = e.shiftKey ? raw : Math.round(raw * 20) / 20;
      }
      bridge.resizeWallItem(
        s.spec.id,
        s.spec.wall,
        nextScaleX,
        nextScaleY,
        s.along,
        s.height,
        s.didMutate
      );
      s.didMutate = true;
    };
    const onEnd = (e: PointerEvent) => {
      const s = resizeRef.current;
      if (!s || s.pointerId !== e.pointerId) return;
      resizeRef.current = null;
      getActiveWallPanelBridge()?.setDragUndoGroup?.(false);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
    };
  }, []);

  return (
    <>
      {wallSpecs.map((spec) => {
        const override = wallItemsMap?.[spec.id];
        if (override?.hidden) return null;
        if (wallPanels !== undefined) {
          const pose = getWallSpecCanonPose(spec, bounds, wallItemsMap);
          if (!isFixtureSupportedByWallPanels(pose, spec.halfW, spec.halfH, wallPanels)) {
            return null;
          }
        }
        const along =
          override?.along !== undefined
            ? Math.max(spec.minAlong, Math.min(spec.maxAlong, override.along))
            : spec.defaultAlong;
        const height =
          override?.height !== undefined
            ? Math.max(spec.minHeight, Math.min(spec.maxHeight, override.height))
            : spec.defaultHeight;
        const scaleX = override?.scaleX ?? 1;
        const scaleY = override?.scaleY ?? 1;
        const target: RoomEditorTarget = {
          kind: 'WALL_ITEM',
          itemId: spec.id,
          wall: spec.wall,
        };
        const isSel =
          editorSelection?.kind === 'WALL_ITEM' && editorSelection.itemId === spec.id;
        const isHov = hoveredId === `wall_${spec.id}`;
        const isOverlapping = overlappingWallIds.has(spec.id);
        const show = isOverlapping || isSel || isHov;
        const isWindow = spec.id.startsWith('window_3d_');
        const quad = projectWallQuad(proj, spec, along, height, scaleX, scaleY, roomSize);
        if (!quad.isFrontFacing) return null;

        const fillHex = isOverlapping ? '#F43F5E' : '#FFFFFF';
        const strokeHex = isOverlapping ? '#FDA4AF' : '#FFFFFF';

        const startResize = (
          e: React.PointerEvent,
          edge: 'left' | 'right' | 'top' | 'bottom'
        ) => {
          if (e.button !== 0) return;
          e.stopPropagation();
          e.preventDefault();
          resizeRef.current = {
            pointerId: e.pointerId,
            spec,
            edge,
            svgEl: (e.currentTarget as SVGElement).ownerSVGElement,
            along,
            height,
            scaleX,
            scaleY,
            didMutate: false,
          };
          getActiveWallPanelBridge()?.setDragUndoGroup?.(true);
        };

        return (
          <g key={`wall-item-${spec.id}`}>
            <g
              data-diorama-interactive="true"
              className="cursor-grab active:cursor-grabbing"
              onPointerEnter={(e) => {
                setHoveredId(`wall_${spec.id}`);
                onEditorHoverTarget?.(
                  target,
                  isOverlapping ? `${spec.label} (Overlapping)` : spec.label,
                  e.clientX,
                  e.clientY
                );
              }}
              onPointerLeave={() => {
                setHoveredId((prev) => (prev === `wall_${spec.id}` ? null : prev));
                onEditorHoverTarget?.(null, null);
              }}
              onPointerDown={(e) => onEditorTargetPointerDown?.(e, target, along, height)}
              onClick={(e) => e.stopPropagation()}
            >
              <polygon
                points={quad.pts}
                fill={fillHex}
                fillOpacity={isOverlapping ? 0.26 : 0.001}
                stroke={isOverlapping ? strokeHex : 'transparent'}
                strokeOpacity={0.95}
                strokeWidth={2.2}
              />
              {isOverlapping && (
                <g
                  transform={`translate(${quad.centerX.toFixed(1)}, ${quad.centerY.toFixed(1)})`}
                  pointerEvents="none"
                >
                  <circle
                    cx="0"
                    cy="0"
                    r="9"
                    fill="#4C0519"
                    fillOpacity="0.94"
                    stroke="#FDA4AF"
                    strokeWidth="1.5"
                  />
                  <text
                    x="0"
                    y="3.5"
                    textAnchor="middle"
                    fill="#FECDD3"
                    fontSize="10"
                    fontWeight="900"
                  >
                    !
                  </text>
                </g>
              )}
            </g>

            {/* Sleek 4-edge resize bars when a default window is selected */}
            {isSel && isWindow && (
              <>
                {(
                  [
                    { edge: 'left', pt: quad.edgeL },
                    { edge: 'right', pt: quad.edgeR },
                  ] as const
                ).map(({ edge, pt }) => (
                  <g
                    key={edge}
                    transform={`translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`}
                    className="cursor-ew-resize"
                    data-diorama-interactive="true"
                    onPointerDown={(e) => startResize(e, edge)}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <title>Drag to resize window width</title>
                    <rect x="-10" y="-14" width="20" height="28" fill="transparent" />
                    <rect
                      x="-4"
                      y="-10"
                      width="8"
                      height="20"
                      rx="4"
                      fill="#18111C"
                      fillOpacity="0.95"
                      stroke="#FDE68A"
                      strokeWidth="1.7"
                    />
                  </g>
                ))}
                {(
                  [
                    { edge: 'top', pt: quad.edgeT },
                    { edge: 'bottom', pt: quad.edgeB },
                  ] as const
                ).map(({ edge, pt }) => (
                  <g
                    key={edge}
                    transform={`translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`}
                    className="cursor-ns-resize"
                    data-diorama-interactive="true"
                    onPointerDown={(e) => startResize(e, edge)}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <title>Drag to resize window height</title>
                    <rect x="-15" y="-10" width="30" height="20" fill="transparent" />
                    <rect
                      x="-10"
                      y="-4"
                      width="20"
                      height="8"
                      rx="4"
                      fill="#18111C"
                      fillOpacity="0.95"
                      stroke="#FDE68A"
                      strokeWidth="1.7"
                    />
                  </g>
                ))}
              </>
            )}
          </g>
        );
      })}
    </>
  );
};
