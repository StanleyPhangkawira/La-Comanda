import * as THREE from 'three';
import type { WallSide } from '../../../utils/customRoomLayout';
import {
  resizeWallPanelByHandle,
  resolveWallPanelEndpoints,
  WallResizeHandle,
} from '../../../utils/editor/wallFixtureAttachment';
import type { WallOpeningHandle } from '../../../utils/editor/wallOpeningSolver';
import {
  snapDeckEdgeToNeighbors,
  snapDeckElevationTier,
  snapWallEndpointToNeighbors,
} from '../../../utils/editor/editorSmartSnap';
import { editorSoundFX } from '../../../utils/editor/editorSoundFx';
import { getActiveWallPanelBridge } from '../../diorama2d/viewer/editor/useWallPanelActions';
import { formatDragBadgeText, formatUnitsMeters } from './editorAxisDragMath';
import { WORLD1_CANON_CX, WORLD1_CANON_CY } from '../world1CameraMath';
import { getRoomBounds } from '../../diorama2d/dioramaPerspective';
import type {
  UnifiedHandleCallbacks,
  UnifiedHandleSession,
  UnifiedHandleStepOutput,
} from './editorUnifiedHandleStep';

const MIN_DECK_W = 96;
const MIN_DECK_D = 84;

function canonToWorldVec(cx: number, ey: number, cy: number): [number, number, number] {
  return [cx - WORLD1_CANON_CX, ey, cy - WORLD1_CANON_CY];
}

/**
 * Architectural Wall Panel, Carved Opening, Scenic Wall Window, and Raised Deck / Loft
 * handle drag steps extracted from `editorUnifiedHandleStep.ts`.
 */
