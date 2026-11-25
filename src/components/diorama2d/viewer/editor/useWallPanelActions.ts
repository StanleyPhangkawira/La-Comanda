import React, { useCallback } from 'react';
import {
  RoomCustomizationExtra,
  RoomWallOpening,
  RoomWallPanel,
  WallOpeningKind,
} from '../../../../utils/roomCustomizationTypes';
import type { CustomRoomLayout } from '../../../../utils/customRoomLayout';
import { DioramaRoomSize, getRoomBounds } from '../../dioramaPerspective';
import { getCrossWorldMaterialsByCategory } from '../../../../utils/editor/crossWorldMaterials';
import {
  DEFAULT_WALL_HEIGHT,
  DEFAULT_WALL_THICKNESS,
  MIN_WALL_LENGTH,
  resizeWallPanelByHandle,
  seedDefaultWallPanels,
  WallResizeHandle,
} from '../../../../utils/editor/wallFixtureAttachment';
import {
  createWallOpeningFromHit,
  transformWallOpeningByHandle,
  WallOpeningHandle,
} from '../../../../utils/editor/wallOpeningSolver';
import type { WallSide } from '../../../../utils/customRoomLayout';
import { soundFX } from '../../../../utils/sound';
import type { CommitCustomizationExtraFn } from './usePropCustomizationActions';

export interface ActiveWallPanelBridge {
  addWallPanel?: (input: {
    x: number;
    y: number;
    length: number;
    rotationY: number;
    bottomY?: number;
    height?: number;
    thickness?: number;
    wallMaterialId?: string;
  }) => RoomWallPanel;
  updateWallPanel?: (
    wallId: string,
    patch: Partial<RoomWallPanel>,
    coalesceUndo?: boolean
  ) => void;
  resizeWallPanel: (
    wallId: string,
    handle: WallResizeHandle,
    deltaOrPoint: { x: number; y: number } | number,
    opts?: { snapStep?: number; coalesceUndo?: boolean }
  ) => void;
  rotateWallPanel: (wallId: string, deltaRad?: number) => void;
  cycleWallMaterial: (wallId: string) => void;
  cloneWallPanel: (wallId: string) => RoomWallPanel | null;
  deleteWallPanel: (wallId: string) => void;
  carveWallOpeningAt?: (
    wallId: string,
    canonX: number,
    canonY: number,
    elevationY: number,
    kind: WallOpeningKind
  ) => RoomWallOpening | null;
  resizeWallOpening?: (
    wallId: string,
    openingId: string,
    handle: WallOpeningHandle,
    targetAlong: number,
    targetLocalY: number,
    opts?: {
      snapStep?: number;
      coalesceUndo?: boolean;
      moveOffset?: { dAlong: number; dLocalY: number };
    }
  ) => void;
  removeWallOpening?: (wallId: string, openingId: string) => void;
  resizeWallItem?: (
    itemId: string,
    wall: WallSide,
    scaleX: number,
    scaleY: number,
    defaultAlong: number,
    defaultHeight: number,
    coalesceUndo?: boolean
  ) => void;
  setDragUndoGroup?: (active: boolean) => void;
}

let activeWallPanelBridge: ActiveWallPanelBridge | null = null;

export function setActiveWallPanelBridge(bridge: ActiveWallPanelBridge | null): void {
  activeWallPanelBridge = bridge;
}

export function getActiveWallPanelBridge(): ActiveWallPanelBridge | null {
  return activeWallPanelBridge;
}

export interface UseWallPanelActionsParams {
  roomSize: DioramaRoomSize;
  customRoomLayout: CustomRoomLayout;
  extraRef: React.MutableRefObject<RoomCustomizationExtra>;
  commitExtra: CommitCustomizationExtraFn;
}

/**
 * Full CRUD + 4-way resizing + per-wall painting for detached thick 3D `RoomWallPanel`s.
 * Wall fixture hiding/restoration is evaluated dynamically via `isFixtureSupportedByWallPanels`
 * in `world1DecorZoneSync.ts` & `DioramaWallFixturesOverlaySVG.tsx` (never destructively persisted).
 */
