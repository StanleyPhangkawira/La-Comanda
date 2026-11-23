import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  EyeOff,
  FlipHorizontal,
  Layers,
  Minus,
  Paintbrush,
  Plus,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { BistroColor, TableCapacity, TableSlot } from '../../../types/game';
import {
  COUNTER_BAR_MAX_SEATS,
  getBarGroupId,
  getBarSlotsInGroup,
  isCounterBarSlot,
} from '../../../engine/counterBarLogic';
import {
  countDistinctTableUnits,
  TableStretchTarget,
} from '../../../utils/editor/counterBarEditorOps';
import { RoomEditorTarget, WallSide } from '../../../utils/customRoomLayout';
import {
  RoomCustomizationExtra,
  TableSeatingStyle,
} from '../../../utils/roomCustomizationTypes';
import {
  EditorHoverWhisper,
  EditorRadialAnchor,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import { soundFX } from '../../../utils/sound';

interface PetalAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

interface EditorRadialPetalMenuProps {
  anchor: EditorRadialAnchor | null;
  hoverWhisper: EditorHoverWhisper | null;
  isTossReady: boolean;
  isOrbiting: boolean;
  slots: TableSlot[];
  extra: RoomCustomizationExtra;
  onClose: () => void;
  onUpdateCapacity: (slotIdx: number, cap: TableCapacity) => void;
  onStretchTable?: (slotIdx: number, target: TableStretchTarget) => void;
  onSetTableSeatingStyle: (slotIdx: number, style: TableSeatingStyle) => void;
  onSetSeatColor: (slotIdx: number, color: BistroColor | null) => void;
  onToggleDecorated: (slotIdx: number) => void;
  onDuplicateTable: (slotIdx: number) => void;
  onDeleteTable: (slotIdx: number) => void;
  onRotateProp: (propId: string) => void;
  onScaleProp: (propId: string, delta: number) => void;
  onNudgePropElev: (propId: string, delta: number) => void;
  onCloneProp: (propId: string) => void;
  onDeleteProp: (propId: string) => void;
  onNudgeZoneElev: (zoneId: string, delta: number) => void;
  onCycleZoneMaterial: (zoneId: string) => void;
  onToggleZoneSteps: (zoneId: string) => void;
  onToggleZoneRail: (zoneId: string) => void;
  onCloneZone: (zoneId: string) => void;
  onDeleteZone: (zoneId: string) => void;
  onFlipKitchenPass: () => void;
  onStepWaitingSpacing: (delta: number) => void;
  onHideWallItem: (itemId: string, wall: WallSide) => void;
  onResetTarget: (target: RoomEditorTarget) => void;
}

const SEAT_CYCLE: Array<BistroColor | null> = [null, 'CORAL', 'TEAL', 'GOLD', 'PLUM', 'GREEN'];
const STYLE_CYCLE: TableSeatingStyle[] = ['STANDARD'];

/**
 * Diegetic screen-space radial petal ring blooming around a tapped 3D object,
 * plus the ultra-clean cursor-following hover whisper pill.
 */
export const EditorRadialPetalMenu: React.FC<EditorRadialPetalMenuProps> = ({
  anchor,
  hoverWhisper,
  isTossReady,
  isOrbiting,
  slots,
  extra,
  onClose,
  onUpdateCapacity,
  onStretchTable,
  onSetTableSeatingStyle,
  onSetSeatColor,
  onToggleDecorated,
  onDuplicateTable,
  onDeleteTable,
  onRotateProp,
  onScaleProp,
  onNudgePropElev,
  onCloneProp,
  onDeleteProp,
  onNudgeZoneElev,
  onCycleZoneMaterial,
  onToggleZoneSteps,
  onToggleZoneRail,
  onCloneZone,
  onDeleteZone,
  onFlipKitchenPass,
  onStepWaitingSpacing,
  onHideWallItem,
  onResetTarget,
}) => {
  const actions: PetalAction[] = [];
  let title = '';

  if (anchor) {
    const t = anchor.target;
    if (t.kind === 'TABLE') {
      const slot = slots[t.slotIndex];
      if (slot) {
        const curSeatColor = slot.seatColors[0] ?? null;
        const isBar = isCounterBarSlot(slot);
        const barGid = isBar ? getBarGroupId(slot) : null;
        const barCount = barGid ? getBarSlotsInGroup(slots, barGid).length : 0;
        const canDelete = countDistinctTableUnits(slots) > 1;
        title = isBar ? `Counter Bar · ${barCount}p` : `Table #${slot.slotIndex + 1}`;
        if (isBar) {
          actions.push(
            {
              id: 'bar_minus',
              label: barCount <= 4 ? 'Normal 4p' : `${barCount - 1}p`,
              icon: <Minus className="h-3.5 w-3.5" />,
              onClick: () => {
                if (barCount <= 4) {
                  onStretchTable?.(slot.slotIndex, { variant: 'STANDARD', capacity: 4 });
                } else {
                  onStretchTable?.(slot.slotIndex, {
                    variant: 'COUNTER_BAR',
                    seats: (barCount - 1) as 4 | 5 | 6 | 7 | 8,
                  });
                }
              },
            },
            {
              id: 'bar_plus',
              label: barCount >= COUNTER_BAR_MAX_SEATS ? 'Max 8p' : `${barCount + 1}p`,
              disabled: barCount >= COUNTER_BAR_MAX_SEATS,
              icon: <Plus className="h-3.5 w-3.5" />,
              onClick: () => {
                if (barCount < COUNTER_BAR_MAX_SEATS) {
                  onStretchTable?.(slot.slotIndex, {
                    variant: 'COUNTER_BAR',
                    seats: (barCount + 1) as 4 | 5 | 6 | 7 | 8,
                  });
                }
              },
            }
          );
        } else {
          actions.push(
            {
              id: '2p',
              label: '2p',
              active: slot.capacity === 2,
              icon: <span className="text-[11px] font-black">2p</span>,
              onClick: () => onUpdateCapacity(slot.slotIndex, 2),
            },
            {
              id: '4p',
              label: '4p',
              active: slot.capacity === 4,
              icon: <span className="text-[11px] font-black">4p</span>,
              onClick: () => onUpdateCapacity(slot.slotIndex, 4),
            },
            {
              id: '6p',
              label: '6p',
              active: slot.capacity === 6,
              icon: <span className="text-[11px] font-black">6p</span>,
              onClick: () => onUpdateCapacity(slot.slotIndex, 6),
            },
            {
              id: 'bar',
              label: 'Bar 6p',
              icon: <span className="text-[10px] font-black">Bar</span>,
              onClick: () =>
                onStretchTable?.(slot.slotIndex, { variant: 'COUNTER_BAR', seats: 6 }),
            }
          );
        }
        actions.push(
          {
            id: 'color',
            label: curSeatColor ?? 'Color',
            active: Boolean(curSeatColor),
            icon: <Paintbrush className="h-3.5 w-3.5" />,
            onClick: () => {
              const next = SEAT_CYCLE[(SEAT_CYCLE.indexOf(curSeatColor) + 1) % SEAT_CYCLE.length];
              onSetSeatColor(slot.slotIndex, next);
            },
          },
          ...(!isBar
            ? [
                {
                  id: 'decor',
                  label: 'Candle',
                  active: Boolean(slot.isDecorated),
                  icon: <Sparkles className="h-3.5 w-3.5" />,
                  onClick: () => onToggleDecorated(slot.slotIndex),
                },
              ]
            : []),
          {
            id: 'clone',
            label: 'Clone',
            icon: <Copy className="h-3.5 w-3.5" />,
            onClick: () => onDuplicateTable(slot.slotIndex),
          },
          {
            id: 'delete',
            label: 'Delete',
            danger: true,
            disabled: !canDelete,
            icon: <Trash2 className="h-3.5 w-3.5" />,
            onClick: () => {
              onDeleteTable(slot.slotIndex);
              onClose();
            },
          }
        );
      }
    } else if (t.kind === 'PROP') {
      title = 'Prop';
      actions.push(
        {
          id: 'rot',
          label: 'Rotate',
          icon: <RotateCw className="h-3.5 w-3.5" />,
          onClick: () => onRotateProp(t.propId),
        },
        {
          id: 'sm',
          label: 'Smaller',
          icon: <Minus className="h-3.5 w-3.5" />,
          onClick: () => onScaleProp(t.propId, -0.1),
        },
        {
          id: 'lg',
          label: 'Larger',
          icon: <Plus className="h-3.5 w-3.5" />,
          onClick: () => onScaleProp(t.propId, 0.1),
        },
        {
          id: 'up',
          label: 'Lift',
          icon: <ArrowUp className="h-3.5 w-3.5" />,
          onClick: () => onNudgePropElev(t.propId, 8),
        },
        {
          id: 'dn',
          label: 'Lower',
          icon: <ArrowDown className="h-3.5 w-3.5" />,
          onClick: () => onNudgePropElev(t.propId, -8),
        },
        {
          id: 'clone',
          label: 'Clone',
          icon: <Copy className="h-3.5 w-3.5" />,
          onClick: () => onCloneProp(t.propId),
        },
        {
          id: 'del',
          label: 'Delete',
          danger: true,
          icon: <Trash2 className="h-3.5 w-3.5" />,
          onClick: () => {
            onDeleteProp(t.propId);
            onClose();
          },
        }
      );
    } else if (t.kind === 'ELEVATION') {
      const ez = extra.elevationZones.find((z) => z.id === t.zoneId);
      title = ez ? (ez.elevation >= 0 ? 'Deck' : 'Sunken Bay') : 'Wing';
      actions.push(
        {
          id: 'up',
          label: 'Raise',
          icon: <ArrowUp className="h-3.5 w-3.5" />,
          onClick: () => onNudgeZoneElev(t.zoneId, 10),
        },
        {
          id: 'dn',
          label: 'Lower',
          icon: <ArrowDown className="h-3.5 w-3.5" />,
          onClick: () => onNudgeZoneElev(t.zoneId, -10),
        }
      );
      if (ez) {
        actions.push(
          {
            id: 'mat',
            label: ez.materialStyle,
            icon: <Paintbrush className="h-3.5 w-3.5" />,
            onClick: () => onCycleZoneMaterial(t.zoneId),
          },
          {
            id: 'steps',
            label: 'Steps',
            active: ez.hasSteps,
            icon: <Layers className="h-3.5 w-3.5" />,
            onClick: () => onToggleZoneSteps(t.zoneId),
          },
          {
            id: 'rail',
            label: 'Rail',
            active: ez.hasRailing,
            icon: <Sparkles className="h-3.5 w-3.5" />,
            onClick: () => onToggleZoneRail(t.zoneId),
          },
          {
            id: 'clone',
            label: 'Clone',
            icon: <Copy className="h-3.5 w-3.5" />,
            onClick: () => onCloneZone(t.zoneId),
          }
        );
      }
      actions.push({
        id: 'del',
        label: 'Delete',
        danger: true,
        icon: <Trash2 className="h-3.5 w-3.5" />,
        onClick: () => {
          onDeleteZone(t.zoneId);
          onClose();
        },
      });
    } else if (t.kind === 'KITCHEN') {
      title = 'Kitchen Pass';
      actions.push(
        {
          id: 'flip',
          label: 'Flip Pass',
          icon: <FlipHorizontal className="h-3.5 w-3.5" />,
          onClick: onFlipKitchenPass,
        },
        {
          id: 'reset',
          label: 'Reset',
          icon: <RotateCcw className="h-3.5 w-3.5" />,
          onClick: () => onResetTarget(t),
        }
      );
    } else if (t.kind === 'WAITING_LINE') {
      title = 'Waiting Line';
      actions.push(
        {
          id: 'tight',
          label: 'Tighter',
          icon: <Minus className="h-3.5 w-3.5" />,
          onClick: () => onStepWaitingSpacing(-6),
        },
        {
          id: 'wide',
          label: 'Wider',
          icon: <Plus className="h-3.5 w-3.5" />,
          onClick: () => onStepWaitingSpacing(6),
        },
        {
          id: 'reset',
          label: 'Reset',
          icon: <RotateCcw className="h-3.5 w-3.5" />,
          onClick: () => onResetTarget(t),
        }
      );
    } else if (t.kind === 'WALL_ITEM') {
      title = 'Wall Fixture';
      actions.push(
        {
          id: 'hide',
          label: 'Hide',
          danger: true,
          icon: <EyeOff className="h-3.5 w-3.5" />,
          onClick: () => {
            onHideWallItem(t.itemId, t.wall);
            onClose();
          },
        },
        {
          id: 'reset',
          label: 'Reset',
          icon: <RotateCcw className="h-3.5 w-3.5" />,
          onClick: () => onResetTarget(t),
        }
      );
    } else if (t.kind === 'STATION' || t.kind === 'DECOR_ZONE') {
      title = t.kind === 'STATION' ? 'Station' : 'Floor Zone';
      actions.push({
        id: 'reset',
        label: 'Reset',
        icon: <RotateCcw className="h-3.5 w-3.5" />,
        onClick: () => onResetTarget(t),
      });
    }
  }

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const cx = anchor ? Math.max(96, Math.min(vw - 96, anchor.screenX)) : 0;
  const cy = anchor ? Math.max(106, Math.min(vh - 156, anchor.screenY)) : 0;
  const radius = actions.length > 6 ? 68 : 58;

  return (
    <>
      {/* Diegetic Radial Petal Ring */}
      {anchor && actions.length > 0 && !isOrbiting && (
        <div
          key={JSON.stringify(anchor.target)}
          className="pointer-events-none fixed left-0 top-0 z-40"
          style={{ transform: `translate(${cx.toFixed(0)}px, ${cy.toFixed(0)}px)` }}
        >
          {/* Subtle Center Title & Dismiss Dot */}
          <div className="pointer-events-auto absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onClose();
              }}
              title={`${title} · Close`}
              className="animate-radial-pop flex h-8 w-8 items-center justify-center rounded-full border border-[#F5E8D0]/30 bg-[#18111C]/95 text-[#FFF8E7]/80 shadow-md transition-transform hover:scale-105 hover:text-amber-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {actions.map((act, idx) => {
            const angle = -Math.PI / 2 + (Math.PI * 2 * idx) / actions.length;
            const px = Math.cos(angle) * radius;
            const py = Math.sin(angle) * radius;
            return (
              <div
                key={act.id}
                className="pointer-events-auto absolute left-0 top-0"
                style={{ transform: `translate(calc(-50% + ${px.toFixed(1)}px), calc(-50% + ${py.toFixed(1)}px))` }}
              >
                <button
                  type="button"
                  disabled={act.disabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    soundFX.playUiClick();
                    act.onClick();
                  }}
                  title={act.label}
                  style={{ animationDelay: `${idx * 18}ms` }}
                  className={`animate-radial-pop group flex h-10 w-10 items-center justify-center rounded-full border shadow-[0_6px_18px_rgba(8,4,12,0.55)] transition-transform hover:scale-110 active:scale-95 disabled:opacity-35 ${
                    act.danger
                      ? 'border-rose-400/50 bg-[#3B0D18]/96 text-rose-200 hover:bg-rose-600 hover:text-white'
                      : act.active
                      ? 'border-amber-300 bg-amber-400 text-[#1E130A]'
                      : 'border-[#F5E8D0]/25 bg-[#18111C]/96 text-[#FFF8E7] hover:border-amber-300/70'
                  }`}
                >
                  {act.icon}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Fleeting Cursor-Following Hover / Toss Whisper */}
      {isTossReady ? (
        <div className="pointer-events-none fixed left-1/2 top-14 z-50 -translate-x-1/2 rounded-full border border-rose-400/60 bg-[#3B0D18]/96 px-3.5 py-1 text-[11px] font-black text-rose-100 shadow-lg">
          Release to toss
        </div>
      ) : (
        hoverWhisper &&
        !anchor &&
        !isOrbiting && (
          <div
            className="pointer-events-none fixed left-0 top-0 z-40 rounded-full border border-[#F5E8D0]/20 bg-[#18111C]/94 px-3 py-1 shadow-[0_6px_18px_rgba(8,4,12,0.45)]"
            style={{
              transform: `translate(${Math.min(vw - 180, hoverWhisper.clientX + 14)}px, ${Math.max(
                52,
                hoverWhisper.clientY - 36
              )}px)`,
            }}
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#FFF8E7]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: hoverWhisper.accentHex ?? '#FDE68A' }}
              />
              <span>{hoverWhisper.label}</span>
              {hoverWhisper.sublabel && (
                <span className="text-[10px] font-medium text-[#FFF8E7]/55">
                  · {hoverWhisper.sublabel}
                </span>
              )}
            </div>
          </div>
        )
      )}
    </>
  );
};
