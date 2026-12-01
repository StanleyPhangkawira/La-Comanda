import React, { useCallback } from 'react';
import * as THREE from 'three';
import type { CustomRoomLayout } from '../../../utils/customRoomLayout';
import type { CustomRoomShape } from '../../../utils/roomCustomizationTypes';
import type { DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import {
  buildFloorTopologyContext,
  FloorTopologyContext,
} from '../../../engine/floorTopology';
import {
  pickEditorTarget3DFromNdc,
  raycastEditorSurfaceFromClient,
  raycastHorizontalPlaneFromClient,
  raycastRoomWallFromNdc,
} from '../editor/threeEditorRaycaster';
import { raycastGameplaySurfaceFromClient } from '../editor/surfaceRaycastSnap';
import type { ActiveStageHandles, World1LiveSceneSnapshot } from './stageTypes';

export interface UseStageEditorRaycastersParams {
  canvasMountRef: React.RefObject<HTMLDivElement | null>;
  allowOrbitRef: React.MutableRefObject<boolean>;
  orbitCameraRef: React.RefObject<THREE.PerspectiveCamera>;
  lockedRenderCamRef: React.RefObject<THREE.PerspectiveCamera | null>;
  handlesRef: React.MutableRefObject<ActiveStageHandles>;
  sceneSnapshotRef: React.RefObject<World1LiveSceneSnapshot | null>;
  roomSizeRef: React.MutableRefObject<DioramaRoomSize>;
  customRoomLayoutRef: React.MutableRefObject<CustomRoomLayout | null>;
  customShapeRef: React.MutableRefObject<CustomRoomShape | null>;
  cachedTopologyRef: React.MutableRefObject<{ key: string; ctx: FloorTopologyContext } | null>;
}

/**
 * 3D Room Editor picking and surface/wall/plane raycasting callbacks
 * extracted from `useWorld1ThreeStage.ts`.
 */
export function useStageEditorRaycasters({
  canvasMountRef,
  allowOrbitRef,
  orbitCameraRef,
  lockedRenderCamRef,
  handlesRef,
  sceneSnapshotRef,
  roomSizeRef,
  customRoomLayoutRef,
  customShapeRef,
  cachedTopologyRef,
}: UseStageEditorRaycastersParams) {
  const pickEditorTargetAtClient = useCallback(
    (clientX: number, clientY: number, opts?: { allowWallPanels?: boolean }) => {
      const container = canvasMountRef.current;
      const cam = allowOrbitRef.current ? orbitCameraRef.current : lockedRenderCamRef.current;
      if (!container || !cam) return null;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
      const snap = sceneSnapshotRef.current;
      return pickEditorTarget3DFromNdc({
        ndcX,
        ndcY,
        camera: cam,
        handles: handlesRef.current,
        slots: snap?.slots ?? [],
        extra: snap?.customizationExtra ?? null,
        roomSize: roomSizeRef.current,
        customLayout: customRoomLayoutRef.current,
        allowWallPanels: opts?.allowWallPanels ?? true,
      });
    },
    [
      canvasMountRef,
      allowOrbitRef,
      orbitCameraRef,
      lockedRenderCamRef,
      handlesRef,
      sceneSnapshotRef,
      roomSizeRef,
      customRoomLayoutRef,
    ]
  );

  const raycastSurfaceAtClient = useCallback(
    (clientX: number, clientY: number, snapGrid: boolean, gameplayMode = false) => {
      const container = canvasMountRef.current;
      const cam = allowOrbitRef.current ? orbitCameraRef.current : lockedRenderCamRef.current;
      if (!container || !cam) return null;
      const rect = container.getBoundingClientRect();
      const topology =
        cachedTopologyRef.current?.ctx ??
        buildFloorTopologyContext(
          roomSizeRef.current,
          sceneSnapshotRef.current?.customizationExtra ?? null,
          null,
          customShapeRef.current ?? null,
          customRoomLayoutRef.current
        );
      if (gameplayMode) {
        return raycastGameplaySurfaceFromClient({
          clientX,
          clientY,
          rect,
          camera: cam,
          topology,
        });
      }
      return raycastEditorSurfaceFromClient({
        clientX,
        clientY,
        rect,
        camera: cam,
        topology,
        snapGrid,
      });
    },
    [
      canvasMountRef,
      allowOrbitRef,
      orbitCameraRef,
      lockedRenderCamRef,
      cachedTopologyRef,
      roomSizeRef,
      sceneSnapshotRef,
      customShapeRef,
      customRoomLayoutRef,
    ]
  );

  const raycastWallAtClient = useCallback(
    (clientX: number, clientY: number) => {
      const container = canvasMountRef.current;
      const cam = allowOrbitRef.current ? orbitCameraRef.current : lockedRenderCamRef.current;
      if (!container || !cam) return null;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
      return raycastRoomWallFromNdc({
        ndcX,
        ndcY,
        camera: cam,
        roomGroup: handlesRef.current.room?.group,
      });
    },
    [canvasMountRef, allowOrbitRef, orbitCameraRef, lockedRenderCamRef, handlesRef]
  );

  const raycastPlaneAtClient = useCallback(
    (clientX: number, clientY: number, elevationY: number) => {
      const container = canvasMountRef.current;
      const cam = allowOrbitRef.current ? orbitCameraRef.current : lockedRenderCamRef.current;
      if (!container || !cam) return null;
      return raycastHorizontalPlaneFromClient({
        clientX,
        clientY,
        rect: container.getBoundingClientRect(),
        camera: cam,
        elevationY,
      });
    },
    [canvasMountRef, allowOrbitRef, orbitCameraRef, lockedRenderCamRef]
  );

  const getActiveCameraAndRect = useCallback(() => {
    const container = canvasMountRef.current;
    const cam = allowOrbitRef.current ? orbitCameraRef.current : lockedRenderCamRef.current;
    if (!container || !cam) return null;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return { camera: cam, rect };
  }, [canvasMountRef, allowOrbitRef, orbitCameraRef, lockedRenderCamRef]);

  return {
    pickEditorTargetAtClient,
    raycastSurfaceAtClient,
    raycastWallAtClient,
    raycastPlaneAtClient,
    getActiveCameraAndRect,
  };
}
