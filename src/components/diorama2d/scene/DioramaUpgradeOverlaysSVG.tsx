import React, { useEffect, useState } from 'react';
import { getWorldForLevel } from '../../../data/curriculum/worldScale';
import { resolveTableSurfaceElevationY } from '../../../engine/floorTopology';
import {
  getChefSpeedUpgradeCost,
  getInLevelUpgradeUnlocks,
  getPassSlotUnlockCost,
  getStationCdUpgradeCost,
  scaleUpgradeCost,
} from '../../../engine/inLevelUpgrades';
import {
  InLevelUpgradeAction,
  InLevelUpgradesState,
  TableSlot,
} from '../../../types/game';
import { DIORAMA_3D_ELEVATIONS, DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import { getDioramaStationCoords } from './dioramaStationCoords';
import {
  GreenUpgradeArrow,
  WorkstationUpgradeBubbleSVG,
  WorkstationUpgradeKind,
} from './WorkstationUpgradeBubbleSVG';

export interface DioramaUpgradeOverlaysSVGProps {
  roomSize: DioramaRoomSize;
  levelNumber: number;
  isCustomSession: boolean;
  forceAllUpgrades: boolean;
  shiftCash: number;
  slots: TableSlot[];
  upgrades: InLevelUpgradesState;
  hasDrinkCooler: boolean;
  hasPodium: boolean;
  hasVinylPlayer: boolean;
  isStartingPeriod: boolean;
  onSelectTable?: (slot: TableSlot) => void;
  onPurchaseUpgrade?: (action: InLevelUpgradeAction) => void;
}

const HangPriceTag: React.FC<{
  price: number;
  affordable: boolean;
  label?: string;
  entranceDelayMs?: number;
  onClick?: (e: React.MouseEvent) => void;
}> = ({ price, affordable, label, entranceDelayMs = 0, onClick }) => (
  <g
    className={`animate-pricetag-enter${onClick ? ' cursor-pointer' : ''}`}
    style={{ animationDelay: `${entranceDelayMs}ms` }}
    onClick={onClick}
  >
    <g className="animate-pricetag-sway">
      <path
        d="M -41 0 C -50 -6 -52 6 -41 1"
        fill="none"
        stroke="#C4A07A"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <polygon
        points="-40,-10 -29,-19 32,-19 37,-14 37,16 32,21 -29,21 -40,12"
        fill="#1E1118"
        opacity="0.34"
        transform="translate(2, 3.5)"
      />
      <polygon
        points="-40,-10 -29,-19 32,-19 37,-14 37,16 32,21 -29,21 -40,12"
        fill="#FFF8EB"
        stroke={affordable ? '#22C55E' : '#8C5230'}
        strokeWidth={affordable ? '2.6' : '2.2'}
        strokeLinejoin="round"
      />
      <polygon
        points="-35,-7.5 -27,-15 29,-15 33,-11.5 33,13.5 29,17 -27,17 -35,9.5"
        fill="none"
        stroke={affordable ? '#86EFAC' : '#D97757'}
        strokeWidth="1.2"
        opacity="0.82"
      />
      <circle cx="-29" cy="1" r="4" fill="#FFFDF7" stroke="#B91C1C" strokeWidth="1.8" />
      <circle cx="-29" cy="1" r="1.7" fill="#5E3E4D" />
      <text
        x="6"
        y="6"
        textAnchor="middle"
        fill="#2A1824"
        fontSize="14"
        fontWeight="900"
        fontFamily="JetBrains Mono, monospace"
      >
        {label ? `${label} ` : ''}{`$${price}`}
      </text>
    </g>
  </g>
);

/**
 * Interactive 3D-projected SVG layer for in-level upgrades:
 * hang-tag price tags on locked tables & pass slots, plump glowing green upgrade arrows,
 * table-bubble-styled Chef speed upgrade bubble, and station cooldown chips.
 */
export const DioramaUpgradeOverlaysSVG: React.FC<DioramaUpgradeOverlaysSVGProps> = React.memo(({
  roomSize,
  levelNumber,
  isCustomSession,
  forceAllUpgrades,
  shiftCash,
  slots,
  upgrades,
  hasDrinkCooler,
  hasPodium,
  hasVinylPlayer,
  isStartingPeriod,
  onSelectTable,
  onPurchaseUpgrade,
}) => {
  const proj = useRoomProjection();
  const [openStation, setOpenStation] = useState<WorkstationUpgradeKind | null>(null);

  useEffect(() => {
    if (!openStation) return;
    const onPointerDown = () => setOpenStation(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenStation(null);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openStation]);

  if (isStartingPeriod || !onPurchaseUpgrade) return null;

  const toggleOpen = (kind: WorkstationUpgradeKind) => {
    setOpenStation((cur) => (cur === kind ? null : kind));
  };

  const worldNumber = getWorldForLevel(levelNumber);
  const unlocks = getInLevelUpgradeUnlocks(levelNumber, isCustomSession, forceAllUpgrades);
  const coords = getDioramaStationCoords(roomSize, proj.overrides?.customLayout);
  const topo = proj.buildTopologyContext(roomSize);

  const speedCost = getChefSpeedUpgradeCost(upgrades.chefSpeedTier, worldNumber);
  const canAffordSpeed = speedCost !== null && shiftCash >= speedCost;

  const stovePt = proj.projectFloorAtHeight(
    coords.stoveX,
    coords.stoveY,
    DIORAMA_3D_ELEVATIONS.PASS_DECK_Y + 42,
    roomSize
  );

  const passNextCost = getPassSlotUnlockCost(upgrades.unlockedPassSlots, worldNumber);
  const coolerCost = hasDrinkCooler && unlocks.drinkCooler
    ? getStationCdUpgradeCost('COOLER', upgrades.coolerCdTier, worldNumber)
    : null;
  const podiumCost = hasPodium && unlocks.podium
    ? getStationCdUpgradeCost('PODIUM', upgrades.podiumCdTier, worldNumber)
    : null;
  const vinylCost = hasVinylPlayer && unlocks.vinylPlayer
    ? getStationCdUpgradeCost('VINYL', upgrades.vinylCdTier, worldNumber)
    : null;

  return (
    <g>
      {/* 1. Locked Tables (routes through waitress 2-tap confirm) & Size-Upgradeable Tables */}
      {slots.map((slot) => {
        const elevY = resolveTableSurfaceElevationY(slot, topo);
        const pt = proj.projectFloorAtHeight(
          slot.x,
          slot.y,
          elevY + DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y + 18,
          roomSize
        );
        if (slot.isLocked) {
          const price = slot.lockPrice ?? scaleUpgradeCost(225, worldNumber);
          const affordable = shiftCash >= price;
          const handleLockedTap = (e: React.MouseEvent) => {
            e.stopPropagation();
            if (onSelectTable) onSelectTable(slot);
            else onPurchaseUpgrade({ type: 'UNLOCK_TABLE', slotIndex: slot.slotIndex });
          };
          return (
            <g
              key={`upg-lock-${slot.slotIndex}`}
              transform={`translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) scale(${pt.scale.toFixed(3)})`}
              onClick={handleLockedTap}
            >
              {affordable && <GreenUpgradeArrow y={-34} scale={1.08} />}
              <HangPriceTag
                price={price}
                affordable={affordable}
                entranceDelayMs={(slot.slotIndex % 6) * 65}
                onClick={handleLockedTap}
              />
            </g>
          );
        }
        if (slot.sizeUpgradeTarget && slot.state === 'EMPTY' && unlocks.tables) {
          const price =
            slot.sizeUpgradePrice ??
            scaleUpgradeCost(slot.sizeUpgradeTarget === 4 ? 420 : 540, worldNumber);
          const affordable = shiftCash >= price;
          if (!affordable) return null;
          return (
            <g
              key={`upg-size-${slot.slotIndex}`}
              transform={`translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) scale(${pt.scale.toFixed(3)})`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onPurchaseUpgrade({ type: 'UPGRADE_TABLE_SIZE', slotIndex: slot.slotIndex });
              }}
            >
              <GreenUpgradeArrow y={-32} scale={1.05} />
              <HangPriceTag
                price={price}
                affordable={true}
                label={`${slot.sizeUpgradeTarget}p`}
                entranceDelayMs={(slot.slotIndex % 6) * 65}
              />
            </g>
          );
        }
        return null;
      })}

      {/* 2. Locked Pass Counter Slots */}
      {unlocks.passSlots &&
        upgrades.unlockedPassSlots < 4 &&
        coords.passSlotYs.map((sy, idx) => {
          if (idx < upgrades.unlockedPassSlots) return null;
          const isNextUnlock = idx === upgrades.unlockedPassSlots;
          const cost = passNextCost ?? 180;
          const affordable = isNextUnlock && shiftCash >= cost;
          const sp = proj.projectFloorAtHeight(
            coords.passSlotCenterX,
            sy,
            DIORAMA_3D_ELEVATIONS.PASS_DECK_Y + 24,
            roomSize
          );
          return (
            <g
              key={`upg-pass-${idx}`}
              transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)}) scale(${(sp.scale * 0.85).toFixed(3)})`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onPurchaseUpgrade({ type: 'UNLOCK_PASS_SLOT', passSlotIndex: idx });
              }}
            >
              {affordable && <GreenUpgradeArrow y={-30} scale={1.02} />}
              {isNextUnlock && (
                <HangPriceTag
                  price={cost}
                  affordable={affordable}
                  entranceDelayMs={idx * 70}
                />
              )}
            </g>
          );
        })}

      {/* 3. Unified Icon-First Workstation Upgrade Bubbles (open popover rendered last on top) */}
      {(() => {
        const stationBubbles: Array<{ kind: WorkstationUpgradeKind; node: React.ReactNode }> = [];
        if (unlocks.chef && speedCost !== null) {
          stationBubbles.push({
            kind: 'CHEF',
            node: (
              <WorkstationUpgradeBubbleSVG
                key="ws-upg-chef"
                kind="CHEF"
                x={stovePt.x}
                y={stovePt.y}
                scale={stovePt.scale}
                tier={upgrades.chefSpeedTier}
                maxTier={2}
                cost={speedCost}
                affordable={canAffordSpeed}
                effectLabel={upgrades.chefSpeedTier === 0 ? '+25% Speed' : '+75% Speed'}
                isOpen={openStation === 'CHEF'}
                onToggleOpen={toggleOpen}
                onPurchase={() => {
                  onPurchaseUpgrade({ type: 'CHEF_SPEED' });
                  setOpenStation(null);
                }}
              />
            ),
          });
        }
        if (coolerCost !== null) {
          const pt = proj.projectFloorAtHeight(coords.coolerX, coords.coolerY, 96, roomSize);
          stationBubbles.push({
            kind: 'COOLER',
            node: (
              <WorkstationUpgradeBubbleSVG
                key="ws-upg-cooler"
                kind="COOLER"
                x={pt.x}
                y={pt.y}
                scale={pt.scale * 0.94}
                tier={upgrades.coolerCdTier}
                maxTier={2}
                cost={coolerCost}
                affordable={shiftCash >= coolerCost}
                effectLabel={upgrades.coolerCdTier === 0 ? '-25% Cooldown' : '-45% Cooldown'}
                isOpen={openStation === 'COOLER'}
                onToggleOpen={toggleOpen}
                onPurchase={() => {
                  onPurchaseUpgrade({ type: 'UPGRADE_COOLER_CD' });
                  setOpenStation(null);
                }}
              />
            ),
          });
        }
        if (podiumCost !== null) {
          const pt = proj.projectFloorAtHeight(coords.podiumX, coords.podiumY, 96, roomSize);
          stationBubbles.push({
            kind: 'PODIUM',
            node: (
              <WorkstationUpgradeBubbleSVG
                key="ws-upg-podium"
                kind="PODIUM"
                x={pt.x}
                y={pt.y}
                scale={pt.scale * 0.94}
                tier={upgrades.podiumCdTier}
                maxTier={2}
                cost={podiumCost}
                affordable={shiftCash >= podiumCost}
                effectLabel={upgrades.podiumCdTier === 0 ? '-25% Cooldown' : '-45% Cooldown'}
                isOpen={openStation === 'PODIUM'}
                onToggleOpen={toggleOpen}
                onPurchase={() => {
                  onPurchaseUpgrade({ type: 'UPGRADE_PODIUM_CD' });
                  setOpenStation(null);
                }}
              />
            ),
          });
        }
        if (vinylCost !== null) {
          const pt = proj.projectFloorAtHeight(coords.vinylX, coords.vinylY, 92, roomSize);
          stationBubbles.push({
            kind: 'VINYL',
            node: (
              <WorkstationUpgradeBubbleSVG
                key="ws-upg-vinyl"
                kind="VINYL"
                x={pt.x}
                y={pt.y}
                scale={pt.scale * 0.94}
                tier={upgrades.vinylCdTier}
                maxTier={2}
                cost={vinylCost}
                affordable={shiftCash >= vinylCost}
                effectLabel={upgrades.vinylCdTier === 0 ? '-25% CD' : '-45% CD'}
                isOpen={openStation === 'VINYL'}
                onToggleOpen={toggleOpen}
                onPurchase={() => {
                  onPurchaseUpgrade({ type: 'UPGRADE_VINYL_CD' });
                  setOpenStation(null);
                }}
              />
            ),
          });
        }
        stationBubbles.sort((a, b) =>
          a.kind === openStation ? 1 : b.kind === openStation ? -1 : 0
        );
        return stationBubbles.map((item) => item.node);
      })()}
    </g>
  );
});
