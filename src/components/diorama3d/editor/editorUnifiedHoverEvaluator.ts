import * as THREE from 'three';
import type { TableSlot } from '../../../types/game';
import type { CustomRoomLayout, RoomEditorTarget } from '../../../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../../../utils/roomCustomizationTypes';
import type { DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import type { Diorama2DThemeId } from '../../diorama2d/diorama2dThemes';
import type {
  BuildBrushKind,
  RoomEditorToolMode,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import type { ThreeEditorPickResult, ThreeEditorWallHit } from './threeEditorRaycaster';
import type { EditorSurfaceSnapResult } from './surfaceRaycastSnap';
import { resolveEditorTargetManipulatorBox } from './editorObjectBoxResolver';
import {
  evaluateSelectedObjectHover,
  UnifiedHoverResult,
} from './editorManipulatorHoverSolver';
import { WORLD1_CANON_CX, WORLD1_CANON_CY } from '../world1CameraMath';

export interface UnifiedHoverEvalContext {
  clientX: number;
  clientY: number;
  overHud: boolean;
  editorToolMode: RoomEditorToolMode;
  activeBuildBrush: BuildBrushKind;
  editorSelection: RoomEditorTarget | null;
  slots: readonly TableSlot[];
  extra: RoomCustomizationExtra | null;
  roomSize: DioramaRoomSize;
  customLayout: CustomRoomLayout | null;
  worldNumber?: number;
  bonusThemeId?: Diorama2DThemeId | null;
  isDecorUpgraded?: boolean;
  isExperimental?: boolean;
  cameraAndRect: { camera: THREE.Camera; rect: DOMRect } | null;
  pickTargetAtClient: (
    clientX: number,
    clientY: number,
    opts?: { allowWallPanels?: boolean }
  ) => ThreeEditorPickResult | null;
  raycastSurfaceAtClient: (
    clientX: number,
    clientY: number,
    snapGrid: boolean
  ) => EditorSurfaceSnapResult | null;
  raycastWallAtClient?: (clientX: number, clientY: number) => ThreeEditorWallHit | null;
}

const _ndc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

/**
 * Single authoritative 3D hover evaluator for La Comanda's Room Editor:
 * 1. Over HUD -> fades 3D cursor out and restores OS pointer.
 * 2. Selected object OBB + ~56px 2D silhouette halo -> 4-Way Move Sign or Floating 3D Arrow/Rotate + Active Face Highlight.
 * 3. Unselected 3D object -> Surface-Hugging White Circle flush to the exact mesh hit normal + hover shimmer.
 * 4. Floor / Deck / Yard surface -> Surface-Hugging White Circle gliding along live elevation.
 * 5. Empty sky -> fades 3D cursor out and restores OS pointer.
 */
export function evaluateUnifiedEditorHoverAtClient(
  ctx: UnifiedHoverEvalContext
): UnifiedHoverResult {
  if (ctx.overHud || !ctx.cameraAndRect) {
    return { cursor3D: null, action: { kind: 'NONE' }, hoveredTarget: null, hoveredLabel: null };
  }

  const { camera, rect } = ctx.cameraAndRect;
  const px = ctx.clientX - rect.left;
  const py = ctx.clientY - rect.top;
  if (px < 0 || py < 0 || px > rect.width || py > rect.height) {
    return { cursor3D: null, action: { kind: 'NONE' }, hoveredTarget: null, hoveredLabel: null };
  }

  _ndc.set((px / rect.width) * 2 - 1, -(py / rect.height) * 2 + 1);
  _raycaster.setFromCamera(_ndc, camera);

  // 1. Selected object direct manipulation (MOVE mode, or BUILD mode for selected Wall/Deck handles)
  const canManipulateSelected =
    ctx.editorSelection != null &&
    (ctx.editorToolMode === 'MOVE' ||
      (ctx.editorToolMode === 'BUILD' &&
        (ctx.editorSelection.kind === 'WALL_PANEL' ||
          ctx.editorSelection.kind === 'WALL_OPENING' ||
          ctx.editorSelection.kind === 'ELEVATION')));

  if (canManipulateSelected && ctx.editorSelection) {
    const box = resolveEditorTargetManipulatorBox({
      target: ctx.editorSelection,
      slots: ctx.slots,
      extra: ctx.extra,
      roomSize: ctx.roomSize,
      customLayout: ctx.customLayout,
      worldNumber: ctx.worldNumber,
      bonusThemeId: ctx.bonusThemeId,
      isDecorUpgraded: ctx.isDecorUpgraded,
      isExperimental: ctx.isExperimental,
    });
    if (box) {
      const selHit = evaluateSelectedObjectHover({
        ray: _raycaster.ray,
        pointerPx: { x: px, y: py },
        camera,
        rect,
        box,
      });
      if (selHit) {
        if (ctx.editorToolMode === 'MOVE' || selHit.action.kind === 'HANDLE_DRAG') {
          return {
            cursor3D: selHit.cursor3D,
            action: selHit.action,
            hoveredTarget: ctx.editorSelection,
            hoveredLabel: null,
          };
        }
      }
    }
  }

  // 2. Placement brush modes: show surface-hugging white circle aligned to wall or floor surface
  if (
    ctx.editorToolMode === 'TABLES' ||
    ctx.editorToolMode === 'PROPS' ||
    ctx.editorToolMode === 'BUILD'
  ) {
    if (
      ctx.editorToolMode === 'BUILD' &&
      (ctx.activeBuildBrush === 'WINDOW' || ctx.activeBuildBrush === 'ARCHWAY')
    ) {
      const wallHit = ctx.raycastWallAtClient?.(ctx.clientX, ctx.clientY) ?? null;
      if (wallHit) {
        const normal: [number, number, number] =
          wallHit.wall === 'left'
            ? [1, 0, 0]
            : wallHit.wall === 'right'
            ? [-1, 0, 0]
            : [0, 0, 1];
        return {
          cursor3D: {
            mode: 'surface-circle',
            worldPos: [
              wallHit.canonX - WORLD1_CANON_CX + normal[0] * 2,
              wallHit.rawElevationY ?? wallHit.elevationY,
              wallHit.canonY - WORLD1_CANON_CY + normal[2] * 2,
            ],
            normal,
          },
          action: { kind: 'FLOOR_EMPTY' },
          hoveredTarget: null,
          hoveredLabel: null,
        };
      }
    }
    const surf = ctx.raycastSurfaceAtClient(ctx.clientX, ctx.clientY, false);
    if (surf) {
      return {
        cursor3D: {
          mode: 'ground',
          worldPos: [
            surf.canonX - WORLD1_CANON_CX,
            surf.elevationY + 1.8,
            surf.canonY - WORLD1_CANON_CY,
          ],
          normal: [0, 1, 0],
        },
        action: { kind: 'FLOOR_EMPTY' },
        hoveredTarget: null,
        hoveredLabel: null,
      };
    }
    return { cursor3D: null, action: { kind: 'NONE' }, hoveredTarget: null, hoveredLabel: null };
  }

  // 3. Unselected 3D object pick -> surface-hugging circle flush to exact hit face + subtle shimmer
  const picked = ctx.pickTargetAtClient(ctx.clientX, ctx.clientY, { allowWallPanels: true });
  if (picked) {
    const n = picked.hitNormalWorld ?? [0, 1, 0];
    const pt = picked.hitPointWorld ?? [
      picked.originX - WORLD1_CANON_CX,
      20,
      picked.originY - WORLD1_CANON_CY,
    ];
    return {
      cursor3D: {
        mode: 'surface-circle',
        worldPos: [pt[0] + n[0] * 2, pt[1] + n[1] * 2, pt[2] + n[2] * 2],
        normal: n,
      },
      action: {
        kind: 'PICK_UNSELECTED',
        target: picked.target,
        label: picked.label,
        originX: picked.originX,
        originY: picked.originY,
      },
      hoveredTarget: picked.target,
      hoveredLabel: picked.label,
    };
  }

  // 4. Empty floor / elevated slab / yard -> surface-hugging white circle
  const floorHit = ctx.raycastSurfaceAtClient(ctx.clientX, ctx.clientY, false);
  if (floorHit) {
    return {
      cursor3D: {
        mode: 'ground',
        worldPos: [
          floorHit.canonX - WORLD1_CANON_CX,
          floorHit.elevationY + 1.8,
          floorHit.canonY - WORLD1_CANON_CY,
        ],
        normal: [0, 1, 0],
      },
      action: { kind: 'FLOOR_EMPTY' },
      hoveredTarget: null,
      hoveredLabel: null,
    };
  }

  return { cursor3D: null, action: { kind: 'NONE' }, hoveredTarget: null, hoveredLabel: null };
}
