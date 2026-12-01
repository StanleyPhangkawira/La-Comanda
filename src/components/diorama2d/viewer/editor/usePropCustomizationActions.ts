import React, { useCallback } from 'react';
import {
  PlaceablePropKind,
  RoomCustomizationExtra,
  RoomCustomProp,
} from '../../../../utils/roomCustomizationTypes';
import { ROOM_CENTER_X, ROOM_CENTER_Y } from '../../../../utils/customRoomLayout';
import { soundFX } from '../../../../utils/sound';
import type { CrossWorldPropEntry } from '../../../../utils/editor/crossWorldPropRegistry';

export type CommitCustomizationExtraFn = (
  updater: (prev: RoomCustomizationExtra) => RoomCustomizationExtra,
  opts?: {
    skipUndo?: boolean;
    coalesceUndo?: boolean;
    label?: string;
    coalesceKey?: string;
    affectedKeys?: string[];
  }
) => void;

export interface UsePropCustomizationActionsParams {
  extraRef: React.MutableRefObject<RoomCustomizationExtra>;
  commitExtra: CommitCustomizationExtraFn;
}

/**
 * Prop placement, cross-world stamping, cloning, updates, and deletion
 * extracted from `useRoomCustomizationState`.
 */
export function usePropCustomizationActions({
  extraRef,
  commitExtra,
}: UsePropCustomizationActionsParams) {
  const handleAddCustomProp = useCallback(
    (kind: PlaceablePropKind): RoomCustomProp => {
      soundFX.playEditorPop(1.06);
      const id = `prop_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const len = extraRef.current.customProps.length;
      const jitter = (len % 5) * 28 - 56;
      const prop: RoomCustomProp = {
        id,
        kind,
        x: ROOM_CENTER_X + jitter,
        y: ROOM_CENTER_Y + ((len % 3) - 1) * 44,
        rotation: 0,
        scale: 1,
      };
      commitExtra((prev) => ({
        ...prev,
        customProps: [...prev.customProps, prop],
      }));
      return prop;
    },
    [extraRef, commitExtra]
  );

  const handleAddCrossWorldPropAt = useCallback(
    (
      entry: CrossWorldPropEntry,
      x: number,
      y: number,
      rotation = 0,
      surfaceElevationY = 0
    ): RoomCustomProp => {
      soundFX.playEditorPop(1.1);
      const id = `prop_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const prop: RoomCustomProp = {
        id,
        kind: entry.baseKind,
        x: Math.round(x),
        y: Math.round(y),
        rotation,
        scale: entry.defaultScale,
        variantId: entry.id,
        tintHex: entry.accentHex,
        surfaceElevationY,
      };
      commitExtra((prev) => ({ ...prev, customProps: [...prev.customProps, prop] }));
      return prop;
    },
    [commitExtra]
  );

  const handleAddCrossWorldProp = useCallback(
    (entry: CrossWorldPropEntry, surfaceElevationY = 0): RoomCustomProp => {
      const len = extraRef.current.customProps.length;
      const jitter = (len % 5) * 28 - 56;
      return handleAddCrossWorldPropAt(
        entry,
        ROOM_CENTER_X + jitter,
        ROOM_CENTER_Y + ((len % 3) - 1) * 44,
        0,
        surfaceElevationY
      );
    },
    [extraRef, handleAddCrossWorldPropAt]
  );

  const handleCloneProp = useCallback(
    (propId: string): RoomCustomProp | null => {
      const src = extraRef.current.customProps.find((p) => p.id === propId);
      if (!src) return null;
      soundFX.playEditorPop(1.16);
      const clone: RoomCustomProp = {
        ...src,
        id: `prop_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        x: src.x + 56,
        y: src.y + 32,
      };
      commitExtra((prev) => ({ ...prev, customProps: [...prev.customProps, clone] }));
      return clone;
    },
    [extraRef, commitExtra]
  );

  const handleUpdateCustomProp = useCallback(
    (propId: string, patch: Partial<RoomCustomProp>, coalesceUndo = false) => {
      commitExtra(
        (prev) => ({
          ...prev,
          customProps: prev.customProps.map((p) => (p.id === propId ? { ...p, ...patch } : p)),
        }),
        { coalesceUndo }
      );
    },
    [commitExtra]
  );

  const handleDeleteCustomProp = useCallback(
    (propId: string) => {
      soundFX.playEditorToss();
      commitExtra((prev) => ({
        ...prev,
        customProps: prev.customProps.filter((p) => p.id !== propId),
      }));
    },
    [commitExtra]
  );

  return {
    handleAddCustomProp,
    handleAddCrossWorldProp,
    handleAddCrossWorldPropAt,
    handleCloneProp,
    handleUpdateCustomProp,
    handleDeleteCustomProp,
  };
}
