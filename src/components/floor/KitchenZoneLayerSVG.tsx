import React from 'react';
import { ChefWorkerState, CookingTicket } from '../../types/game';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
import { WorldThemePalette } from '../../data/worldThemes';
import { ChefWorkerSVG } from '../VoxelCustomerSVG';
import { ChilledDrinkSVG, DessertPlateSVG, TapasStandSVG } from '../WorldDecorSVGs';
import {
  DragState,
  FLOOR_COORDS,
  KITCHEN_FLOOR_TILES,
  PASS_SLOT_Y,
} from './floorCoords';

interface KitchenZoneLayerSVGProps {
  worldTheme: WorldThemePalette;
  chef: ChefWorkerState;
  passSlots: Array<CookingTicket | null>;
  selectedTrayId: string | null;
  dragState: DragState | null;
  electricityOutage: boolean;
  isStartingPeriod: boolean;
  isChefCooking: boolean;
  isChefWalking: boolean;
  hasDrinkCooler: boolean;
  isDrinkArmed: boolean;
  coolerReady: boolean;
  coolerCooldownProgress: number;
  hasDessertStand: boolean;
  isDessertArmed: boolean;
  hasTapasStand?: boolean;
  isTapasArmed?: boolean;
  didTapasUnlock?: boolean;
  onClickPassSlot?: (passSlotIndex: number) => void;
  onClickCoolerStation?: () => void;
  startTrayPointerDown: (e: React.PointerEvent, ticket: CookingTicket) => void;
  startDrinkPointerDown: (e: React.PointerEvent) => void;
  startDessertPointerDown: (e: React.PointerEvent) => void;
  startTapasPointerDown?: (e: React.PointerEvent) => void;
}

