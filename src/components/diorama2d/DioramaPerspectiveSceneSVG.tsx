import React from 'react';
import {
  CustomerParty,
  SeatedCustomer,
  ServerDirection,
  TableSlot,
} from '../../types/game';
import { createInitialSeatedSlots } from '../../engine/tableProgression';
import { Diorama2DThemeSpec } from './diorama2dThemes';
import {
  DioramaRoomSize,
  getRoomBounds,
  projectFloor,
  projectQuadPoints,
} from './dioramaPerspective';
import { DioramaProjectedFloorAndCarpetsSVG } from './DioramaProjectedFloorAndCarpetsSVG';
import {
  ExtrudedCharacterWrapperSVG,
  ExtrudedDioramaTableSVG,
  ExtrudedStationPlinthSVG,
} from './DioramaExtrudedEntitiesSVG';
import { getSeatOffsetsForCapacity } from '../floor/floorCoords';
import {
  BoothChairSVG,
  PatienceHeartsBarSVG,
  ServedDishSVG,
  WaitingPartyFrontClusterSVG,
} from '../floor/FloorSharedWidgetsSVGs';
import {
  BistroStylistSVG,
  ChefWorkerSVG,
  ServerWorkerSVG,
} from '../VoxelCustomerSVG';
import { VoxelCustomerSVG } from '../VoxelCustomerSVG';
import {
  AcousticVinylStationSVG,
  BistroEntranceDoorSVG,
  ChilledDrinkSVG,
  DessertPlateSVG,
  HostLecternSVG,
  PackagingTableSVG,
  PhoneStationSVG,
  TableCandleDecorSVG,
  TapasPlateSVG,
  TapasStandSVG,
  WorldPlanterArtSVG,
} from '../WorldDecorSVGs';

export interface DioramaServerActorState {
  x: number;
  y: number;
  direction: ServerDirection;
  isMoving: boolean;
  targetX: number | null;
  targetY: number | null;
  waypoints?: Array<{ x: number; y: number }>;
}

interface DioramaPerspectiveSceneSVGProps {
  theme: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  slots: TableSlot[];
  waitingQueue: CustomerParty[];
  waitingSlotY: readonly number[];
  server: DioramaServerActorState;
  showDemoGuests: boolean;
  showAllStations: boolean;
  isFurnitureUpgraded: boolean;
  isDecorUpgraded: boolean;
  isFloorUpgraded: boolean;
  isCarpetUpgraded: boolean;
  tallWall?: boolean;
  blackoutBg?: boolean;
  onSelectWalkTarget?: (canonX: number, canonY: number) => void;
  onSelectTable?: (slot: TableSlot) => void;
}

export function getDioramaStationCoords(roomSize: DioramaRoomSize) {
  if (roomSize === 'EXPANDED') {
    return {
      waitingX: -24,
      waitingSlotY: [146, 248, 350, 452, 554, 656] as readonly number[],
      doorX: -24,
      doorY: 822,
      podiumX: -24,
      podiumY: 66,
      alcoveX: 1420,
      alcoveY: 96,
      stoveX: 1496,
      stoveY: 134,
      chefX: 1446,
      chefY: 178,
      bellX: 1346,
      bellY: 186,
      passLeftX: 1294,
      passRightX: 1398,
      passTopY: 204,
      passBotY: 616,
      passSlotCenterX: 1346,
      passSlotYs: [256, 336, 416, 496] as readonly number[],
      coolerX: 1344,
      coolerY: 668,
      dessertX: 1328,
      dessertY: 796,
      tapasX: 1444,
      tapasY: 796,
      panelX: 1540,
      panelY: 720,
      vinylX: 390,
      vinylY: 748,
      packagingX: 620,
      packagingY: 748,
      phoneX: 850,
      phoneY: 748,
      stylistX: 210,
      stylistY: 812,
      planters: [
        { pid: 'tl', x: 96, y: 54 },
        { pid: 'bl', x: 96, y: 806 },
        { pid: 'tr', x: 1218, y: 66 },
        { pid: 'br', x: 1222, y: 806 },
      ],
    };
  }

  return {
    waitingX: 114,
    waitingSlotY: [184, 280, 376, 472, 568, 664] as readonly number[],
    doorX: 106,
    doorY: 774,
    podiumX: 114,
    podiumY: 112,
    alcoveX: 1274,
    alcoveY: 128,
    stoveX: 1352,
    stoveY: 162,
    chefX: 1280,
    chefY: 196,
    bellX: 1204,
    bellY: 212,
    passLeftX: 1154,
    passRightX: 1254,
    passTopY: 228,
    passBotY: 554,
    passSlotCenterX: 1204,
    passSlotYs: [290, 358, 426, 494] as readonly number[],
    coolerX: 1204,
    coolerY: 612,
    dessertX: 1188,
    dessertY: 742,
    tapasX: 1292,
    tapasY: 742,
    panelX: 1394,
    panelY: 682,
    vinylX: 438,
    vinylY: 674,
    packagingX: 605,
    packagingY: 674,
    phoneX: 775,
    phoneY: 674,
    stylistX: 302,
    stylistY: 756,
    planters: [
      { pid: 'tl', x: 232, y: 108 },
      { pid: 'bl', x: 232, y: 756 },
      { pid: 'tr', x: 1082, y: 120 },
      { pid: 'br', x: 1090, y: 756 },
    ],
  };
}

