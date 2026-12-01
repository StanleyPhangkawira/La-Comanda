import { useEffect, useRef } from 'react';
import type { RoomEditorTarget } from '../../../utils/customRoomLayout';
import type { CustomRoomShape, RoomCustomizationExtra, RoomWallPanel } from '../../../utils/roomCustomizationTypes';
import type { CustomRoomLayout } from '../../../utils/customRoomLayout';
import type { EditorTactileFxEvent, RoomEditorToolMode } from '../../diorama2d/viewer/editor/editorToolTypes';
import { DioramaRoomSize, getRoomBounds } from '../../diorama2d/dioramaPerspective';
import {
  Diorama2DThemeId,
  getDioramaThemeById,
  getDioramaThemeForWorld,
} from '../../diorama2d/diorama2dThemes';
import {
  getCocinaHoodCanonPose,
  getWallSpecCanonPose,
  isFixtureSupportedByWallPanels,
} from '../../../utils/editor/wallFixtureAttachment';
import { getWorldWallItemSpecs } from '../world1DecorZoneSync';
import { soundFX } from '../../../utils/sound';

const CLONEABLE_KINDS = new Set<RoomEditorTarget['kind']>([
  'TABLE',
  'PROP',
  'ELEVATION',
  'WALL_OPENING',
  'WALL_PANEL',
  'STAIR',
  'FENCE',
]);

const ERASEABLE_KINDS = new Set<RoomEditorTarget['kind']>([
  'TABLE',
  'PROP',
  'ELEVATION',
  'WALL_OPENING',
  'WALL_PANEL',
  'STAIR',
  'FENCE',
  'WALL_ITEM',
]);

export function isTargetEditableInTool(
  target: RoomEditorTarget,
  toolMode: RoomEditorToolMode
): boolean {
  if (toolMode === 'MOVE') return true;
  if (toolMode === 'CLONE') return CLONEABLE_KINDS.has(target.kind);
  if (toolMode === 'ERASE') return ERASEABLE_KINDS.has(target.kind);
  if (toolMode === 'PAINT') {
    if (target.kind === 'WALL_ITEM') return target.itemId.startsWith('window_3d_');
    if (target.kind === 'DECOR_ZONE') return target.decorId === 'middleCarpet';
    return (
      target.kind === 'TABLE' ||
      target.kind === 'PROP' ||
      target.kind === 'ELEVATION' ||
      target.kind === 'WALL_OPENING' ||
      target.kind === 'WALL_PANEL' ||
      target.kind === 'STAIR' ||
      target.kind === 'FENCE'
    );
  }
  return false;
}

export function resolveEditorHoverWhisperInfo(
  target: RoomEditorTarget,
  toolMode: RoomEditorToolMode,
  invalidReason: string | null,
  paintHex: string,
  extra?: RoomCustomizationExtra
): { sublabel: string | null; accentHex: string } {
  if (invalidReason) {
    return { sublabel: invalidReason, accentHex: '#FB7185' };
  }
  if (toolMode === 'MOVE') {
    return {
      sublabel: target.kind === 'ROOM_EDGE' ? 'Drag to resize room' : 'Drag · Tap for options',
      accentHex: '#FDE68A',
    };
  }
  if (!isTargetEditableInTool(target, toolMode)) {
    return { sublabel: null, accentHex: '#94A3B8' };
  }
  if (toolMode === 'PAINT') {
    return { sublabel: 'Click to customize', accentHex: paintHex };
  }
  if (toolMode === 'CLONE') {
    return { sublabel: 'Click to clone', accentHex: '#34D399' };
  }
  if (toolMode === 'ERASE') {
    const slab =
      target.kind === 'ELEVATION'
        ? extra?.floorSlabs?.find((s) => s.id === target.zoneId)
        : undefined;
    const isUpperCarve =
      slab ? slab.kind === 'UPPER' || slab.story === '2F' || slab.story === '3F' : false;
    return {
      sublabel: isUpperCarve ? 'Click to carve tile' : 'Click to remove',
      accentHex: '#FB7185',
    };
  }
  return { sublabel: null, accentHex: '#FDE68A' };
}

/**
 * Emits break-puff FX whenever a wall panel mutation causes attached fixtures or
 * the Cocina range hood to lose wall support.
 */
export function useFixtureBreakFx(params: {
  isActive: boolean;
  roomSize: DioramaRoomSize;
  worldNumber: number;
  bonusThemeId: Diorama2DThemeId | null;
  wallPanels: RoomWallPanel[] | undefined;
  roomShape: CustomRoomShape | null | undefined;
  customRoomLayout: CustomRoomLayout;
  triggerFx: (
    kind: EditorTactileFxEvent['kind'],
    canonX: number,
    canonY: number,
    elevY: number,
    colorHex: string
  ) => void;
}): void {
  const {
    isActive,
    roomSize,
    worldNumber,
    bonusThemeId,
    wallPanels,
    roomShape,
    customRoomLayout,
    triggerFx,
  } = params;
  const prevSupportedRef = useRef<Map<string, { x: number; y: number; elevationY: number }>>(
    new Map()
  );

  useEffect(() => {
    if (!isActive) {
      prevSupportedRef.current.clear();
      return;
    }
    const bounds = getRoomBounds(roomSize, customRoomLayout);
    const activeTheme = bonusThemeId
      ? getDioramaThemeById(bonusThemeId)
      : getDioramaThemeForWorld(worldNumber);
    const specs = getWorldWallItemSpecs(
      activeTheme,
      roomSize,
      roomShape ?? null,
      true,
      false,
      customRoomLayout
    );
    const nextSupported = new Map<string, { x: number; y: number; elevationY: number }>();
    for (const spec of specs) {
      const pose = getWallSpecCanonPose(spec, bounds, customRoomLayout.wallItems);
      if (wallPanels === undefined || isFixtureSupportedByWallPanels(pose, spec.halfW, spec.halfH, wallPanels)) {
        nextSupported.set(spec.id, pose);
      }
    }
    const hoodPose = getCocinaHoodCanonPose(bounds);
    if (
      wallPanels === undefined ||
      isFixtureSupportedByWallPanels(hoodPose, hoodPose.halfW, hoodPose.halfH, wallPanels)
    ) {
      nextSupported.set('cocina_range_hood', hoodPose);
    }

    if (prevSupportedRef.current.size > 0) {
      let brokeCount = 0;
      for (const [fid, prevPose] of prevSupportedRef.current.entries()) {
        if (!nextSupported.has(fid)) {
          triggerFx('TOSS', prevPose.x, prevPose.y, prevPose.elevationY, '#FCA5A5');
          brokeCount += 1;
        }
      }
      if (brokeCount > 0) {
        soundFX.playEditorToss();
      }
    }
    prevSupportedRef.current = nextSupported;
  }, [isActive, roomSize, worldNumber, bonusThemeId, wallPanels, roomShape, customRoomLayout, triggerFx]);
}
