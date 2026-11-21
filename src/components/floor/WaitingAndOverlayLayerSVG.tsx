import React from 'react';
import { ChainActionType, CustomerParty, TableSlot } from '../../types/game';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
import { STYLIST_SETUP_SEC } from '../../engine/floorSimHelpers';
import { FloatingTipPopup, SmokePuffParticle } from '../../engine/floatingPopups';
import { FloatingTipPopupLayerSVG, SmokePuffLayerSVG } from '../FloatingTipPopupSVG';
import { BistroStylistSVG } from '../VoxelCustomerSVG';
import {
  ChilledDrinkSVG,
  CriticRosetteSVG,
  DessertPlateSVG,
  TapasPlateSVG,
} from '../WorldDecorSVGs';
import {
  DragState,
  DropHitTarget,
  FLOOR_COORDS,
  getWaitingClusterOffsets,
} from './floorCoords';
import {
  PatienceHeartsBarSVG,
  WaitingPartyFrontClusterSVG,
} from './FloorSharedWidgetsSVGs';

interface WaitingAndOverlayLayerSVGProps {
  displaySlots: TableSlot[];
  waitingQueue: CustomerParty[];
  waitingSlotY: readonly number[];
  dragState: DragState | null;
  hoveredHit: DropHitTarget;
  isStartingPeriod: boolean;
  showingPrevLayout: boolean;
  hoveredWaitingMember: { partyId: string; memberIdx: number } | null;
  setHoveredWaitingMember: React.Dispatch<
    React.SetStateAction<{ partyId: string; memberIdx: number } | null>
  >;
  startPartyPointerDown: (e: React.PointerEvent, party: CustomerParty) => void;
  actionChain: { type: ChainActionType | null; count: number; visibleSec: number };
  smokePuffs: SmokePuffParticle[];
  floatingPopups: FloatingTipPopup[];
  electricityOutage: boolean;
  displayedHasElectricityPanel: boolean;
  didPanelUnlock: boolean;
  stylistAvailable?: boolean;
  isStylistArmed?: boolean;
  didStylistUnlock?: boolean;
  startStylistPointerDown?: (e: React.PointerEvent) => void;
  onClickElectricityPanel?: () => void;
}

