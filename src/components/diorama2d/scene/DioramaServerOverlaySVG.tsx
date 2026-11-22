import React from 'react';
import { CookingTicket, TableSlot } from '../../../types/game';
import { getTableVisualDims } from '../../../engine/worldMechanics';
import {
  DIORAMA_3D_ELEVATIONS,
  DioramaRoomSize,
  ProjectedPoint,
} from '../dioramaPerspective';
import type { RoomProjectionApi } from '../perspective/RoomProjectionContext';
import { ExtrudedCharacterWrapperSVG } from '../DioramaExtrudedEntitiesSVG';
import { ServerWorkerSVG } from '../../VoxelCustomerSVG';
import { DioramaServerActorState, buildDioramaStaticGeo } from './dioramaStationCoords';

export function buildDioramaServerDepthItem(params: {
  proj: RoomProjectionApi;
  slots: TableSlot[];
  server: DioramaServerActorState;
  serverPt: ProjectedPoint;
  heldTrays: CookingTicket[];
  coords: ReturnType<typeof buildDioramaStaticGeo>['coords'];
  roomSize: DioramaRoomSize;
  hide3DProps: boolean;
  hideShadows: boolean;
  showVinyl: boolean;
  showPhone: boolean;
}): { sortY: number; key: string; node: React.ReactNode } {
  const {
    proj,
    slots,
    server,
    serverPt,
    heldTrays,
    coords,
    roomSize,
    hide3DProps,
    hideShadows,
    showVinyl,
    showPhone,
  } = params;

  let behindTableClipLocalY: number | null = null;
  if (hide3DProps) {
    for (const slot of slots) {
      const { tw, th } = getTableVisualDims(slot);
      const dx = Math.abs(server.x - slot.x);
      const dyBehind = slot.y - server.y;
      if (dx <= tw * 0.54 + 20 && dyBehind > 14 && dyBehind <= th * 0.5 + 78) {
        const tableBackEdge = proj.projectFloorAtHeight(
          slot.x,
          slot.y - th * 0.5,
          DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y,
          roomSize
        );
        const localClipY = Math.max(
          4,
          (tableBackEdge.y - serverPt.y) / Math.max(0.1, serverPt.scale) + 4
        );
        if (behindTableClipLocalY === null || localClipY < behindTableClipLocalY) {
          behindTableClipLocalY = localClipY;
        }
      }
    }

    const frontStationTables: Array<{ x: number; y: number; tw: number; th: number }> = [];
    if (showVinyl) {
      frontStationTables.push({ x: coords.vinylX, y: coords.vinylY, tw: 104, th: 44 });
    }
    if (showPhone) {
      frontStationTables.push({ x: coords.packagingX, y: coords.packagingY, tw: 122, th: 44 });
      frontStationTables.push({ x: coords.phoneX, y: coords.phoneY, tw: 104, th: 44 });
    }
    for (const st of frontStationTables) {
      const dx = Math.abs(server.x - st.x);
      const dyBehind = st.y - server.y;
      if (dx <= st.tw * 0.54 + 14 && dyBehind > 6 && dyBehind <= st.th * 0.5 + 64) {
        const stationBackEdge = proj.projectFloorAtHeight(
          st.x,
          st.y - st.th * 0.5,
          DIORAMA_3D_ELEVATIONS.STATION_TABLE_TOP_Y,
          roomSize
        );
        const localClipY = Math.max(
          6,
          (stationBackEdge.y - serverPt.y) / Math.max(0.1, serverPt.scale) + 2
        );
        if (behindTableClipLocalY === null || localClipY < behindTableClipLocalY) {
          behindTableClipLocalY = localClipY;
        }
      }
    }
  }

  return {
    key: 'server-worker',
    sortY: serverPt.y + 24 * serverPt.scale,
    node: (
      <g
        key="server-worker"
        transform={`translate(${serverPt.x.toFixed(1)}, ${serverPt.y.toFixed(1)}) scale(${serverPt.scale.toFixed(3)})`}
        pointerEvents="none"
      >
        {behindTableClipLocalY !== null && (
          <defs>
            <clipPath id="serverBehind3DTableClip">
              <rect
                x="-110"
                y="-160"
                width="220"
                height={Math.max(40, behindTableClipLocalY + 160)}
              />
            </clipPath>
          </defs>
        )}
        <g clipPath={behindTableClipLocalY !== null ? 'url(#serverBehind3DTableClip)' : undefined}>
          <ExtrudedCharacterWrapperSVG
            projectedX={serverPt.x}
            shadowRadiusX={28}
            shadowY={32}
            blackoutBg={hideShadows || behindTableClipLocalY !== null}
          >
            <ServerWorkerSVG
              x={0}
              y={0}
              direction={server.direction}
              isMoving={server.isMoving}
              heldTrays={heldTrays}
              carryingDrink={Boolean(server.carryingDrink)}
              carryingDessert={Boolean(server.carryingDessert)}
              carryingTapas={Boolean(server.carryingTapas)}
              isTakingPhoto={Boolean(server.isTakingPhoto)}
              isCleaning={Boolean(server.isCleaning)}
            />
          </ExtrudedCharacterWrapperSVG>
        </g>
      </g>
    ),
  };
}
