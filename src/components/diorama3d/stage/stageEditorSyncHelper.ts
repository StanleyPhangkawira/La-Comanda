import * as THREE from 'three';
import type { RoomEditorInteractionStore } from '../../../state/roomEditorInteractionStore';
import type { Active3DRoomDims } from '../world1CameraMath';
import type { World1WallPanelsHandle } from '../world1WallPanelsBuilder';
import { applyStoryXRayFadeToScene } from './stageStoryXRayHelper';
import type { ActiveStageHandles, World1LiveSceneSnapshot } from './stageTypes';

export interface StageEditorFrameSyncParams {
  snap: World1LiveSceneSnapshot;
  handles: ActiveStageHandles;
  editorStore: RoomEditorInteractionStore | null;
  wallPanelsMgr: World1WallPanelsHandle | undefined;
  latestDims: Active3DRoomDims | null;
  cam: THREE.Camera;
  domElement: HTMLCanvasElement;
  dt: number;
  elapsedSec: number;
  lastEditorActive: boolean;
}

/** Pre-stations Room Editor frame sync (ghost preview, tactile FX update, Story X-Ray fade). */
export function syncStageEditorPreFrame(params: StageEditorFrameSyncParams): void {
  const { snap, handles: h, editorStore, wallPanelsMgr, latestDims, dt, elapsedSec, lastEditorActive } = params;
  const isEditorMode = Boolean(snap.tableEditorMode);
  if (!isEditorMode && !lastEditorActive) return;

  const editorStoreState = isEditorMode ? editorStore?.getState() ?? null : null;
  const liveEditorGhost = isEditorMode ? editorStoreState?.liveGhost ?? null : null;
  const liveEditorTactileFx = isEditorMode
    ? editorStoreState?.tactileFx ?? snap.editorTactileFx ?? null
    : null;
  const liveEditorDragGuides = isEditorMode
    ? editorStore
      ? editorStore.getActiveDragGuides()
      : snap.editorDragGuides ?? null
    : null;

  if (h.ghostPreviewMgr) {
    if (liveEditorGhost && liveEditorGhost.visible) {
      h.ghostPreviewMgr.update(liveEditorGhost, elapsedSec);
    } else {
      h.ghostPreviewMgr.group.visible = false;
    }
  }

  h.tactileFxMgr?.ingestEvent(liveEditorTactileFx, elapsedSec);
  h.tactileFxMgr?.update(dt, elapsedSec, liveEditorDragGuides, latestDims);

  applyStoryXRayFadeToScene({
    active: isEditorMode,
    activeStoryElevY: editorStoreState?.activeStoryElevY ?? 0,
    storyXRayFade: Boolean(editorStoreState?.storyXRayFade),
    groups: [h.customExtrasMgr?.group, h.stairsMgr?.group, wallPanelsMgr?.group],
  });
}

/** Post-stations Room Editor frame sync (tactile transforms, shape outlines, 3D cursor arrows). */
export function syncStageEditorPostFrame(params: StageEditorFrameSyncParams): boolean {
  const { snap, handles: h, editorStore, wallPanelsMgr, cam, domElement, dt, elapsedSec, lastEditorActive } = params;
  const isEditorMode = Boolean(snap.tableEditorMode);
  if (!isEditorMode && !lastEditorActive) return lastEditorActive;

  const editorStoreState = isEditorMode ? editorStore?.getState() ?? null : null;
  const liveEditorDragGuides = isEditorMode
    ? editorStore
      ? editorStore.getActiveDragGuides()
      : snap.editorDragGuides ?? null
    : null;

  h.tactileFxMgr?.applyTargetTransforms(
    h.tablesMgr?.group,
    h.customExtrasMgr?.group,
    elapsedSec,
    liveEditorDragGuides,
    isEditorMode,
    {
      stationsGroup: h.stationsMgr?.group,
      archPropsGroup: h.archProps?.group,
      floorZonesGroup: h.floorZones?.group,
      wallPanelsGroup: wallPanelsMgr?.group,
      stairsGroup: h.stairsMgr?.group,
      fencesGroup: h.fencesMgr?.group,
    }
  );

  h.shapeOutlineMgr?.sync({
    active: isEditorMode,
    hoveredTargetKey: liveEditorDragGuides?.hoveredTargetKey ?? null,
    selectedTargetKey: liveEditorDragGuides?.selectedTargetKey ?? null,
    dt,
    elapsedSec,
    groups: {
      tablesGroup: h.tablesMgr?.group,
      extrasGroup: h.customExtrasMgr?.group,
      stationsGroup: h.stationsMgr?.group,
      archPropsGroup: h.archProps?.group,
      floorZonesGroup: h.floorZones?.group,
      wallPanelsGroup: wallPanelsMgr?.group,
      stairsGroup: h.stairsMgr?.group,
      fencesGroup: h.fencesMgr?.group,
    },
  });

  const activeCursorSpec =
    isEditorMode && !editorStoreState?.overHud
      ? editorStoreState?.cursor3D ?? editorStoreState?.hoverArrow3D ?? null
      : null;
  h.hoverArrowsMgr?.sync(activeCursorSpec, elapsedSec, cam, domElement, dt);
  return isEditorMode;
}