export function useWallPanelActions({
  roomSize,
  customRoomLayout,
  extraRef,
  commitExtra,
}: UseWallPanelActionsParams) {
  const customLayoutRef = React.useRef(customRoomLayout);
  customLayoutRef.current = customRoomLayout;

  const getOrSeedPanels = useCallback(
    (prev: RoomCustomizationExtra): RoomWallPanel[] => {
      if (prev.wallPanels !== undefined) {
        return prev.wallPanels;
      }
      const b = getRoomBounds(roomSize, customLayoutRef.current);
      return seedDefaultWallPanels(
        { leftX: b.canonLeftX, rightX: b.canonRightX, topY: b.canonTopY, botY: b.canonBotY },
        prev.activeMaterials?.wall
      );
    },
    [roomSize]
  );

  const handleAddWallPanel = useCallback(
    (input: {
      x: number;
      y: number;
      length: number;
      rotationY: number;
      bottomY?: number;
      height?: number;
      thickness?: number;
      wallMaterialId?: string;
    }): RoomWallPanel => {
      soundFX.playEditorPop(1.02);
      const panel: RoomWallPanel = {
        id: `wall_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        x: Math.round(input.x),
        y: Math.round(input.y),
        length: Math.max(MIN_WALL_LENGTH, Math.round(input.length)),
        bottomY: Math.round(input.bottomY ?? 0),
        height: Math.round(input.height ?? DEFAULT_WALL_HEIGHT),
        thickness: Math.round(input.thickness ?? DEFAULT_WALL_THICKNESS),
        rotationY: input.rotationY,
        ...(input.wallMaterialId ? { wallMaterialId: input.wallMaterialId } : {}),
      };
      commitExtra((prev) => ({
        ...prev,
        wallPanels: [...getOrSeedPanels(prev), panel],
      }));
      return panel;
    },
    [commitExtra, getOrSeedPanels]
  );

  const handleMoveWallPanel = useCallback(
    (wallId: string, nextX: number, nextY: number, coalesceUndo = false) => {
      commitExtra(
        (prev) => {
          const base = getOrSeedPanels(prev);
          const next = base.map((w) =>
            w.id === wallId ? { ...w, x: Math.round(nextX), y: Math.round(nextY) } : w
          );
          return { ...prev, wallPanels: next };
        },
        { coalesceUndo }
      );
    },
    [commitExtra, getOrSeedPanels]
  );

  const handleResizeWallPanel = useCallback(
    (
      wallId: string,
      handle: WallResizeHandle,
      deltaOrPoint: { x: number; y: number } | number,
      opts?: { snapStep?: number; coalesceUndo?: boolean }
    ) => {
      commitExtra(
        (prev) => {
          const base = getOrSeedPanels(prev);
          const next = base.map((w) =>
            w.id === wallId
              ? resizeWallPanelByHandle(w, handle, deltaOrPoint, opts?.snapStep ?? 0)
              : w
          );
          return { ...prev, wallPanels: next };
        },
        { coalesceUndo: Boolean(opts?.coalesceUndo) }
      );
    },
    [commitExtra, getOrSeedPanels]
  );

  const handleRotateWallPanel = useCallback(
    (wallId: string, deltaRad = Math.PI / 2) => {
      soundFX.playEditorPop(1.08);
      commitExtra((prev) => {
        const base = getOrSeedPanels(prev);
        const next = base.map((w) =>
          w.id === wallId ? { ...w, rotationY: +(w.rotationY + deltaRad).toFixed(4) } : w
        );
        return { ...prev, wallPanels: next };
      });
    },
    [commitExtra, getOrSeedPanels]
  );

  const handlePaintWallPanel = useCallback(
    (wallId: string, swatchId: string) => {
      soundFX.playEditorPaint();
      commitExtra((prev) => ({
        ...prev,
        wallPanels: getOrSeedPanels(prev).map((w) =>
          w.id === wallId ? { ...w, wallMaterialId: swatchId } : w
        ),
      }));
    },
    [commitExtra, getOrSeedPanels]
  );

  const handleCycleWallPanelMaterial = useCallback(
    (wallId: string) => {
      const swatches = getCrossWorldMaterialsByCategory('WALL');
      if (swatches.length === 0) return;
      soundFX.playEditorPaint();
      commitExtra((prev) => {
        const base = getOrSeedPanels(prev);
        return {
          ...prev,
          wallPanels: base.map((w) => {
            if (w.id !== wallId) return w;
            const curId = w.wallMaterialId ?? prev.activeMaterials?.wall;
            const idx = swatches.findIndex((s) => s.id === curId);
            const next = swatches[(idx + 1) % swatches.length];
            return { ...w, wallMaterialId: next.id };
          }),
        };
      });
    },
    [commitExtra, getOrSeedPanels]
  );

  const handleCloneWallPanel = useCallback(
    (wallId: string): RoomWallPanel | null => {
      const existing = getOrSeedPanels(extraRef.current).find((w) => w.id === wallId);
      if (!existing) return null;
      soundFX.playEditorPop(1.1);
      const clone: RoomWallPanel = {
        ...existing,
        id: `wall_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        x: existing.x + 56,
        y: existing.y + 56,
      };
      commitExtra((prev) => ({
        ...prev,
        wallPanels: [...getOrSeedPanels(prev), clone],
      }));
      return clone;
    },
    [extraRef, commitExtra, getOrSeedPanels]
  );

  const handleDeleteWallPanel = useCallback(
    (wallId: string) => {
      soundFX.playEditorToss();
      commitExtra((prev) => ({
        ...prev,
        wallPanels: getOrSeedPanels(prev).filter((w) => w.id !== wallId),
      }));
    },
    [commitExtra, getOrSeedPanels]
  );

  const handleUpdateWallPanel = useCallback(
    (wallId: string, patch: Partial<RoomWallPanel>, coalesceUndo = false) => {
      commitExtra(
        (prev) => ({
          ...prev,
          wallPanels: getOrSeedPanels(prev).map((w) =>
            w.id === wallId ? { ...w, ...patch } : w
          ),
        }),
        { coalesceUndo }
      );
    },
    [commitExtra, getOrSeedPanels]
  );

  const handleCarveWallOpeningAt = useCallback(
    (
      wallId: string,
      canonX: number,
      canonY: number,
      elevationY: number,
      kind: WallOpeningKind
    ): RoomWallOpening | null => {
      const base = getOrSeedPanels(extraRef.current);
      const target = base.find((w) => w.id === wallId);
      if (!target) return null;
      const opening = createWallOpeningFromHit({
        panel: target,
        canonX,
        canonY,
        elevationY,
        kind,
      });
      commitExtra((prev) => ({
        ...prev,
        wallPanels: getOrSeedPanels(prev).map((w) =>
          w.id === wallId ? { ...w, openings: [...(w.openings ?? []), opening] } : w
        ),
      }));
      return opening;
    },
    [extraRef, commitExtra, getOrSeedPanels]
  );

  const handleResizeWallOpening = useCallback(
    (
      wallId: string,
      openingId: string,
      handle: WallOpeningHandle,
      targetAlong: number,
      targetLocalY: number,
      opts?: {
        snapStep?: number;
        coalesceUndo?: boolean;
        moveOffset?: { dAlong: number; dLocalY: number };
      }
    ) => {
      commitExtra(
        (prev) => ({
          ...prev,
          wallPanels: getOrSeedPanels(prev).map((w) =>
            w.id === wallId
              ? {
                  ...w,
                  openings: transformWallOpeningByHandle(
                    w,
                    openingId,
                    handle,
                    targetAlong,
                    targetLocalY,
                    opts?.snapStep ?? 16,
                    opts?.moveOffset
                  ),
                }
              : w
          ),
        }),
        { coalesceUndo: Boolean(opts?.coalesceUndo) }
      );
    },
    [commitExtra, getOrSeedPanels]
  );

  const handleRemoveWallOpening = useCallback(
    (wallId: string, openingId: string) => {
      commitExtra((prev) => ({
        ...prev,
        wallPanels: getOrSeedPanels(prev).map((w) =>
          w.id === wallId
            ? {
                ...w,
                openings: (w.openings ?? []).filter((o) => o.id !== openingId),
              }
            : w
        ),
      }));
    },
    [commitExtra, getOrSeedPanels]
  );

  const handleCloneWallOpening = useCallback(
    (wallId: string, openingId: string): RoomWallOpening | null => {
      const panel = getOrSeedPanels(extraRef.current).find((w) => w.id === wallId);
      const src = panel?.openings?.find((op) => op.id === openingId);
      if (!panel || !src) return null;
      const halfSpan = Math.max(24, panel.length * 0.5 - src.width * 0.5 - 12);
      const shift = src.offsetAlong + src.width + 24 <= halfSpan ? src.width + 24 : -(src.width + 24);
      const nextAlong = Math.max(-halfSpan, Math.min(halfSpan, Math.round(src.offsetAlong + shift)));
      const clone: RoomWallOpening = {
        ...src,
        id: `open_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        offsetAlong: nextAlong,
        autoGenerated: false,
      };
      soundFX.playEditorPop(1.08);
      commitExtra((prev) => ({
        ...prev,
        wallPanels: getOrSeedPanels(prev).map((w) =>
          w.id === wallId ? { ...w, openings: [...(w.openings ?? []), clone] } : w
        ),
      }));
      return clone;
    },
    [extraRef, commitExtra, getOrSeedPanels]
  );

  return {
    handleAddWallPanel,
    handleUpdateWallPanel,
    handleMoveWallPanel,
    handleResizeWallPanel,
    handleRotateWallPanel,
    handlePaintWallPanel,
    handleCycleWallPanelMaterial,
    handleCloneWallPanel,
    handleDeleteWallPanel,
    handleCarveWallOpeningAt,
    handleResizeWallOpening,
    handleRemoveWallOpening,
    handleCloneWallOpening,
  };
}
