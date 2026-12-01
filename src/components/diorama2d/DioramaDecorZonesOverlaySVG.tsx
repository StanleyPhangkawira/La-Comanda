import React from 'react';
import { Diorama2DThemeSpec } from './diorama2dThemes';
import { DioramaRoomSize } from './dioramaPerspective';
import { useRoomProjection } from './perspective/RoomProjectionContext';
import { RoomEditorTarget } from '../../utils/customRoomLayout';
import { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import {
  computeWallItemOverlaps,
  getWorldWallItemSpecs,
} from '../diorama3d/world1DecorZoneSync';
import { DioramaWallFixturesOverlaySVG } from './editorOverlay/DioramaWallFixturesOverlaySVG';
import { RoomEditorToolMode } from './viewer/editor/editorToolTypes';

interface DioramaDecorZonesOverlaySVGProps {
  theme?: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  customShape?: CustomRoomShape | null;
  isFloorUpgraded?: boolean;
  isDecorUpgraded?: boolean;
  isExperimental?: boolean;
  editorSelection: RoomEditorTarget | null;
  editorToolMode?: RoomEditorToolMode;
}

/**
 * Purely visual warning layer for overlapping wall fixtures (`pointerEvents="none"`).
 * All floor decor zone and wall fixture picking, 3D hover cursors, and resizing run natively in 3D.
 */
export const DioramaDecorZonesOverlaySVG: React.FC<DioramaDecorZonesOverlaySVGProps> = ({
  theme,
  roomSize,
  customShape = null,
  isDecorUpgraded = false,
  isExperimental = false,
  editorToolMode = 'MOVE',
}) => {
  const proj = useRoomProjection();
  const customLayout = proj.hasProvider ? proj.env.customLayout : null;
  const wallItemsMap = customLayout?.wallItems;

  const passThroughZones =
    editorToolMode === 'TABLES' ||
    editorToolMode === 'PROPS' ||
    editorToolMode === 'BUILD';
  if (passThroughZones || !theme) return null;

  const wallSpecs = getWorldWallItemSpecs(
    theme,
    roomSize,
    customShape,
    isDecorUpgraded,
    isExperimental,
    customLayout
  );
  const overlappingWallIds = computeWallItemOverlaps(wallSpecs, wallItemsMap);
  if (overlappingWallIds.size === 0) return null;

  return (
    <DioramaWallFixturesOverlaySVG
      roomSize={roomSize}
      wallSpecs={wallSpecs}
      wallItemsMap={wallItemsMap}
      overlappingWallIds={overlappingWallIds}
    />
  );
};
