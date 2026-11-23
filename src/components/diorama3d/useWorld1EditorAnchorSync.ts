import React, { useEffect, useRef } from 'react';
import { TableSlot } from '../../types/game';
import type { CustomRoomLayout, RoomEditorTarget } from '../../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../../utils/roomCustomizationTypes';
import {
  DioramaRoomSize,
  projectFloorAtHeight,
} from '../diorama2d/dioramaPerspective';
import type { RoomProjectionEnv } from '../diorama2d/perspective/RoomProjectionContext';
import { resolveEditorTargetAnchor3D } from './editor/editorDragSnapMath';

export interface UseWorld1EditorAnchorSyncParams {
  tableEditorMode: boolean;
  editorSelection: RoomEditorTarget | null;
  slots: TableSlot[];
  displaySlots: TableSlot[];
  svgRef: React.RefObject<SVGSVGElement | null>;
  roomSize: DioramaRoomSize;
  customRoomLayout: CustomRoomLayout | null;
  customizationExtra: RoomCustomizationExtra | null;
  projectionEnv: RoomProjectionEnv;
  projectionRev: number;
  roomLayoutRev: number;
  customizationRev: number;
  onEditorAnchorScreenUpdate?: (screenX: number, screenY: number) => void;
}

/**
 * Keeps the diegetic Radial Petal Menu locked to its 3D target anchor as the camera orbits.
 */
export function useWorld1EditorAnchorSync({
  tableEditorMode,
  editorSelection,
  slots,
  displaySlots,
  svgRef,
  roomSize,
  customRoomLayout,
  customizationExtra,
  projectionEnv,
  projectionRev,
  roomLayoutRev,
  customizationRev,
  onEditorAnchorScreenUpdate,
}: UseWorld1EditorAnchorSyncParams): void {
  const onAnchorUpdateRef = useRef(onEditorAnchorScreenUpdate);
  onAnchorUpdateRef.current = onEditorAnchorScreenUpdate;
  const displaySlotsRef = useRef(displaySlots);
  displaySlotsRef.current = displaySlots;
  const lastAnchorScreenRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!tableEditorMode || !editorSelection) {
      lastAnchorScreenRef.current = null;
      return;
    }
    const onAnchorUpdate = onAnchorUpdateRef.current;
    const svgEl = svgRef.current;
    if (!onAnchorUpdate || !svgEl) return;
    const anchor3D = resolveEditorTargetAnchor3D(
      editorSelection,
      displaySlotsRef.current,
      customizationExtra ?? null,
      roomSize,
      customRoomLayout ?? null
    );
    if (!anchor3D) return;
    const svgPt = projectFloorAtHeight(
      anchor3D.canonX,
      anchor3D.canonY,
      anchor3D.height,
      roomSize,
      projectionEnv
    );
    const ctm = svgEl.getScreenCTM();
    if (!ctm) return;
    const screenX = svgPt.x * ctm.a + svgPt.y * ctm.c + ctm.e;
    const screenY = svgPt.x * ctm.b + svgPt.y * ctm.d + ctm.f;
    if (!Number.isFinite(screenX) || !Number.isFinite(screenY)) return;
    const prev = lastAnchorScreenRef.current;
    if (prev && Math.abs(prev.x - screenX) < 0.5 && Math.abs(prev.y - screenY) < 0.5) {
      return;
    }
    lastAnchorScreenRef.current = { x: screenX, y: screenY };
    onAnchorUpdate(screenX, screenY);
  }, [
    tableEditorMode,
    editorSelection,
    slots,
    projectionRev,
    roomLayoutRev,
    customizationRev,
    roomSize,
    customRoomLayout,
    customizationExtra,
    projectionEnv,
    svgRef,
  ]);
}