export const KitchenZoneLayerSVG: React.FC<KitchenZoneLayerSVGProps> = ({
  worldTheme,
  chef,
  passSlots,
  selectedTrayId,
  dragState,
  electricityOutage,
  isStartingPeriod,
  isChefCooking,
  isChefWalking,
  hasDrinkCooler,
  isDrinkArmed,
  coolerReady,
  coolerCooldownProgress,
  hasDessertStand,
  isDessertArmed,
  hasTapasStand = false,
  isTapasArmed = false,
  didTapasUnlock = false,
  onClickPassSlot,
  onClickCoolerStation,
  startTrayPointerDown,
  startDrinkPointerDown,
  startDessertPointerDown,
  startTapasPointerDown,
}) => {
  return (
    <g>
      {/* Kitchen Zone Gradient Cast Shadow onto Dining Floor Seam */}
      <polygon points="1140,74 1150,74 1163,798 1152,798" fill="url(#amberCastShadowGrad)" />
      {/* Raised Kitchen Slab Border */}
      <polygon points="1142,68 1411,68 1434,802 1153,802" fill={worldTheme.kitchenBorder} />
      {/* Perspective Checkered Kitchen Tiles */}
      <g clipPath="url(#kitchenFloorClip)">
        <rect x="1136" y="70" width="304" height="740" fill={worldTheme.kitchenBg} />
        {KITCHEN_FLOOR_TILES.map((tile, tIdx) => (
          <polygon
            key={`kt-${tIdx}`}
            points={tile.points}
            fill={tile.alt ? worldTheme.kitchenTileA : worldTheme.kitchenTileB}
          />
        ))}
        {/* Smooth Top & Left Recessed Kitchen Gradient Shadow */}
        <polygon points="1148,74 1403,74 1404,98 1149,98" fill="url(#kitchenWallTopShadowGrad)" />
        <polygon points="1148,74 1167,74 1180,798 1161,798" fill="url(#kitchenLeftShadowGrad)" />
      </g>

      {/* Upper Kitchen Back Wall Alcove (Awning, Hanging Pan, Queued Order Slips) */}
      <rect x="1174" y="96" width="224" height="86" rx="16" fill="url(#tealCastShadowGrad)" />
      <rect x="1162" y="84" width="224" height="84" rx="16" fill={worldTheme.alcoveOuter} />
      <rect x="1170" y="92" width="208" height="68" rx="12" fill={worldTheme.alcoveInner} />
      <g transform="translate(1194, 128) scale(1.08)">
        <rect x="-2" y="-14" width="4" height="12" rx="2" fill="#C97544" />
        <circle cx="0" cy="4.5" r="8.5" fill="#9E472D" />
        <circle cx="0" cy="3" r="8.5" fill="#E07A5F" />
        <circle cx="0" cy="3" r="4.5" fill="#C97544" />
        <rect x="13.8" y="-13" width="2.4" height="18" rx="1.2" fill="#CBD5E1" />
        <circle cx="15" cy="7" r="3.6" fill="#94A3B8" />
      </g>

      {/* Queued Order Ticket Wire + Slips */}
      <rect x="1228" y="114" width="90" height="3.2" rx="1.6" fill="#94A3B8" />
      {chef.orderQueue.slice(0, 4).map((qTicket, qIdx) => {
        const qTheme = BISTRO_COLOR_THEMES[qTicket.colorId];
        return (
          <g key={qTicket.id} transform={`translate(${1238 + qIdx * 20}, 125)`}>
            <rect x="-7" y="-10" width="14" height="20" rx="2.5" fill="#FFFDF7" />
            <rect x="-7" y="-10" width="14" height="4.5" rx="2" fill={qTheme.clothHex} />
            <rect x="-4" y="-2" width="8" height="2" rx="1" fill="#CBD5E1" />
            <rect x="-4" y="2.5" width="6" height="2" rx="1" fill="#CBD5E1" />
          </g>
        );
      })}

      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect
          key={i}
          x={1174 + i * 33}
          y="91"
          width="33"
          height="14"
          rx="4"
          fill={i % 2 === 0 ? worldTheme.awningA : worldTheme.awningB}
        />
      ))}

      {/* Stationary Stove Range & Sizzling Skillet on Top-Right Kitchen Counter */}
      <g transform="translate(1352, 162)">
        <rect x="-32" y="-24" width="64" height="54" rx="12" fill="url(#tealCastShadowGrad)" />
        <rect x="-32" y="-26" width="62" height="50" rx="12" fill="#1E141C" />
        <rect x="-32" y="-30" width="62" height="46" rx="12" fill="#33202D" />
        <circle cx="0" cy="-8" r="20" fill="#1E141C" />
        {isChefCooking ? (
          <g className="animate-burner-glow">
            <circle cx="0" cy="-8" r="18" fill="#F97316" fillOpacity="0.45" />
            <circle cx="0" cy="-8" r="14.5" fill="none" stroke="#FB923C" strokeWidth="2.4" />
          </g>
        ) : (
          <circle cx="0" cy="-8" r="14.5" fill="none" stroke="#4B3646" strokeWidth="2" />
        )}
        <g transform="translate(0, -8)" className={isChefCooking ? 'animate-pan-sizzle' : ''}>
          <rect x="-25" y="-2.2" width="13" height="4.4" rx="2" fill="#9E512B" />
          <circle cx="0" cy="2" r="13" fill="#1E293B" />
          <circle cx="0" cy="-0.5" r="13" fill="#475569" />
          <circle cx="0" cy="-0.5" r="9.6" fill="#334155" />
          {isChefCooking && (
            <>
              <circle cx="-3" cy="-2" r="2.2" fill="#FDE047" />
              <circle cx="3.2" cy="1" r="2.2" fill="#F97316" />
              <circle cx="0.5" cy="-2.8" r="1.8" fill="#59A852" />
            </>
          )}
        </g>
        {isChefCooking && (
          <g transform="translate(0, -24)" pointerEvents="none">
            <g className="animate-steam-rise">
              <circle cx="-4" cy="0" r="3" fill="#FFFDF7" fillOpacity="0.72" />
              <circle cx="4" cy="-3" r="2.3" fill="#FFFDF7" fillOpacity="0.6" />
            </g>
          </g>
        )}
        {/* Active Cooking Progress Bar on Stove */}
        {isChefCooking && chef.activeOrder && (
          <g transform="translate(-24, 18)">
            <rect x="0" y="0" width="48" height="8" rx="4" fill="#180E14" />
            <rect
              x="1.5"
              y="1.5"
              width={Math.max(
                5,
                Math.min(
                  45,
                  ((chef.activeOrder.totalCookSec - chef.activeOrder.remainingCookSec) /
                    Math.max(0.1, chef.activeOrder.totalCookSec)) *
                    45
                )
              )}
              height="5"
              rx="2.5"
              fill="#F7BA55"
            />
          </g>
        )}
      </g>

      {/* NARROWER CHEF'S TABLE SHIFTED SLIGHTLY LEFT: 4 Fixed Pass Tray Slots (x: 1154..1254) */}
      <g
        onClick={(e) => {
          e.stopPropagation();
          if (!isStartingPeriod) onClickPassSlot?.(-1);
        }}
        className={!isStartingPeriod ? 'cursor-pointer' : ''}
      >
        <rect x="1166" y="242" width="102" height="334" rx="16" fill="url(#tealCastShadowGrad)" />
        <rect x="1154" y="232" width="100" height="330" rx="16" fill={worldTheme.passShadow} />
        <rect x="1154" y="228" width="100" height="324" rx="16" fill={worldTheme.passOuter} />
        <rect x="1160" y="236" width="88" height="308" rx="12" fill={worldTheme.passInner} />
        <rect x="1168" y="242" width="72" height="7" rx="3.5" fill={worldTheme.passAccent} />
      </g>

      {/* Lineless Brass Kitchen Bell Mounted Above Chef's Table */}
      <g transform="translate(1204, 212) scale(1.12)">
        {chef.bellGlowSec > 0 && (
          <circle cx="0" cy="-2" r="22" fill="#FEF08A" fillOpacity="0.45" />
        )}
        <ellipse cx="0" cy="4" rx="14" ry="5.5" fill="#8D4B28" />
        <path
          d="M -11 2 C -11 -9 11 -9 11 2 Z"
          fill={chef.bellGlowSec > 0 ? '#FEF08A' : '#F7BA55'}
        />
        <circle cx="0" cy="-7" r="2.5" fill="#FFFDF7" />
      </g>

      {PASS_SLOT_Y.map((slotY, sIdx) => {
        const ticket = passSlots[sIdx] || null;
        const isSelected = ticket && selectedTrayId === ticket.id;
        const isDragged =
          dragState?.type === 'TRAY' && ticket && dragState.ticket.id === ticket.id;
        const theme = ticket ? BISTRO_COLOR_THEMES[ticket.colorId] : null;
        const slotInteractive = Boolean(ticket && !isDragged && ticket.ready);

        return (
          <g
            key={`pass-slot-${sIdx}`}
            transform={`translate(1204, ${slotY + 26}) scale(0.92)`}
            onClick={(e) => {
              e.stopPropagation();
              if (!isStartingPeriod && !slotInteractive) {
                onClickPassSlot?.(sIdx);
              }
            }}
            onPointerDown={
              slotInteractive && ticket
                ? (e) => startTrayPointerDown(e, ticket)
                : undefined
            }
            className={
              slotInteractive
                ? 'cursor-grab active:cursor-grabbing'
                : !isStartingPeriod
                ? 'cursor-pointer'
                : ''
            }
          >
            <rect
              x="-46"
              y="-27"
              width="92"
              height="59"
              rx="12"
              fill={ticket ? (theme?.trimHex || '#C97544') : worldTheme.passShadow}
            />
            <rect
              x="-46"
              y="-30"
              width="92"
              height="57"
              rx="12"
              fill={
                ticket
                  ? isSelected
                    ? '#FEF3C7'
                    : '#FFFDF7'
                  : worldTheme.passOuter
              }
            />

            {ticket ? (
              <g
                opacity={isDragged ? 0 : 1}
                pointerEvents={isDragged ? 'none' : undefined}
              >
                {/* Full-slot hit box covering the entire counter slot */}
                <rect x="-46" y="-30" width="92" height="62" rx="12" fill="transparent" />
                {!isDragged && (
                  <>
                    {/* Porcelain Plate with Dish */}
                    <g transform="translate(-15, 1)">
                      <ellipse cx="2" cy="4" rx="19" ry="12.5" fill="url(#softFloorEllipseShadow)" />
                      <ellipse
                        cx="0"
                        cy="2"
                        rx="18"
                        ry="12"
                        fill={theme?.trimHex || '#8D4B28'}
                      />
                      <ellipse cx="0" cy="0" rx="18" ry="11.5" fill="#FFFDF7" />
                      <ellipse cx="0" cy="-1" rx="10" ry="6.5" fill="#E9973E" />
                      <circle cx="-3" cy="-2" r="2" fill="#D94E4E" />
                      <circle cx="3" cy="0" r="1.8" fill="#6AA84F" />
                    </g>

                    {/* Table Number / TO-GO Badge */}
                    {(() => {
                      const isToGo =
                        ticket.targetType === 'PACKAGING' || ticket.tableNumber === 0;
                      return (
                        <g transform="translate(22, -1)">
                          <circle
                            cx="0"
                            cy="2"
                            r="13"
                            fill={isToGo ? '#0F766E' : theme?.darkHex || '#1C1018'}
                          />
                          <circle
                            cx="0"
                            cy="0"
                            r="13"
                            fill={isToGo ? '#14B8A6' : theme?.clothHex || '#4B303D'}
                          />
                          <text
                            x="0"
                            y={isToGo ? '4' : '5'}
                            textAnchor="middle"
                            fill="#FFFDF7"
                            fontSize={isToGo ? '11.5' : '14.5'}
                            fontWeight="800"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {isToGo ? 'TO' : ticket.tableNumber}
                          </text>
                        </g>
                      );
                    })()}

                    {/* Compact Ready Check Pip */}
                    <g transform="translate(33, -14)">
                      <circle cx="0" cy="0" r="6.5" fill="#2E9E6B" />
                      <path
                        d="M -2.5 0 L -0.7 2 L 2.8 -2"
                        fill="none"
                        stroke="#FFFDF7"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  </>
                )}
              </g>
            ) : (
              <rect
                x="-38"
                y="-17"
                width="76"
                height="34"
                rx="8"
                fill={worldTheme.passShadow}
                fillOpacity="0.45"
              />
            )}
          </g>
        );
      })}

      {/* Visible Walking & Cooking 4-Directional Chef Worker */}
      <ChefWorkerSVG
        x={chef.x}
        y={chef.y}
        direction={chef.direction}
        isCooking={isChefCooking}
        isWalking={isChefWalking}
        carryingOrder={chef.carryingOrder}
      />

      {/* Cozy Lineless 2.5D Drink Cooler Directly Below Chef's Table OR Pastry Case */}
      {hasDrinkCooler ? (
        <g
          transform={`translate(${FLOOR_COORDS.COOLER_X}, ${FLOOR_COORDS.COOLER_Y})`}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={startDrinkPointerDown}
          className={!isStartingPeriod ? 'cursor-pointer' : ''}
        >
          {/* Soft Ambient Cast Shadow */}
          <rect x="-42" y="-36" width="98" height="100" rx="20" fill="url(#tealCastShadowGrad)" />
          {coolerReady && !(dragState?.type === 'DRINK') && !isDrinkArmed && (
            <rect
              x="-51"
              y="-50"
              width="102"
              height="100"
              rx="20"
              fill="#22D3EE"
              fillOpacity="0.12"
              stroke="#22D3EE"
              strokeWidth="2.4"
              className="animate-station-ready"
              pointerEvents="none"
            />
          )}

          {/* Warm Bistro Walnut & Cream Enamel Cabinet Body */}
          <rect
            x="-48"
            y="-42"
            width="96"
            height="96"
            rx="18"
            fill={isDrinkArmed ? '#B45309' : worldTheme.passShadow}
          />
          <rect
            x="-48"
            y="-47"
            width="96"
            height="94"
            rx="18"
            fill={isDrinkArmed ? '#F7BA55' : worldTheme.passOuter}
          />
          {/* Warm Cream Top Highlight Edge */}
          <rect x="-40" y="-44" width="80" height="5" rx="2.5" fill="#FFFDF7" fillOpacity="0.3" />

          {/* Frosted Bistro Chiller Marquee Header */}
          <rect x="-40" y="-42" width="80" height="12" rx="6" fill="#FFFDF7" />
          <rect x="-32" y="-39" width="64" height="6" rx="3" fill={worldTheme.passAccent} fillOpacity="0.55" />

          {/* Beveled Frosted Glass Beverage Window */}
          <rect x="-40" y="-26" width="80" height="44" rx="10" fill={worldTheme.alcoveOuter} />
          <rect x="-36" y="-22" width="72" height="36" rx="7" fill="#173842" />
          {/* Internal Brass Shelf */}
          <rect x="-34" y="-3" width="68" height="3" rx="1.5" fill="#FDE68A" fillOpacity="0.38" />

          {/* Crafted Artisan Glass Pitchers & Bottles Inside Cooler */}
          {[
            { bx: -24, color: '#FB7185', neck: '#FFE4E6' },
            { bx: -8, color: '#F59E0B', neck: '#FEF3C7' },
            { bx: 8, color: '#34D399', neck: '#D1FAE5' },
            { bx: 24, color: '#38BDF8', neck: '#E0F2FE' },
          ].map((b, bi) => (
            <g key={bi} transform={`translate(${b.bx}, -11)`}>
              <rect x="-5.2" y="-5" width="10.4" height="15" rx="3.4" fill={b.color} />
              <rect x="-3.4" y="-2" width="6.8" height="5" rx="1.5" fill="#FFFDF7" fillOpacity="0.72" />
              <rect x="-2.4" y="-9.5" width="4.8" height="5" rx="1.5" fill={b.neck} />
              <rect x="-3" y="-11" width="6" height="2" rx="1" fill="#F7BA55" />
              <rect x="-3.8" y="-3" width="2" height="9" rx="1" fill="#FFFFFF" fillOpacity="0.32" />
            </g>
          ))}

          {/* Diagonal Glass Glint + Brushed Brass Door Handle */}
          <polygon points="-32,-20 -16,-20 -28,12 -34,12" fill="#FFFFFF" fillOpacity="0.16" />
          <rect x="37" y="-14" width="4" height="18" rx="2" fill="#FDE68A" />

          {/* Clean Lineless Cooldown Progress Bar (NO black outline!) */}
          <rect x="-36" y="23" width="72" height="7" rx="3.5" fill="#8C6248" fillOpacity="0.65" />
          <rect
            x="-34.5"
            y="24.4"
            width={coolerReady ? 69 : Math.max(6, (coolerCooldownProgress / 100) * 69)}
            height="4.2"
            rx="2.1"
            fill={coolerReady ? '#34D399' : '#7DD3FC'}
          />

          {/* Ready Chilled Artisan Spritz Drink on Service Coaster */}
          {coolerReady && !(dragState?.type === 'DRINK') ? (
            <g className="animate-drink-pulse">
              <ChilledDrinkSVG x={0} y={42} scale={1.06} />
            </g>
          ) : (
            <g transform="translate(0, 40)" opacity="0.45">
              <ellipse cx="0" cy="4" rx="9" ry="3.2" fill="#C97544" />
              <path d="M -6.5 -5 L -5 4 Q 0 6.5 5 4 L 6.5 -5 Z" fill="#BAE6FD" fillOpacity="0.45" />
            </g>
          )}
        </g>
      ) : (
        <g
          transform={`translate(${FLOOR_COORDS.COOLER_X}, ${FLOOR_COORDS.COOLER_Y})`}
          onClick={(e) => {
            e.stopPropagation();
            if (!isStartingPeriod) onClickCoolerStation?.();
          }}
          className={!isStartingPeriod ? 'cursor-pointer' : ''}
        >
          <rect x="-40" y="-26" width="94" height="82" rx="16" fill="url(#tealCastShadowGrad)" />
          <rect x="-48" y="-34" width="96" height="74" rx="16" fill={worldTheme.passOuter} />
          <rect x="-48" y="-40" width="96" height="72" rx="16" fill={worldTheme.passInner} />
          <rect x="-36" y="-28" width="72" height="48" rx="12" fill="#E0F2FE" fillOpacity="0.58" />
          <ellipse cx="-14" cy="0" rx="12" ry="7.5" fill="#B45309" />
          <ellipse cx="-14" cy="-2.5" rx="12" ry="7" fill="#F29F3D" />
          <circle cx="15" cy="0" r="9" fill="#C97544" />
          <circle cx="15" cy="-2" r="9" fill="#FDE68A" />
          <circle cx="15" cy="-2.5" r="4.5" fill="#E11D48" />
        </g>
      )}

      {/* DESSERT STAND (Level 41+) Placed Directly Below Cooler Near Bottom-Right Plant */}
      {hasDessertStand && (
        <g
          transform={`translate(${FLOOR_COORDS.DESSERT_X}, ${FLOOR_COORDS.DESSERT_Y})`}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={startDessertPointerDown}
          className="cursor-pointer"
        >
          <ellipse cx="4" cy="22" rx="38" ry="14" fill="url(#tealCastShadowGrad)" />
          {isDessertArmed && (
            <ellipse
              cx="0"
              cy="4"
              rx="42"
              ry="26"
              fill="#F472B6"
              fillOpacity="0.28"
              className="animate-drink-pulse"
            />
          )}
          {/* Carved Patisserie Sideboard & Marble Countertop */}
          <rect x="-32" y="2" width="64" height="24" rx="10" fill={worldTheme.tableSide} />
          <rect x="-32" y="-3" width="64" height="22" rx="10" fill={worldTheme.tableTop} />
          <rect x="-26" y="3" width="52" height="10" rx="4" fill={worldTheme.clothTop} fillOpacity="0.24" />
          {/* Cream Marble Vitrine Top + Brass Cake Stand Pedestal */}
          <ellipse cx="0" cy="-4" rx="25" ry="10.5" fill="#D5C3A6" />
          <ellipse cx="0" cy="-7" rx="25" ry="10.5" fill="#FFFDF7" />
          <rect x="-4" y="-12" width="8" height="6" rx="2" fill="#D97706" />
          <ellipse cx="0" cy="-12" rx="18" ry="7.2" fill="#F7BA55" />
          {/* Dessert Tartlet on Display */}
          {!(dragState?.type === 'DESSERT') && (
            <g className="animate-drink-pulse">
              <DessertPlateSVG x={0} y={-16} scale={1.12} />
            </g>
          )}
          {/* Frosted Glass Bell-Jar Cloche & Turned Brass Finial */}
          <path
            d="M -18 -11 A 18 20 0 0 1 18 -11"
            fill="#E0F2FE"
            fillOpacity="0.32"
          />
          <path
            d="M -13 -16 A 14 14 0 0 1 -2 -28"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.72"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="0" cy="-32" r="3.4" fill="#FACC15" />
          <circle cx="-1" cy="-33" r="1.2" fill="#FFFBEB" />
        </g>
      )}

      {/* TAPAS STAND (Level 55+) Next to Dessert Stand */}
      {hasTapasStand && (
        <g
          onClick={(e) => e.stopPropagation()}
          onPointerDown={startTapasPointerDown}
          className="cursor-pointer"
        >
          <TapasStandSVG
            x={FLOOR_COORDS.TAPAS_X}
            y={FLOOR_COORDS.TAPAS_Y}
            worldTheme={worldTheme}
            hasTapas={hasTapasStand}
            isArmed={isTapasArmed}
            highlightUnlock={didTapasUnlock}
          />
        </g>
      )}
    </g>
  );
};