export const WaitingAndOverlayLayerSVG: React.FC<WaitingAndOverlayLayerSVGProps> = ({
  displaySlots,
  waitingQueue,
  waitingSlotY,
  dragState,
  hoveredHit,
  isStartingPeriod,
  showingPrevLayout,
  hoveredWaitingMember,
  setHoveredWaitingMember,
  startPartyPointerDown,
  actionChain,
  smokePuffs,
  floatingPopups,
  electricityOutage,
  displayedHasElectricityPanel,
  didPanelUnlock,
  stylistAvailable = false,
  isStylistArmed = false,
  didStylistUnlock = false,
  startStylistPointerDown,
  onClickElectricityPanel,
}) => {
  return (
    <>
      {/* 7. WAITING LINE PARTIES (6 Tightly Spaced Drag-Only Slots + Touch/Pointer Drag + Hover Wave) */}
      {waitingQueue.map((party, wIdx) => {
        const wy = waitingSlotY[wIdx] ?? 664;
        const isBeingDragged = dragState?.type === 'PARTY' && dragState.party.id === party.id;
        const isHoveredDrinkTarget =
          dragState?.type === 'DRINK' &&
          hoveredHit?.kind === 'WAITING' &&
          hoveredHit.party.id === party.id;
        const isAngry = party.hearts <= 1;

        const offsets = getWaitingClusterOffsets(party.customers.length);
        const hoveredIdxForParty =
          !dragState &&
          !isStartingPeriod &&
          hoveredWaitingMember?.partyId === party.id
            ? hoveredWaitingMember.memberIdx
            : null;

        return (
          <g
            key={party.id}
            transform={`translate(${FLOOR_COORDS.WAITING_X}, ${wy})`}
            opacity={isBeingDragged ? 0 : 1}
            pointerEvents={isBeingDragged ? 'none' : undefined}
            onClick={(e) => e.stopPropagation()}
            onPointerLeave={(e) => {
              if (e.pointerType !== 'touch') {
                setHoveredWaitingMember((prev) => (prev?.partyId === party.id ? null : prev));
              }
            }}
            onPointerDown={(e) => startPartyPointerDown(e, party)}
            className="cursor-grab active:cursor-grabbing"
          >
            {isHoveredDrinkTarget && (
              <ellipse
                cx="0"
                cy="20"
                rx="80"
                ry="20"
                fill="#38BDF8"
                fillOpacity="0.34"
              />
            )}

            {party.isCritic && <CriticRosetteSVG x={0} y={-56} scale={0.92} />}

            <WaitingPartyFrontClusterSVG
              party={party}
              isAngry={isAngry}
              hoveredMemberIdx={hoveredIdxForParty}
            />

            <PatienceHeartsBarSVG
              x={0}
              y={38}
              hearts={party.hearts}
              compact
              calmFreezeSec={party.calmFreezeSec ?? 0}
            />

            {/* Expanded, non-overlapping per-customer pointer hit zones */}
            {party.customers.map((cust, cIdx) => {
              const count = party.customers.length;
              const xStart =
                cIdx === 0 ? -92 : (offsets[cIdx - 1].dx + offsets[cIdx].dx) / 2;
              const xEnd =
                cIdx === count - 1 ? 92 : (offsets[cIdx].dx + offsets[cIdx + 1].dx) / 2;
              return (
                <rect
                  key={`hit-${cust.id}`}
                  x={xStart}
                  y={-56}
                  width={Math.max(12, xEnd - xStart)}
                  height={102}
                  fill="transparent"
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'touch' && !dragState && !isStartingPeriod) {
                      setHoveredWaitingMember({ partyId: party.id, memberIdx: cIdx });
                    }
                  }}
                  onPointerMove={(e) => {
                    if (e.pointerType !== 'touch' && !dragState && !isStartingPeriod) {
                      setHoveredWaitingMember((prev) =>
                        prev?.partyId === party.id && prev.memberIdx === cIdx
                          ? prev
                          : { partyId: party.id, memberIdx: cIdx }
                      );
                    }
                  }}
                />
              );
            })}
          </g>
        );
      })}

      {/* 9. TEMPORARY LINELESS 2.5D ACTION CHAIN & COMBO PAYMENT BADGE */}
      {actionChain.type && actionChain.count >= 2 && actionChain.visibleSec > 0 && (
        <g
          transform="translate(260, 108)"
          pointerEvents="none"
          style={{ opacity: Math.min(1, actionChain.visibleSec / 0.45) }}
        >
          <rect x="0" y="-18" width="166" height="44" rx="22" fill="#180D14" />
          <rect x="0" y="-22" width="166" height="44" rx="22" fill="#4B303D" />
          {actionChain.type === 'ORDER' && (
            <g transform="translate(24, 0)">
              <rect x="-7" y="-9" width="14" height="18" rx="2.5" fill="#FFFDF7" />
              <rect x="-4" y="-4" width="8" height="2" rx="1" fill="#8D4B28" />
              <rect x="-4" y="1" width="8" height="2" rx="1" fill="#8D4B28" />
            </g>
          )}
          {actionChain.type === 'SERVE' && (
            <g transform="translate(24, 3)">
              <path d="M -9 2 A 9 7.5 0 0 1 9 2 Z" fill="#34D399" />
              <circle cx="0" cy="-7" r="2" fill="#34D399" />
              <rect x="-11" y="3" width="22" height="2.4" rx="1.2" fill="#34D399" />
            </g>
          )}
          {actionChain.type === 'BUS' && (
            <g transform="translate(24, 0)">
              <rect x="-8" y="-5" width="16" height="10" rx="3" fill="#FACC15" />
              <rect x="-8" y="1" width="16" height="4" rx="1.5" fill="#16A34A" />
            </g>
          )}
          <text
            x="98"
            y="7"
            textAnchor="middle"
            fill="#FDE68A"
            fontSize="20"
            fontWeight="900"
            fontFamily="JetBrains Mono, monospace"
          >
            ×{actionChain.count} +${30 * actionChain.count}
          </text>
        </g>
      )}

      {/* BISTRO STYLIST NPC STANDING RIGHT OF BOTTOM-LEFT PLANTER NEAR DOOR (Lv. 47+, NO PATIENCE BAR) */}
      {stylistAvailable && !(dragState?.type === 'STYLIST') && (
        <BistroStylistSVG
          x={FLOOR_COORDS.STYLIST_X}
          y={FLOOR_COORDS.STYLIST_Y}
          scale={1.24}
          facing="down"
          isWaving={!isStartingPeriod}
          isHovered={isStylistArmed}
          highlightUnlock={didStylistUnlock}
          onPointerDown={startStylistPointerDown}
        />
      )}

      {/* 10. DRAGGED ITEM GHOST LAYER */}
      {dragState?.type === 'PARTY' && dragState.hoveredTableIdx === null && (
        <g transform={`translate(${dragState.svgX}, ${dragState.svgY})`} pointerEvents="none">
          <WaitingPartyFrontClusterSVG
            party={dragState.party}
            isAngry={dragState.party.hearts <= 1}
          />
        </g>
      )}
      {dragState?.type === 'DRINK' && (
        <g transform={`translate(${dragState.svgX}, ${dragState.svgY})`} pointerEvents="none">
          <ChilledDrinkSVG x={0} y={0} scale={1.35} />
        </g>
      )}
      {dragState?.type === 'DESSERT' && (
        <g transform={`translate(${dragState.svgX}, ${dragState.svgY})`} pointerEvents="none">
          <DessertPlateSVG x={0} y={0} scale={1.45} />
        </g>
      )}
      {dragState?.type === 'TAPAS' && (
        <g transform={`translate(${dragState.svgX}, ${dragState.svgY})`} pointerEvents="none">
          <TapasPlateSVG x={0} y={0} scale={1.45} />
        </g>
      )}
      {dragState?.type === 'STYLIST' && (
        <g transform={`translate(${dragState.svgX}, ${dragState.svgY})`} pointerEvents="none">
          <BistroStylistSVG x={0} y={0} scale={1.26} facing="down" isDragging />
        </g>
      )}
      {dragState?.type === 'TRAY' && (
        <g transform={`translate(${dragState.svgX}, ${dragState.svgY})`} pointerEvents="none">
          <ellipse
            cx="0"
            cy="2.5"
            rx="22"
            ry="14"
            fill={
              dragState.ticket.targetType === 'PACKAGING'
                ? '#0F766E'
                : BISTRO_COLOR_THEMES[dragState.ticket.colorId].trimHex
            }
          />
          <ellipse cx="0" cy="0" rx="22" ry="14" fill="#FFFDF7" />
          <text
            x="0"
            y="4.5"
            textAnchor="middle"
            fill="#2A1824"
            fontSize="13"
            fontWeight="800"
            fontFamily="JetBrains Mono, monospace"
          >
            {dragState.ticket.targetType === 'PACKAGING' || dragState.ticket.tableNumber === 0
              ? 'TO'
              : dragState.ticket.tableNumber}
          </text>
        </g>
      )}

      {/* 11. UNIFIED 60FPS FLOATING TIP / REWARD / ALERT POPUPS & SMOKE POOFS */}
      {!showingPrevLayout && <SmokePuffLayerSVG puffs={smokePuffs} />}
      {!showingPrevLayout &&
        displaySlots.map((slot) => {
          const setupTimerSec = slot.decorSetupTimerSec ?? 0;
          if (setupTimerSec <= 0) return null;
          const progress = Math.max(0, Math.min(1, 1 - setupTimerSec / STYLIST_SETUP_SEC));
          const ringR = 17;
          const ringCirc = 2 * Math.PI * ringR;
          return (
            <g
              key={`stylist-timer-${slot.slotIndex}`}
              transform={`translate(${slot.x}, ${slot.y - 16})`}
              pointerEvents="none"
            >
              {/* Soft Shadow Halo Behind Badge */}
              <circle cx="0" cy="2" r="21" fill="#0F0914" fillOpacity="0.45" />
              <circle cx="0" cy="0" r="20" fill="#2A1824" fillOpacity="0.94" stroke="#78350F" strokeWidth="1.6" />
              <circle cx="0" cy="0" r={ringR} fill="none" stroke="#451A03" strokeWidth="4" />
              <circle
                cx="0"
                cy="0"
                r={ringR}
                fill="none"
                stroke="#FACC15"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringCirc * (1 - progress)}
                transform="rotate(-90)"
              />
              {/* Icon-Only Decorating Emblem (Cloth + Lit Candle + Sparkle) */}
              <g transform="translate(0, 1)">
                <path
                  d="M -8 5 L 8 5 L 6 8.2 Q 0 10 -6 8.2 Z"
                  fill="#F43F5E"
                  stroke="#FDE68A"
                  strokeWidth="0.9"
                />
                <rect x="-2.4" y="-3.8" width="4.8" height="8.6" rx="1.4" fill="#FFFBEB" />
                <rect x="-2.4" y="-3.8" width="4.8" height="2.4" rx="1" fill="#FEF3C7" />
                <g className="animate-spark-flicker">
                  <path
                    d="M 0 -5.2 C -2.1 -5.2 -2.1 -9.2 0 -11.2 C 2.1 -9.2 2.1 -5.2 0 -5.2 Z"
                    fill="#F97316"
                  />
                  <circle cx="0" cy="-7.3" r="1.2" fill="#FEF9C3" />
                </g>
                <polygon
                  points="8.5,-9.5 9.3,-7.6 11.2,-7.3 9.7,-6 10.2,-4.1 8.5,-5.2 6.8,-4.1 7.3,-6 5.8,-7.3 7.7,-7.6"
                  fill="#FDE047"
                />
              </g>
            </g>
          );
        })}
      {!showingPrevLayout && <FloatingTipPopupLayerSVG popups={floatingPopups} />}

      {/* SUBTLE COOL UNPOWERED AMBIENT TINT INSIDE FLASHLIGHT BEAM */}
      {electricityOutage && (
        <rect
          x="0"
          y="0"
          width="1440"
          height="820"
          fill="#070A18"
          fillOpacity="0.18"
          pointerEvents="none"
        />
      )}

      {/* ELECTRICITY BREAKER PANEL ON BOTTOM-RIGHT WALL (Level 5+) */}
      {displayedHasElectricityPanel && (
        <g
          transform={`translate(${FLOOR_COORDS.PANEL_X}, ${FLOOR_COORDS.PANEL_Y})`}
          onClick={(e) => {
            e.stopPropagation();
            if (!isStartingPeriod) onClickElectricityPanel?.();
          }}
          className={!isStartingPeriod ? 'cursor-pointer' : ''}
        >
          <rect x="-48" y="-92" width="90" height="130" rx="14" fill="transparent" />
          {didPanelUnlock && (
            <rect
              x="-32"
              y="-56"
              width="56"
              height="76"
              rx="14"
              fill="#FDE047"
              fillOpacity="0.28"
              stroke="#FDE047"
              strokeWidth="3.2"
              pointerEvents="none"
            />
          )}
          {/* Copper Wall Conduit Pipes */}
          <rect x="-6" y="-82" width="6" height="40" rx="3" fill="#B45309" />
          <rect x="-5" y="-82" width="2.2" height="40" rx="1.1" fill="#FDE68A" fillOpacity="0.45" />
          <rect x="-6" y="6" width="6" height="28" rx="3" fill="#B45309" />

          {/* Cast-Bronze & Slate Breaker Enclosure */}
          <rect x="-25" y="-44" width="42" height="58" rx="8" fill="#1E293B" />
          <rect x="-25" y="-48" width="42" height="56" rx="8" fill="#475569" />
          <rect x="-19" y="-41" width="30" height="42" rx="5" fill="#334155" />
          {/* Side Brass Piano Hinges & Handle Latch */}
          <rect x="14" y="-36" width="4" height="10" rx="1.5" fill="#F7BA55" />
          <rect x="14" y="-16" width="4" height="10" rx="1.5" fill="#F7BA55" />
          <rect x="-23" y="-23" width="3.5" height="12" rx="1.5" fill="#FDE68A" />

          {/* Recessed Jewel Indicator Light */}
          <circle cx="-4" cy="-31" r="5.4" fill="#1E141C" />
          <circle
            cx="-4"
            cy="-31.4"
            r="4"
            fill={electricityOutage ? '#F43F5E' : '#34D399'}
          />
          <circle cx="-5.2" cy="-32.6" r="1.4" fill="#FFFDF7" fillOpacity="0.7" />

          {/* Copper Lightning Plate Emblem */}
          <path
            d="M -2 -22 L -10 -10 L -3 -10 L -6 1 L 4 -12 L -3 -12 Z"
            fill={electricityOutage ? '#FACC15' : '#94A3B8'}
          />

          {/* Animated Electrical Spark Arcs When Tripped */}
          {electricityOutage && (
            <g pointerEvents="none">
              <path
                d="M -30 -28 L -38 -20 L -31 -16 L -40 -6"
                fill="none"
                stroke="#FACC15"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-spark-flicker"
              />
              <g transform="translate(-14, -56)" className="animate-spark-flicker">
                <rect x="-15" y="-12" width="30" height="26" rx="11" fill="#991B1B" />
                <rect x="-15" y="-15" width="30" height="26" rx="11" fill="#FACC15" />
                <path
                  d="M 1 -10 L -5 -1 L 0 -1 L -2 7 L 6 -3 L 1 -3 Z"
                  fill="#991B1B"
                />
              </g>
            </g>
          )}
        </g>
      )}

      {/* Soft Ambient Vignette Overlay (Non-interactive) */}
      <rect
        x="0"
        y="0"
        width="1440"
        height="820"
        fill="url(#roomVignette)"
        pointerEvents="none"
      />
    </>
  );
};