export const DioramaPerspectiveSceneSVG: React.FC<
  DioramaPerspectiveSceneSVGProps
> = ({
  theme,
  roomSize,
  slots,
  waitingQueue,
  waitingSlotY,
  server,
  showDemoGuests,
  showAllStations,
  isFurnitureUpgraded,
  isDecorUpgraded,
  isFloorUpgraded,
  isCarpetUpgraded,
  tallWall = true,
  blackoutBg = false,
  onSelectWalkTarget,
  onSelectTable,
}) => {
  const { worldTheme } = theme;
  const coords = getDioramaStationCoords(roomSize);
  const bounds = getRoomBounds(roomSize);

  const doorPt = projectFloor(coords.doorX, coords.doorY, roomSize);
  const podiumPt = projectFloor(coords.podiumX, coords.podiumY, roomSize);
  const alcovePt = projectFloor(coords.alcoveX, coords.alcoveY, roomSize);
  const stovePt = projectFloor(coords.stoveX, coords.stoveY, roomSize);
  const chefPt = projectFloor(coords.chefX, coords.chefY, roomSize);
  const bellPt = projectFloor(coords.bellX, coords.bellY, roomSize);
  const coolerPt = projectFloor(coords.coolerX, coords.coolerY, roomSize);
  const dessertPt = projectFloor(coords.dessertX, coords.dessertY, roomSize);
  const tapasPt = projectFloor(coords.tapasX, coords.tapasY, roomSize);
  const serverPt = projectFloor(server.x, server.y, roomSize);
  const vinylPt = projectFloor(coords.vinylX, coords.vinylY, roomSize);
  const packagingPt = projectFloor(coords.packagingX, coords.packagingY, roomSize);
  const phonePt = projectFloor(coords.phoneX, coords.phoneY, roomSize);
  const stylistPt = projectFloor(coords.stylistX, coords.stylistY, roomSize);
  const panelPt = projectFloor(coords.panelX, coords.panelY, roomSize);

  const serverWalkTargetPt =
    server.isMoving && server.targetX !== null && server.targetY !== null
      ? projectFloor(server.targetX, server.targetY, roomSize)
      : null;

  type DepthItem = { sortY: number; key: string; node: React.ReactNode };
  const depthItems: DepthItem[] = [];

  // Corner Planters projected on floor with 2.5D shadow rim (hidden in blackoutBg mode)
  if (!blackoutBg) {
    coords.planters.forEach((pt) => {
      const p = projectFloor(pt.x, pt.y, roomSize);
      depthItems.push({
        key: `planter-${pt.pid}`,
        sortY: p.y + 34 * p.scale,
        node: (
          <g
            key={`planter-${pt.pid}`}
            transform={`translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)}) scale(${p.scale.toFixed(3)})`}
          >
            <ellipse cx="3" cy="24" rx="28" ry="10" fill="url(#softFloorEllipseShadow)" />
            <WorldPlanterArtSVG
              x={0}
              y={0}
              worldTheme={worldTheme}
              isDecorUpgraded={isDecorUpgraded}
            />
          </g>
        ),
      });
    });
  }

  // Dining Tables + Extruded Chairs + Extruded Seated Customers
  slots.forEach((slot, idx) => {
    const party = slot.party;
    const isSix = slot.capacity === 6;
    const isLarge = slot.capacity >= 4;
    const tw = isSix ? 152 : isLarge ? 148 : 130;
    const th = isSix ? 136 : isLarge ? 116 : 76;
    const frontDepth = 20;
    const seats = getSeatOffsetsForCapacity(slot.capacity);
    const isEmpty = slot.state === 'EMPTY';
    const isAngry = party !== null && party.hearts <= 1;
    const seatedList: Array<SeatedCustomer | null> = party
      ? party.seatedSlots ?? createInitialSeatedSlots(party.customers, slot.capacity)
      : [];
    const eatProgress =
      party?.phase === 'EATING'
        ? Math.min(
            1,
            Math.max(
              0,
              1 - party.phaseTimerSec / Math.max(0.1, party.phaseTotalSec ?? 6.75)
            )
          )
        : 0;

    const p = projectFloor(slot.x, slot.y, roomSize);
    depthItems.push({
      key: `table-${slot.slotIndex}`,
      sortY: p.y + (isSix ? 64 : isLarge ? 56 : 36) * p.scale,
      node: (
        <g
          key={`table-${slot.slotIndex}`}
          transform={`translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)}) scale(${p.scale.toFixed(3)})`}
          className={onSelectTable || onSelectWalkTarget ? 'cursor-pointer' : undefined}
          onClick={(e) => {
            if (!onSelectTable && !onSelectWalkTarget) return;
            e.stopPropagation();
            if (onSelectTable) {
              onSelectTable(slot);
            } else if (onSelectWalkTarget) {
              const aisleX = slot.x > bounds.centerX ? slot.x - 135 : slot.x + 135;
              onSelectWalkTarget(aisleX, slot.y + 18);
            }
          }}
        >
          {seats.map((seat, sIdx) => {
            const customer = seatedList[sIdx];
            return (
              <g key={`seat-${sIdx}`}>
                {/* Extra 2.5D plinth shadow pad beneath chair */}
                {!blackoutBg && (
                  <ellipse
                    cx={seat.x + (seat.side === 'left' ? -2 : 2)}
                    cy={seat.y + 16}
                    rx="24"
                    ry="9"
                    fill="url(#softFloorEllipseShadow)"
                  />
                )}
                <BoothChairSVG
                  x={seat.x}
                  y={seat.y}
                  side={seat.side}
                  seatColor={slot.seatColors[sIdx] ?? null}
                  seatStreak={slot.seatStreaks?.[sIdx] ?? 0}
                  worldTheme={worldTheme}
                  isFurnitureUpgraded={isFurnitureUpgraded}
                />
                {customer && party && (
                  <ExtrudedCharacterWrapperSVG
                    projectedX={p.x + seat.x * p.scale}
                    shadowRadiusX={18}
                    shadowY={seat.y + 12}
                    blackoutBg={blackoutBg}
                  >
                    <VoxelCustomerSVG
                      x={seat.x + (seat.side === 'left' ? 2 : -2)}
                      y={seat.y - 8}
                      variant={customer.avatarVariant}
                      archetype={party.archetype}
                      genderHint={customer.genderHint}
                      facing={seat.facing}
                      served={party.orderStatus === 'SERVED' || party.phase === 'EATING'}
                      isCurrentTarget={false}
                      seatIndex={sIdx + idx * 6}
                      scaleMult={isSix ? 1.14 : 1.22}
                      isAngry={isAngry}
                      isHappy={false}
                      colorId={customer.colorId}
                      phase={party.phase}
                    />
                  </ExtrudedCharacterWrapperSVG>
                )}
              </g>
            );
          })}

          <ExtrudedDioramaTableSVG
            worldTheme={worldTheme}
            tw={tw}
            th={th}
            frontDepth={frontDepth}
            projectedX={p.x}
            isFurnitureUpgraded={isFurnitureUpgraded}
            blackoutBg={blackoutBg}
          />

          {isEmpty && !slot.isDecorated && (
            <g opacity="0.95">
              <rect
                x="-11"
                y={-th / 2 + 14}
                width="22"
                height={th - 28}
                rx="4"
                fill={worldTheme.runnerColor}
                opacity="0.72"
              />
              <circle cx="0" cy="2" r="7.5" fill={worldTheme.potDark} />
              <circle cx="0" cy="0" r="7.5" fill={worldTheme.potRim} />
              <circle cx="-3" cy="-3" r="3.4" fill={worldTheme.berryA} />
              <circle cx="3" cy="0.5" r="2.8" fill={worldTheme.berryB} />
              <circle cx="-1" cy="2.5" r="2.2" fill="#FFFDF7" />
            </g>
          )}

          <TableCandleDecorSVG
            x={0}
            y={0}
            tw={tw}
            th={th}
            frontDepth={frontDepth}
            isDirty={false}
            isDecorated={Boolean(slot.isDecorated)}
            setupTimerSec={0}
            worldNumber={worldTheme.worldNumber}
            isFurnitureUpgraded={isFurnitureUpgraded}
          />

          {party?.phase === 'EATING' &&
            seatedList.map((cust, sIdx) => {
              const seat = seats[sIdx];
              if (!cust || !seat) return null;
              return (
                <ServedDishSVG
                  key={cust.id}
                  x={seat.dishX}
                  y={seat.dishY}
                  dishSeed={cust.avatarVariant + sIdx}
                  eatProgress={eatProgress}
                />
              );
            })}

          {party?.phase === 'READY_TO_ORDER' &&
            party.orderStatus === 'WAITING_ORDER' && (
              <g transform="translate(0, -8)">
                <g className="animate-float-bubble">
                  <rect x="-26" y="-14" width="52" height="32" rx="14" fill="#D5C3A6" />
                  <path d="M -6 16 L 0 23 L 6 16 Z" fill="#D5C3A6" />
                  <rect x="-26" y="-17" width="52" height="32" rx="14" fill="#FFFDF7" />
                  <path d="M -6 14 L 0 21 L 6 14 Z" fill="#FFFDF7" />
                  <path d="M -9 2 A 9 7.5 0 0 1 9 2 Z" fill="#2E856E" />
                  <circle cx="0" cy="-7" r="2.2" fill="#2E856E" />
                  <rect x="-11" y="3" width="22" height="2.6" rx="1.3" fill="#2E856E" />
                </g>
              </g>
            )}

          {party?.wantsTapas && !party.tapasServed && (
            <g transform="translate(29, -8)">
              <g className="animate-float-bubble">
                <rect x="-26" y="-14" width="52" height="32" rx="14" fill="#9A3412" />
                <path d="M -6 16 L 0 23 L 6 16 Z" fill="#9A3412" />
                <rect x="-26" y="-17" width="52" height="32" rx="14" fill="#FFF7ED" />
                <path d="M -6 14 L 0 21 L 6 14 Z" fill="#FFF7ED" />
                <TapasPlateSVG x={0} y={-2} scale={0.95} />
              </g>
            </g>
          )}

          {party && (
            <PatienceHeartsBarSVG
              x={0}
              y={th / 2 + frontDepth + 16}
              hearts={party.hearts}
              calmFreezeSec={party.calmFreezeSec ?? 0}
            />
          )}
        </g>
      ),
    });
  });

  // Server Worker (2.5D extruded & depth-sorted with tables!)
  depthItems.push({
    key: 'server-worker',
    sortY: serverPt.y + 24 * serverPt.scale,
    node: (
      <g
        key="server-worker"
        transform={`translate(${serverPt.x.toFixed(1)}, ${serverPt.y.toFixed(1)}) scale(${serverPt.scale.toFixed(3)})`}
      >
        <ExtrudedCharacterWrapperSVG
          projectedX={serverPt.x}
          shadowRadiusX={28}
          shadowY={32}
          blackoutBg={blackoutBg}
        >
          <ServerWorkerSVG
            x={0}
            y={0}
            direction={server.direction}
            isMoving={server.isMoving}
            heldTrays={[]}
            isTakingPhoto={false}
            isCleaning={false}
          />
        </ExtrudedCharacterWrapperSVG>
      </g>
    ),
  });

  // Front Floor Stations with 2.5D Extruded Plinths (Vinyl, Packaging, Phone)
  if (showAllStations) {
    depthItems.push({
      key: 'vinyl-station',
      sortY: vinylPt.y + 26 * vinylPt.scale,
      node: (
        <g
          key="vinyl-station"
          transform={`translate(${vinylPt.x.toFixed(1)}, ${vinylPt.y.toFixed(1)}) scale(${vinylPt.scale.toFixed(3)})`}
          className={onSelectWalkTarget ? 'cursor-pointer' : undefined}
          onClick={(e) => {
            if (!onSelectWalkTarget) return;
            e.stopPropagation();
            onSelectWalkTarget(coords.vinylX, coords.vinylY - 56);
          }}
        >
          <ExtrudedStationPlinthSVG
            width={68}
            height={52}
            rx={14}
            projectedX={vinylPt.x}
            sideColor={worldTheme.tableSide}
            offsetY={8}
            blackoutBg={blackoutBg}
          >
            <AcousticVinylStationSVG
              x={0}
              y={0}
              worldTheme={worldTheme}
              usesRemaining={2}
              maxUses={2}
              activeSec={0}
              cooldownSec={0}
              cooldownTotalSec={30}
            />
          </ExtrudedStationPlinthSVG>
        </g>
      ),
    });

    depthItems.push({
      key: 'packaging-station',
      sortY: packagingPt.y + 26 * packagingPt.scale,
      node: (
        <g
          key="packaging-station"
          transform={`translate(${packagingPt.x.toFixed(1)}, ${packagingPt.y.toFixed(1)}) scale(${packagingPt.scale.toFixed(3)})`}
          className={onSelectWalkTarget ? 'cursor-pointer' : undefined}
          onClick={(e) => {
            if (!onSelectWalkTarget) return;
            e.stopPropagation();
            onSelectWalkTarget(coords.packagingX, coords.packagingY - 56);
          }}
        >
          <ExtrudedStationPlinthSVG
            width={78}
            height={52}
            rx={14}
            projectedX={packagingPt.x}
            sideColor={worldTheme.tableSide}
            offsetY={8}
            blackoutBg={blackoutBg}
          >
            <PackagingTableSVG
              x={0}
              y={0}
              worldTheme={worldTheme}
              packagingSlot={null}
              isValidTarget={false}
              isHoveredTarget={false}
            />
          </ExtrudedStationPlinthSVG>
        </g>
      ),
    });

    depthItems.push({
      key: 'phone-station',
      sortY: phonePt.y + 26 * phonePt.scale,
      node: (
        <g
          key="phone-station"
          transform={`translate(${phonePt.x.toFixed(1)}, ${phonePt.y.toFixed(1)}) scale(${phonePt.scale.toFixed(3)})`}
          className={onSelectWalkTarget ? 'cursor-pointer' : undefined}
          onClick={(e) => {
            if (!onSelectWalkTarget) return;
            e.stopPropagation();
            onSelectWalkTarget(coords.phoneX, coords.phoneY - 56);
          }}
        >
          <ExtrudedStationPlinthSVG
            width={68}
            height={52}
            rx={14}
            projectedX={phonePt.x}
            sideColor={worldTheme.tableSide}
            offsetY={8}
            blackoutBg={blackoutBg}
          >
            <PhoneStationSVG x={0} y={0} worldTheme={worldTheme} stage={null} />
          </ExtrudedStationPlinthSVG>
        </g>
      ),
    });
  }

  depthItems.sort((a, b) => a.sortY - b.sortY);

  return (
    <g>
      {/* 1. PROJECTED UNIFIED FLOOR, PER-WORLD TILEWORK & CUSTOM CARPETS */}
      <DioramaProjectedFloorAndCarpetsSVG
        theme={theme}
        roomSize={roomSize}
        waitingSlotY={waitingSlotY}
        isFloorUpgraded={isFloorUpgraded}
        isCarpetUpgraded={isCarpetUpgraded}
        tallWall={tallWall}
        blackoutBg={blackoutBg}
      />

      {/* Server Tap-to-Walk Floor Indicator Ring */}
      {serverWalkTargetPt && (
        <g
          transform={`translate(${serverWalkTargetPt.x.toFixed(1)}, ${serverWalkTargetPt.y.toFixed(1)}) scale(${serverWalkTargetPt.scale.toFixed(3)})`}
          pointerEvents="none"
        >
          <ellipse
            cx="0"
            cy="8"
            rx="24"
            ry="11"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="3"
            strokeDasharray="6 4"
          />
          <circle cx="0" cy="8" r="5" fill="#38BDF8" fillOpacity="0.65" />
        </g>
      )}

      {/* 2. ENTRANCE DOOR & EXTRUDED HOST LECTERN */}
      {!blackoutBg && (
        <g
          transform={`translate(${doorPt.x.toFixed(1)}, ${doorPt.y.toFixed(1)}) scale(${doorPt.scale.toFixed(3)}) translate(-106, -774)`}
        >
          <BistroEntranceDoorSVG worldTheme={worldTheme} hasMoreCustomers={showDemoGuests} />
        </g>
      )}

      {showAllStations && (
        <g
          transform={`translate(${podiumPt.x.toFixed(1)}, ${podiumPt.y.toFixed(1)}) scale(${podiumPt.scale.toFixed(3)})`}
          className={onSelectWalkTarget ? 'cursor-pointer' : undefined}
          onClick={(e) => {
            if (!onSelectWalkTarget) return;
            e.stopPropagation();
            onSelectWalkTarget(coords.podiumX + 95, coords.podiumY + 12);
          }}
        >
          <ExtrudedStationPlinthSVG
            width={58}
            height={44}
            rx={12}
            projectedX={podiumPt.x}
            sideColor={worldTheme.chairLeg}
            offsetY={7}
            blackoutBg={blackoutBg}
          >
            <HostLecternSVG
              x={0}
              y={0}
              worldTheme={worldTheme}
              hasPodium={true}
              podiumReady={true}
              podiumCooldownProgress={100}
              podiumActiveSec={0}
            />
          </ExtrudedStationPlinthSVG>
        </g>
      )}

      {/* 3. KITCHEN ALCOVE, STOVE, EXTRUDED PASS COUNTER & STATIONS */}
      <g>
        <g
          transform={`translate(${alcovePt.x.toFixed(1)}, ${alcovePt.y.toFixed(1)}) scale(${alcovePt.scale.toFixed(3)})`}
        >
          {!blackoutBg && (
            <rect x="-106" y="-36" width="212" height="86" rx="16" fill="url(#tealCastShadowGrad)" />
          )}
          <rect x="-112" y="-44" width="224" height="86" rx="16" fill={worldTheme.alcoveOuter} />
          <rect x="-104" y="-36" width="208" height="66" rx="12" fill={worldTheme.alcoveInner} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect
              key={i}
              x={-100 + i * 33}
              y="-36"
              width="33"
              height="14"
              rx="4"
              fill={i % 2 === 0 ? worldTheme.awningA : worldTheme.awningB}
            />
          ))}
        </g>

        <g
          transform={`translate(${stovePt.x.toFixed(1)}, ${stovePt.y.toFixed(1)}) scale(${stovePt.scale.toFixed(3)})`}
        >
          {!blackoutBg && (
            <rect x="-32" y="-24" width="64" height="58" rx="12" fill="url(#tealCastShadowGrad)" />
          )}
          <rect x="-32" y="-24" width="62" height="54" rx="12" fill="#1E141C" />
          <rect x="-32" y="-30" width="62" height="46" rx="12" fill="#33202D" />
          <circle cx="0" cy="-8" r="20" fill="#1E141C" />
          <circle cx="0" cy="-8" r="14.5" fill="none" stroke="#4B3646" strokeWidth="2" />
          <rect x="-25" y="-10.2" width="13" height="4.4" rx="2" fill="#9E512B" />
          <circle cx="0" cy="-6" r="13" fill="#1E293B" />
          <circle cx="0" cy="-8.5" r="13" fill="#475569" />
          <circle cx="0" cy="-8.5" r="9.6" fill="#334155" />
        </g>

        {/* Extruded 2.5D Trapezoidal Pass Counter */}
        <g
          className={onSelectWalkTarget ? 'cursor-pointer' : undefined}
          onClick={(e) => {
            if (!onSelectWalkTarget) return;
            e.stopPropagation();
            onSelectWalkTarget(
              coords.passLeftX - 42,
              (coords.passTopY + coords.passBotY) * 0.5
            );
          }}
        >
          {!blackoutBg && (
            <polygon
              points={projectQuadPoints(
                [
                  [coords.passLeftX + 10, coords.passTopY + 12],
                  [coords.passRightX + 14, coords.passTopY + 12],
                  [coords.passRightX + 14, coords.passBotY + 24],
                  [coords.passLeftX + 10, coords.passBotY + 24],
                ],
                roomSize
              )}
              fill="url(#tealCastShadowGrad)"
            />
          )}
          {/* Deep Front & Side Counter Chassis */}
          <polygon
            points={projectQuadPoints(
              [
                [coords.passLeftX - 6, coords.passTopY + 8],
                [coords.passRightX, coords.passTopY + 8],
                [coords.passRightX, coords.passBotY + 18],
                [coords.passLeftX - 6, coords.passBotY + 18],
              ],
              roomSize
            )}
            fill={worldTheme.passShadow}
          />
          <polygon
            points={projectQuadPoints(
              [
                [coords.passLeftX, coords.passTopY],
                [coords.passRightX, coords.passTopY],
                [coords.passRightX, coords.passBotY],
                [coords.passLeftX, coords.passBotY],
              ],
              roomSize
            )}
            fill={worldTheme.passOuter}
          />
          <polygon
            points={projectQuadPoints(
              [
                [coords.passLeftX + 6, coords.passTopY + 8],
                [coords.passRightX - 6, coords.passTopY + 8],
                [coords.passRightX - 6, coords.passBotY - 8],
                [coords.passLeftX + 6, coords.passBotY - 8],
              ],
              roomSize
            )}
            fill={worldTheme.passInner}
          />
          <polygon
            points={projectQuadPoints(
              [
                [coords.passLeftX + 14, coords.passTopY + 14],
                [coords.passRightX - 14, coords.passTopY + 14],
                [coords.passRightX - 14, coords.passTopY + 22],
                [coords.passLeftX + 14, coords.passTopY + 22],
              ],
              roomSize
            )}
            fill={worldTheme.passAccent}
          />
        </g>

        <g
          transform={`translate(${bellPt.x.toFixed(1)}, ${bellPt.y.toFixed(1)}) scale(${(bellPt.scale * 1.12).toFixed(3)})`}
        >
          <ellipse cx="0" cy="4" rx="14" ry="5.5" fill="#8D4B28" />
          <path d="M -11 2 C -11 -9 11 -9 11 2 Z" fill="#F7BA55" />
          <circle cx="0" cy="-7" r="2.5" fill="#FFFDF7" />
        </g>

        {coords.passSlotYs.map((slotY, sIdx) => {
          const sp = projectFloor(coords.passSlotCenterX, slotY, roomSize);
          return (
            <g
              key={`d-pass-${sIdx}`}
              transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)}) scale(${(sp.scale * 0.92).toFixed(3)})`}
            >
              <rect x="-46" y="-26" width="92" height="59" rx="12" fill={worldTheme.passShadow} />
              <rect x="-46" y="-30" width="92" height="57" rx="12" fill={worldTheme.passOuter} />
              <rect
                x="-38"
                y="-17"
                width="76"
                height="34"
                rx="8"
                fill={worldTheme.passShadow}
                fillOpacity="0.45"
              />
            </g>
          );
        })}

        {/* Chef Worker */}
        <g
          transform={`translate(${chefPt.x.toFixed(1)}, ${chefPt.y.toFixed(1)}) scale(${chefPt.scale.toFixed(3)})`}
        >
          <ExtrudedCharacterWrapperSVG
            projectedX={chefPt.x}
            shadowRadiusX={24}
            shadowY={28}
            blackoutBg={blackoutBg}
          >
            <ChefWorkerSVG
              x={0}
              y={0}
              direction="left"
              isCooking={false}
              isWalking={false}
              carryingOrder={null}
            />
          </ExtrudedCharacterWrapperSVG>
        </g>

        {/* Extruded Drink Cooler */}
        {showAllStations && (
          <g
            transform={`translate(${coolerPt.x.toFixed(1)}, ${coolerPt.y.toFixed(1)}) scale(${coolerPt.scale.toFixed(3)})`}
            className={onSelectWalkTarget ? 'cursor-pointer' : undefined}
            onClick={(e) => {
              if (!onSelectWalkTarget) return;
              e.stopPropagation();
              onSelectWalkTarget(coords.coolerX - 75, coords.coolerY);
            }}
          >
            <ExtrudedStationPlinthSVG
              width={96}
              height={94}
              rx={18}
              projectedX={coolerPt.x}
              sideColor={worldTheme.passShadow}
              shadowColor="url(#tealCastShadowGrad)"
              offsetY={7}
              blackoutBg={blackoutBg}
            >
              <g pointerEvents="none" className="animate-station-ready">
                <ellipse cx="0" cy="4" rx="64" ry="56" fill="url(#stationGoldenOuterGrad)" />
                <ellipse cx="0" cy="2" rx="52" ry="44" fill="url(#stationGoldenGlowGrad)" />
              </g>
              <rect x="-48" y="-42" width="96" height="96" rx="18" fill={worldTheme.passShadow} />
              <rect x="-48" y="-47" width="96" height="94" rx="18" fill={worldTheme.passOuter} />
              <rect x="-40" y="-44" width="80" height="5" rx="2.5" fill="#FFFDF7" fillOpacity="0.3" />
              <rect x="-40" y="-42" width="80" height="12" rx="6" fill="#FFFDF7" />
              <rect x="-32" y="-39" width="64" height="6" rx="3" fill={worldTheme.passAccent} fillOpacity="0.55" />
              <rect x="-40" y="-26" width="80" height="44" rx="10" fill={worldTheme.alcoveOuter} />
              <rect x="-36" y="-22" width="72" height="36" rx="7" fill="#173842" />
              {[
                { bx: -24, color: '#FB7185', neck: '#FFE4E6' },
                { bx: -8, color: '#F59E0B', neck: '#FEF3C7' },
                { bx: 8, color: '#34D399', neck: '#D1FAE5' },
                { bx: 24, color: '#38BDF8', neck: '#E0F2FE' },
              ].map((b, bi) => (
                <g key={bi} transform={`translate(${b.bx}, -11)`}>
                  <rect x="-5.2" y="-5" width="10.4" height="15" rx="3.4" fill={b.color} />
                  <rect x="-2.4" y="-9.5" width="4.8" height="5" rx="1.5" fill={b.neck} />
                  <rect x="-3" y="-11" width="6" height="2" rx="1" fill="#F7BA55" />
                </g>
              ))}
              <rect x="37" y="-14" width="4" height="18" rx="2" fill="#FDE68A" />
              <rect x="-36" y="23" width="72" height="7" rx="3.5" fill="#8C6248" fillOpacity="0.65" />
              <rect x="-34.5" y="24.4" width="69" height="4.2" rx="2.1" fill="#34D399" />
              <g className="animate-drink-pulse">
                <ChilledDrinkSVG x={0} y={42} scale={1.06} />
              </g>
            </ExtrudedStationPlinthSVG>
          </g>
        )}

        {/* Extruded Dessert Stand */}
        {showAllStations && (
          <g
            transform={`translate(${dessertPt.x.toFixed(1)}, ${dessertPt.y.toFixed(1)}) scale(${dessertPt.scale.toFixed(3)})`}
            className={onSelectWalkTarget ? 'cursor-pointer' : undefined}
            onClick={(e) => {
              if (!onSelectWalkTarget) return;
              e.stopPropagation();
              onSelectWalkTarget(coords.dessertX - 72, coords.dessertY);
            }}
          >
            <ExtrudedStationPlinthSVG
              width={64}
              height={26}
              rx={10}
              projectedX={dessertPt.x}
              sideColor={worldTheme.chairLeg}
              shadowColor="url(#tealCastShadowGrad)"
              offsetY={14}
              blackoutBg={blackoutBg}
            >
              <rect x="-32" y="2" width="64" height="24" rx="10" fill={worldTheme.tableSide} />
              <rect x="-32" y="-3" width="64" height="22" rx="10" fill={worldTheme.tableTop} />
              <ellipse cx="0" cy="-4" rx="25" ry="10.5" fill="#D5C3A6" />
              <ellipse cx="0" cy="-7" rx="25" ry="10.5" fill="#FFFDF7" />
              <rect x="-4" y="-12" width="8" height="6" rx="2" fill="#D97706" />
              <ellipse cx="0" cy="-12" rx="18" ry="7.2" fill="#F7BA55" />
              <g className="animate-drink-pulse">
                <DessertPlateSVG x={0} y={-16} scale={1.12} />
              </g>
              <path d="M -18 -11 A 18 20 0 0 1 18 -11" fill="#E0F2FE" fillOpacity="0.32" />
              <circle cx="0" cy="-32" r="3.4" fill="#FACC15" />
            </ExtrudedStationPlinthSVG>
          </g>
        )}

        {/* Extruded Tapas Stand */}
        {showAllStations && (
          <g
            transform={`translate(${tapasPt.x.toFixed(1)}, ${tapasPt.y.toFixed(1)}) scale(${tapasPt.scale.toFixed(3)})`}
            className={onSelectWalkTarget ? 'cursor-pointer' : undefined}
            onClick={(e) => {
              if (!onSelectWalkTarget) return;
              e.stopPropagation();
              onSelectWalkTarget(coords.tapasX - 85, coords.tapasY);
            }}
          >
            <ExtrudedStationPlinthSVG
              width={66}
              height={30}
              rx={10}
              projectedX={tapasPt.x}
              sideColor={worldTheme.chairLeg}
              shadowColor="url(#tealCastShadowGrad)"
              offsetY={12}
              blackoutBg={blackoutBg}
            >
              <TapasStandSVG x={0} y={0} worldTheme={worldTheme} hasTapas={true} isArmed={false} />
            </ExtrudedStationPlinthSVG>
          </g>
        )}
      </g>

      {/* 4. DEPTH-SORTED PLANTERS, TABLES, GUESTS, EXTRUDED SERVER & FRONT STATIONS */}
      {depthItems.map((item) => item.node)}

      {/* 5. PROJECTED WAITING LINE PARTIES */}
      {waitingQueue.map((party, wIdx) => {
        const wy = waitingSlotY[wIdx] ?? waitingSlotY[waitingSlotY.length - 1] ?? 656;
        const wp = projectFloor(coords.waitingX, wy, roomSize);
        return (
          <g
            key={party.id}
            transform={`translate(${wp.x.toFixed(1)}, ${wp.y.toFixed(1)}) scale(${wp.scale.toFixed(3)})`}
            className={onSelectWalkTarget ? 'cursor-pointer' : undefined}
            onClick={(e) => {
              if (!onSelectWalkTarget) return;
              e.stopPropagation();
              onSelectWalkTarget(coords.waitingX + 125, wy);
            }}
          >
            <ExtrudedCharacterWrapperSVG
              projectedX={wp.x}
              shadowRadiusX={32}
              shadowY={24}
              blackoutBg={blackoutBg}
            >
              <WaitingPartyFrontClusterSVG party={party} isAngry={party.hearts <= 1} />
            </ExtrudedCharacterWrapperSVG>
            <PatienceHeartsBarSVG x={0} y={35} hearts={party.hearts} compact calmFreezeSec={0} />
          </g>
        );
      })}

      {/* 6. PROJECTED EXTRUDED STYLIST & BREAKER PANEL */}
      {showAllStations && (
        <g
          transform={`translate(${stylistPt.x.toFixed(1)}, ${stylistPt.y.toFixed(1)}) scale(${stylistPt.scale.toFixed(3)})`}
        >
          <ExtrudedCharacterWrapperSVG
            projectedX={stylistPt.x}
            shadowRadiusX={24}
            shadowY={28}
            blackoutBg={blackoutBg}
          >
            <BistroStylistSVG x={0} y={0} scale={1.24} facing="down" isWaving={true} />
          </ExtrudedCharacterWrapperSVG>
        </g>
      )}

      {showAllStations && !blackoutBg && (
        <g
          transform={`translate(${panelPt.x.toFixed(1)}, ${panelPt.y.toFixed(1)}) scale(${panelPt.scale.toFixed(3)})`}
        >
          <rect x="-6" y="-82" width="6" height="40" rx="3" fill="#B45309" />
          <rect x="-6" y="6" width="6" height="28" rx="3" fill="#B45309" />
          <rect x="-25" y="-44" width="42" height="58" rx="8" fill="#1E293B" />
          <rect x="-25" y="-48" width="42" height="56" rx="8" fill="#475569" />
          <rect x="-19" y="-41" width="30" height="42" rx="5" fill="#334155" />
          <rect x="14" y="-36" width="4" height="10" rx="1.5" fill="#F7BA55" />
          <rect x="14" y="-16" width="4" height="10" rx="1.5" fill="#F7BA55" />
          <circle cx="-4" cy="-31" r="5.4" fill="#1E141C" />
          <circle cx="-4" cy="-31.4" r="4" fill="#34D399" />
          <path d="M -2 -22 L -10 -10 L -3 -10 L -6 1 L 4 -12 L -3 -12 Z" fill="#94A3B8" />
        </g>
      )}
    </g>
  );
};