export function stepWallAndDeckHandleDrag(params: {
  session: UnifiedHandleSession;
  hitPt: THREE.Vector3;
  deltaAlong: number;
  freeform: boolean;
  snapStep: number;
  cb: UnifiedHandleCallbacks;
}): UnifiedHandleStepOutput | null {
  const { session: s, hitPt, deltaAlong, freeform, snapStep, cb } = params;
  const { face, target, box, faceHighlight } = s.handle;
  const snapVal = (v: number, step = 16) => (freeform ? Math.round(v) : Math.round(v / step) * step);

  // 1. WALL PANEL RESIZE (left/right length, top/bottom height/lift)
  if (face.handleKind === 'WALL_EDGE' && target.kind === 'WALL_PANEL' && s.startPanel) {
    const bridge = getActiveWallPanelBridge();
    if (!bridge) return null;
    const h = face.handleId as WallResizeHandle;
    if (h === 'top' || h === 'bottom') {
      const targetDelta = snapVal(deltaAlong, 16);
      const desired = resizeWallPanelByHandle(s.startPanel, h, targetDelta, 0);
      if (targetDelta !== s.lastWallDelta) {
        s.lastWallDelta = targetDelta;
        const cur = cb.extra?.wallPanels?.find((w) => w.id === target.wallId) ?? s.startPanel;
        const actual = h === 'top' ? desired.height - cur.height : desired.bottomY - cur.bottomY;
        if (actual !== 0) {
          bridge.resizeWallPanel(target.wallId, h, actual, { snapStep: 0, coalesceUndo: s.didMutate });
          s.didMutate = true;
          editorSoundFX.playSnapTick('GRID');
        }
      }
      const cursorY = h === 'top' ? desired.bottomY + desired.height + 6 : Math.max(4, desired.bottomY - 4);
      const worldCenter = canonToWorldVec(desired.x, desired.bottomY + desired.height * 0.5, desired.y);
      return {
        cursor3D: {
          mode: 'arrow',
          worldPos: canonToWorldVec(desired.x, cursorY, desired.y),
          normal: [0, h === 'top' ? 1 : -1, 0],
          isDragging: true,
          faceHighlight: {
            ...faceHighlight,
            worldCenter: canonToWorldVec(
              desired.x,
              h === 'top' ? desired.bottomY + desired.height : desired.bottomY,
              desired.y
            ),
          },
          axisGuide: { worldCenter, dir: [0, 1, 0], halfLen: desired.height * 0.5 + 90 },
        },
        badgeText: formatDragBadgeText(
          h === 'top' ? 'H' : 'Lift',
          formatUnitsMeters(h === 'top' ? desired.height : desired.bottomY),
          !freeform
        ),
      };
    }

    const rawX = hitPt.x + WORLD1_CANON_CX;
    const rawY = hitPt.z + WORLD1_CANON_CY;
    const b = getRoomBounds(cb.roomSize, cb.customLayout);
    const snapped = snapWallEndpointToNeighbors({
      ignoreWallId: target.wallId,
      rawX,
      rawY,
      wallPanels: cb.extra?.wallPanels ?? [],
      roomBounds: { leftX: b.canonLeftX, rightX: b.canonRightX, topY: b.canonTopY, botY: b.canonBotY },
      freeform,
      snapStep,
    });
    if (snapped.snappedKind) {
      const sig = `${snapped.snappedKind}:${snapped.x},${snapped.y}`;
      if (sig !== s.lastSnapSig) {
        s.lastSnapSig = sig;
        editorSoundFX.playSnapTick('JOIN');
      }
    }
    bridge.resizeWallPanel(target.wallId, h, { x: snapped.x, y: snapped.y }, { snapStep: 0, coalesceUndo: s.didMutate });
    s.didMutate = true;
    const midY = s.startPanel.bottomY + s.startPanel.height * 0.5;
    const curPanel = cb.extra?.wallPanels?.find((w) => w.id === target.wallId) ?? s.startPanel;
    return {
      cursor3D: {
        mode: 'arrow',
        worldPos: canonToWorldVec(snapped.x, midY, snapped.y),
        normal: [s.axisDir.x, 0, s.axisDir.z],
        isDragging: true,
        faceHighlight: { ...faceHighlight, worldCenter: canonToWorldVec(snapped.x, midY, snapped.y) },
        axisGuide: {
          worldCenter: canonToWorldVec(curPanel.x, midY, curPanel.y),
          dir: [s.axisDir.x, 0, s.axisDir.z],
          halfLen: curPanel.length * 0.5 + 110,
        },
      },
      badgeText: formatDragBadgeText('L', formatUnitsMeters(curPanel.length), Boolean(snapped.snappedKind) || !freeform),
    };
  }

  // 2. CARVED WALL OPENING RESIZE
  if (face.handleKind === 'OPENING_EDGE' && target.kind === 'WALL_OPENING' && s.startPanel) {
    const bridge = getActiveWallPanelBridge();
    if (!bridge?.resizeWallOpening) return null;
    const { tx, ty } = resolveWallPanelEndpoints(s.startPanel);
    const canonX = hitPt.x + WORLD1_CANON_CX;
    const canonY = hitPt.z + WORLD1_CANON_CY;
    const along = (canonX - s.startPanel.x) * tx + (canonY - s.startPanel.y) * ty;
    const localY = hitPt.y - s.startPanel.bottomY;
    bridge.resizeWallOpening(
      target.wallId,
      target.openingId,
      face.handleId as WallOpeningHandle,
      along,
      localY,
      { snapStep, coalesceUndo: s.didMutate }
    );
    s.didMutate = true;
    const isVert = face.handleId === 'top' || face.handleId === 'bottom';
    return {
      cursor3D: {
        mode: 'arrow',
        worldPos: [hitPt.x, hitPt.y, hitPt.z],
        normal: [face.normal.x, face.normal.y, face.normal.z],
        isDragging: true,
        faceHighlight,
        axisGuide: {
          worldCenter: [box.centerWorld.x, box.centerWorld.y, box.centerWorld.z],
          dir: [face.normal.x, face.normal.y, face.normal.z],
          halfLen: 140,
        },
      },
      badgeText: formatDragBadgeText(
        isVert ? 'H' : 'W',
        formatUnitsMeters(Math.abs(deltaAlong) + (isVert ? box.halfV * 2 : box.halfU * 2)),
        !freeform
      ),
    };
  }

  // 3. SCENIC WALL WINDOW RESIZE
  if (face.handleKind === 'WALL_ITEM_EDGE' && target.kind === 'WALL_ITEM' && s.startWallItem) {
    const bridge = getActiveWallPanelBridge();
    if (!bridge?.resizeWallItem) return null;
    const wi = s.startWallItem;
    const isVert = face.handleId === 'top' || face.handleId === 'bottom';
    const nextScaleX = isVert
      ? wi.scaleX
      : Math.max(0.55, Math.min(2.2, wi.scaleX + deltaAlong / Math.max(30, wi.spec.halfW * 2)));
    const nextScaleY = isVert
      ? Math.max(0.55, Math.min(2.0, wi.scaleY + deltaAlong / Math.max(30, wi.spec.halfH * 2)))
      : wi.scaleY;
    const sx = freeform ? nextScaleX : Math.round(nextScaleX * 20) / 20;
    const sy = freeform ? nextScaleY : Math.round(nextScaleY * 20) / 20;
    bridge.resizeWallItem(wi.spec.id, wi.spec.wall as WallSide, sx, sy, wi.along, wi.height, s.didMutate);
    s.didMutate = true;
    return {
      cursor3D: {
        mode: 'arrow',
        worldPos: [hitPt.x, hitPt.y, hitPt.z],
        normal: [face.normal.x, face.normal.y, face.normal.z],
        isDragging: true,
        faceHighlight,
        axisGuide: {
          worldCenter: [box.centerWorld.x, box.centerWorld.y, box.centerWorld.z],
          dir: [face.normal.x, face.normal.y, face.normal.z],
          halfLen: 120,
        },
      },
      badgeText: formatDragBadgeText(isVert ? 'H' : 'W', `${Math.round((isVert ? sy : sx) * 100)}%`, !freeform),
    };
  }

  // 4. DECK / LOFT / SUNKEN BAY EDGE & HEIGHT
  if ((face.handleKind === 'DECK_EDGE' || face.handleKind === 'DECK_HEIGHT') && target.kind === 'ELEVATION' && s.startDeck) {
    if (face.handleKind === 'DECK_HEIGHT') {
      const { elevation: nextElev, snappedTier } = snapDeckElevationTier(
        s.startDeck.elevation + deltaAlong,
        freeform,
        16
      );
      if (nextElev !== s.lastDeckElev) {
        const prev = s.lastDeckElev ?? s.startDeck.elevation;
        s.lastDeckElev = nextElev;
        editorSoundFX.playSnapTick(snappedTier ? 'JOIN' : 'GRID');
        cb.onEditorUpdateDeckGeom?.(target.zoneId, { elevation: nextElev }, { coalesceUndo: s.didMutate, prevElevation: prev });
        s.didMutate = true;
      }
      const cx = (s.startDeck.left + s.startDeck.right) * 0.5;
      const cy = (s.startDeck.top + s.startDeck.bot) * 0.5;
      return {
        cursor3D: {
          mode: 'arrow',
          worldPos: canonToWorldVec(cx, Math.max(8, nextElev) + 6, cy),
          normal: [0, 1, 0],
          isDragging: true,
          faceHighlight: { ...faceHighlight, worldCenter: canonToWorldVec(cx, Math.max(4, nextElev), cy) },
          axisGuide: { worldCenter: canonToWorldVec(cx, nextElev, cy), dir: [0, 1, 0], halfLen: 160 },
        },
        badgeText: formatDragBadgeText('Elev', `${nextElev >= 0 ? '+' : ''}${nextElev}`, Boolean(snappedTier) || !freeform),
      };
    }

    const zones = cb.extra?.elevationZones ?? [];
    let { left, right, top, bot } = s.startDeck;
    const rawX = hitPt.x + WORLD1_CANON_CX;
    const rawY = hitPt.z + WORLD1_CANON_CY;
    let snappedNeighbor = false;
    const snapAxis = (axis: 'x' | 'y', val: number) => {
      const res = snapDeckEdgeToNeighbors({ zoneId: target.zoneId, axis, rawCoord: val, zones, freeform, snapStep: 16 });
      if (res.snapped) snappedNeighbor = true;
      return res.coord;
    };
    if (face.handleId === 'left') left = Math.min(right - MIN_DECK_W, snapAxis('x', rawX));
    if (face.handleId === 'right') right = Math.max(left + MIN_DECK_W, snapAxis('x', rawX));
    if (face.handleId === 'back') top = Math.min(bot - MIN_DECK_D, snapAxis('y', rawY));
    if (face.handleId === 'front') bot = Math.max(top + MIN_DECK_D, snapAxis('y', rawY));

    const sig = `${left},${right},${top},${bot}`;
    if (snappedNeighbor && sig !== s.lastSnapSig) {
      s.lastSnapSig = sig;
      editorSoundFX.playSnapTick('JOIN');
    }
    const w = Math.round(right - left);
    const d = Math.round(bot - top);
    const x = Math.round((left + right) * 0.5);
    const y = Math.round((top + bot) * 0.5);
    cb.onEditorUpdateDeckGeom?.(target.zoneId, { x, y, w, d }, { coalesceUndo: s.didMutate });
    s.didMutate = true;

    const elevY = Math.max(4, s.startDeck.elevation);
    const isX = face.handleId === 'left' || face.handleId === 'right';
    const edgeX = face.handleId === 'left' ? left : face.handleId === 'right' ? right : x;
    const edgeY = face.handleId === 'back' ? top : face.handleId === 'front' ? bot : y;
    return {
      cursor3D: {
        mode: 'arrow',
        worldPos: canonToWorldVec(edgeX, elevY, edgeY),
        normal: [face.normal.x, 0, face.normal.z],
        isDragging: true,
        faceHighlight: {
          ...faceHighlight,
          worldCenter: canonToWorldVec(edgeX, elevY * 0.5, edgeY),
          width: Math.max(16, (isX ? d : w) - 8),
        },
        axisGuide: {
          worldCenter: canonToWorldVec(x, elevY, y),
          dir: [face.normal.x, 0, face.normal.z],
          halfLen: (isX ? w : d) * 0.5 + 110,
        },
      },
      badgeText: formatDragBadgeText(isX ? 'W' : 'D', formatUnitsMeters(isX ? w : d), snappedNeighbor || !freeform),
    };
  }

  return null;
}
