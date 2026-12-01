import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Minus,
  Paintbrush,
  Plus,
  RotateCw,
  Trash2,
} from 'lucide-react';
import type {
  RoomCustomizationExtra,
  RoomFenceRun,
  RoomStaircase,
} from '../../../utils/roomCustomizationTypes';
import type { RoomEditorTarget } from '../../../utils/customRoomLayout';
import type { EditorRadialAnchor } from '../../diorama2d/viewer/editor/editorToolTypes';
import {
  getStaircaseStyleSpec,
  STAIRCASE_STYLE_CATALOG,
} from '../../../utils/editor/stairPlacementSolver';
import {
  FENCE_STYLE_CATALOG,
  getFenceStyleSpec,
} from '../../../utils/editor/fencePathSolver';
import type { PetalAction } from './editorRadialPetalsBuilder';

/** Builds floating top-bar selection actions for standalone 12-world staircases. */
export function buildStairRadialPetals(params: {
  stairId: string;
  anchor?: EditorRadialAnchor;
  extra: RoomCustomizationExtra;
  onUpdateStair?: (stairId: string, patch: Partial<RoomStaircase>) => void;
  onOpenPaintArc?: (target: RoomEditorTarget, screenX: number, screenY: number) => void;
  onCloneStair?: (stairId: string) => void;
  onDeleteStair?: (stairId: string) => void;
  onClose: () => void;
}): { title: string; actions: PetalAction[] } {
  const { stairId, anchor, extra, onUpdateStair, onOpenPaintArc, onCloneStair, onDeleteStair, onClose } = params;
  const st = (extra.staircases ?? []).find((s) => s.id === stairId);
  const spec = getStaircaseStyleSpec(st?.styleId);
  const actions: PetalAction[] = [];

  if (st && onUpdateStair) {
    const idx = STAIRCASE_STYLE_CATALOG.findIndex((c) => c.id === st.styleId);
    const nextStyle = STAIRCASE_STYLE_CATALOG[(idx + 1) % STAIRCASE_STYLE_CATALOG.length].id;
    actions.push(
      {
        id: 'rot',
        label: 'Turn',
        icon: <RotateCw className="h-3.5 w-3.5" />,
        onClick: () => onUpdateStair(st.id, { rotationY: +(st.rotationY + Math.PI / 2).toFixed(3) }),
      },
      {
        id: 'up',
        label: '+32 H',
        icon: <ArrowUp className="h-3.5 w-3.5" />,
        onClick: () => onUpdateStair(st.id, { topY: st.topY + 32, run: Math.min(340, st.run + 24) }),
      },
      {
        id: 'dn',
        label: '-32 H',
        icon: <ArrowDown className="h-3.5 w-3.5" />,
        onClick: () =>
          onUpdateStair(st.id, {
            topY: Math.max(st.bottomY + 24, st.topY - 32),
            run: Math.max(84, st.run - 24),
          }),
      },
      {
        id: 'wide',
        label: '+Wide',
        icon: <Plus className="h-3.5 w-3.5" />,
        onClick: () => onUpdateStair(st.id, { width: st.width + 24 }),
      },
      {
        id: 'narrow',
        label: '-Wide',
        icon: <Minus className="h-3.5 w-3.5" />,
        onClick: () => onUpdateStair(st.id, { width: st.width - 24 }),
      },
      {
        id: 'style',
        label: 'Design',
        icon: <Paintbrush className="h-3.5 w-3.5" />,
        onClick: () => onUpdateStair(st.id, { styleId: nextStyle }),
      }
    );
  }
  if (onOpenPaintArc && anchor) {
    actions.push({
      id: 'paint',
      label: 'Paint',
      icon: <Paintbrush className="h-3.5 w-3.5" />,
      onClick: () => onOpenPaintArc(anchor.target, anchor.screenX, anchor.screenY),
    });
  }
  if (onCloneStair) {
    actions.push({
      id: 'clone',
      label: 'Clone',
      icon: <Copy className="h-3.5 w-3.5" />,
      onClick: () => onCloneStair(stairId),
    });
  }
  if (onDeleteStair) {
    actions.push({
      id: 'del',
      label: 'Delete',
      danger: true,
      icon: <Trash2 className="h-3.5 w-3.5" />,
      onClick: () => {
        onDeleteStair(stairId);
        onClose();
      },
    });
  }

  return { title: st ? `${spec.shortLabel} Stairs` : 'Stairs', actions };
}

/** Builds floating top-bar selection actions for painted restaurant fences. */
export function buildFenceRadialPetals(params: {
  fenceId: string;
  anchor?: EditorRadialAnchor;
  extra: RoomCustomizationExtra;
  onUpdateFence?: (fenceId: string, patch: Partial<RoomFenceRun>) => void;
  onOpenPaintArc?: (target: RoomEditorTarget, screenX: number, screenY: number) => void;
  onCloneFence?: (fenceId: string) => void;
  onDeleteFence?: (fenceId: string) => void;
  onClose: () => void;
}): { title: string; actions: PetalAction[] } {
  const { fenceId, anchor, extra, onUpdateFence, onOpenPaintArc, onCloneFence, onDeleteFence, onClose } = params;
  const fc = (extra.fences ?? []).find((f) => f.id === fenceId);
  const spec = getFenceStyleSpec(fc?.styleId);
  const actions: PetalAction[] = [];

  if (fc && onUpdateFence) {
    const idx = FENCE_STYLE_CATALOG.findIndex((c) => c.id === fc.styleId);
    const nextStyle = FENCE_STYLE_CATALOG[(idx + 1) % FENCE_STYLE_CATALOG.length].id;
    actions.push(
      {
        id: 'style',
        label: 'Design',
        icon: <Paintbrush className="h-3.5 w-3.5" />,
        onClick: () => onUpdateFence(fc.id, { styleId: nextStyle }),
      },
      {
        id: 'up',
        label: '+32 Up',
        icon: <ArrowUp className="h-3.5 w-3.5" />,
        onClick: () => onUpdateFence(fc.id, { elevationY: Math.min(1680, fc.elevationY + 32) }),
      },
      {
        id: 'dn',
        label: '-32 Dn',
        icon: <ArrowDown className="h-3.5 w-3.5" />,
        onClick: () => onUpdateFence(fc.id, { elevationY: Math.max(-128, fc.elevationY - 32) }),
      }
    );
  }
  if (onOpenPaintArc && anchor) {
    actions.push({
      id: 'paint',
      label: 'Paint',
      icon: <Paintbrush className="h-3.5 w-3.5" />,
      onClick: () => onOpenPaintArc(anchor.target, anchor.screenX, anchor.screenY),
    });
  }
  if (onCloneFence) {
    actions.push({
      id: 'clone',
      label: 'Clone',
      icon: <Copy className="h-3.5 w-3.5" />,
      onClick: () => onCloneFence(fenceId),
    });
  }
  if (onDeleteFence) {
    actions.push({
      id: 'del',
      label: 'Delete',
      danger: true,
      icon: <Trash2 className="h-3.5 w-3.5" />,
      onClick: () => {
        onDeleteFence(fenceId);
        onClose();
      },
    });
  }

  return { title: fc ? spec.shortLabel : 'Fence', actions };
}
