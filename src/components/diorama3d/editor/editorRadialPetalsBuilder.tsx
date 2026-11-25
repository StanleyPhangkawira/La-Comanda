import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Columns3,
  Copy,
  EyeOff,
  FlipHorizontal,
  Grid2x2,
  Layers,
  Minus,
  Paintbrush,
  Plus,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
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
  RoomFenceRun,
  RoomStaircase,
  TableSeatingStyle,
} from '../../../utils/roomCustomizationTypes';
import {
  buildFenceRadialPetals,
  buildStairRadialPetals,
} from './editorStairFencePetals';
import type { EditorRadialAnchor } from '../../diorama2d/viewer/editor/editorToolTypes';
import { getActiveWallPanelBridge } from '../../diorama2d/viewer/editor/useWallPanelActions';

export interface PetalAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export interface RadialPetalsBuilderInput {
  anchor: EditorRadialAnchor;
  slots: TableSlot[];
  extra: RoomCustomizationExtra;
  onClose: () => void;
  onUpdateCapacity: (slotIdx: number, cap: TableCapacity) => void;
  onStretchTable?: (slotIdx: number, target: TableStretchTarget) => number | void;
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
  onCycleZoneSupport?: (zoneId: string) => void;
  onCycleZoneFloorTheme?: (zoneId: string) => void;
  onToggleZoneSteps: (zoneId: string) => void;
  onToggleZoneRail: (zoneId: string) => void;
  onCloneZone: (zoneId: string) => void;
  onDeleteZone: (zoneId: string) => void;
  onFlipKitchenPass: () => void;
  onStepWaitingSpacing: (delta: number) => void;
  onHideWallItem: (itemId: string, wall: WallSide) => void;
  onResetTarget: (target: RoomEditorTarget) => void;
  onRotateWallPanel?: (wallId: string) => void;
  onCycleWallMaterial?: (wallId: string) => void;
  onCloneWallPanel?: (wallId: string) => void;
  onDeleteWallPanel?: (wallId: string) => void;
  onUpdateStair?: (stairId: string, patch: Partial<RoomStaircase>) => void;
  onCloneStair?: (stairId: string) => void;
  onDeleteStair?: (stairId: string) => void;
  onUpdateFence?: (fenceId: string, patch: Partial<RoomFenceRun>) => void;
  onCloneFence?: (fenceId: string) => void;
  onDeleteFence?: (fenceId: string) => void;
  onOpenPaintArc?: (target: RoomEditorTarget, screenX: number, screenY: number) => void;
  onCloneWallOpening?: (wallId: string, openingId: string) => void;
  onRemoveWallOpening?: (wallId: string, openingId: string) => void;
}

const SEAT_CYCLE: Array<BistroColor | null> = [null, 'CORAL', 'TEAL', 'GOLD', 'PLUM', 'GREEN'];

export function buildEditorRadialPetals(input: RadialPetalsBuilderInput): {
  title: string;
  actions: PetalAction[];
} {
  const {
    anchor,
    slots,
    extra,
    onClose,
    onUpdateCapacity,
    onStretchTable,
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
    onCycleZoneSupport,
    onCycleZoneFloorTheme,
    onToggleZoneSteps,
    onToggleZoneRail,
    onCloneZone,
    onDeleteZone,
    onFlipKitchenPass,
    onStepWaitingSpacing,
    onHideWallItem,
    onResetTarget,
    onRotateWallPanel,
    onCycleWallMaterial,
    onCloneWallPanel,
    onDeleteWallPanel,
    onUpdateStair,
    onCloneStair,
    onDeleteStair,
    onUpdateFence,
    onCloneFence,
    onDeleteFence,
    onOpenPaintArc,
    onCloneWallOpening,
    onRemoveWallOpening,
  } = input;

  const actions: PetalAction[] = [];
  let title = 'Object';
  const t = anchor.target;

  if (t.kind === 'TABLE') {
    const slot = slots[t.slotIndex];
    if (slot) {
      const isBar = isCounterBarSlot(slot);
      const barGid = isBar ? getBarGroupId(slot) : null;
      const barCount = barGid ? getBarSlotsInGroup(slots, barGid).length : slot.capacity;
      const curSeatColor = slot.seatColors[0] ?? null;
      const canDelete = countDistinctTableUnits(slots) > 1;
      title = isBar ? `Bar · ${barCount}p` : `Table #${slot.slotIndex + 1}`;

      const TABLE_LADDER: readonly TableStretchTarget[] = [
        { variant: 'STANDARD', capacity: 2 },
        { variant: 'STANDARD', capacity: 4 },
        { variant: 'STANDARD', capacity: 6 },
        { variant: 'COUNTER_BAR', seats: 4 },
        { variant: 'COUNTER_BAR', seats: 5 },
        { variant: 'COUNTER_BAR', seats: 6 },
        { variant: 'COUNTER_BAR', seats: 7 },
        { variant: 'COUNTER_BAR', seats: 8 },
      ];
      const curIdx = isBar
        ? Math.max(3, Math.min(TABLE_LADDER.length - 1, 3 + (barCount - 4)))
        : slot.capacity >= 6
        ? 2
        : slot.capacity >= 4
        ? 1
        : 0;
      const prevTarget = curIdx > 0 ? TABLE_LADDER[curIdx - 1] : null;
      const nextTarget =
        curIdx < TABLE_LADDER.length - 1 ? TABLE_LADDER[curIdx + 1] : null;
      const applyStretch = (target: TableStretchTarget) => {
        if (onStretchTable) {
          onStretchTable(slot.slotIndex, target);
        } else {
          onUpdateCapacity(
            slot.slotIndex,
            target.variant === 'COUNTER_BAR' ? 8 : target.capacity
          );
        }
      };

      actions.push(
        {
          id: 'grow',
          label: nextTarget
            ? nextTarget.variant === 'COUNTER_BAR'
              ? `${nextTarget.seats}p Bar`
              : `${nextTarget.capacity}p`
            : `${COUNTER_BAR_MAX_SEATS}p Max`,
          active: Boolean(nextTarget),
          disabled: !nextTarget,
          icon: <Plus className="h-3.5 w-3.5" />,
          onClick: () => {
            if (nextTarget) applyStretch(nextTarget);
          },
        },
        {
          id: 'shrink',
          label: prevTarget
            ? prevTarget.variant === 'COUNTER_BAR'
              ? `${prevTarget.seats}p Bar`
              : `${prevTarget.capacity}p`
            : '2p Min',
          disabled: !prevTarget,
          icon: <Minus className="h-3.5 w-3.5" />,
          onClick: () => {
            if (prevTarget) applyStretch(prevTarget);
          },
        },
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
      { id: 'rot', label: 'Rotate', icon: <RotateCw className="h-3.5 w-3.5" />, onClick: () => onRotateProp(t.propId) },
      { id: 'up', label: 'Lift', icon: <ArrowUp className="h-3.5 w-3.5" />, onClick: () => onNudgePropElev(t.propId, 16) },
      { id: 'dn', label: 'Lower', icon: <ArrowDown className="h-3.5 w-3.5" />, onClick: () => onNudgePropElev(t.propId, -16) },
      { id: 'clone', label: 'Clone', icon: <Copy className="h-3.5 w-3.5" />, onClick: () => onCloneProp(t.propId) },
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
    title = ez
      ? ez.elevation < 0
        ? `Bay ${ez.elevation}`
        : ez.elevation > 112
        ? `Loft +${ez.elevation}`
        : `Deck +${ez.elevation}`
      : 'Wing';
    actions.push(
      { id: 'up', label: '+32 Up', icon: <ArrowUp className="h-3.5 w-3.5" />, onClick: () => onNudgeZoneElev(t.zoneId, 32) },
      { id: 'dn', label: '-32 Dn', icon: <ArrowDown className="h-3.5 w-3.5" />, onClick: () => onNudgeZoneElev(t.zoneId, -32) }
    );
    if (ez) {
      const supLabel =
        ez.supportStyle === 'SOLID'
          ? 'Solid'
          : ez.supportStyle === 'SUPPORTS'
          ? 'Pillars'
          : 'Auto';
      if (onCycleZoneSupport) {
        actions.push({
          id: 'support',
          label: supLabel,
          active: ez.supportStyle === 'SUPPORTS' || (ez.supportStyle !== 'SOLID' && ez.elevation > 112),
          icon: <Columns3 className="h-3.5 w-3.5" />,
          onClick: () => onCycleZoneSupport(t.zoneId),
        });
      }
      if (onCycleZoneFloorTheme) {
        actions.push({
          id: 'tile',
          label: 'Tile',
          active: Boolean(ez.floorMaterialId),
          icon: <Grid2x2 className="h-3.5 w-3.5" />,
          onClick: () => onCycleZoneFloorTheme(t.zoneId),
        });
      }
      actions.push(
        { id: 'mat', label: 'Trim', icon: <Paintbrush className="h-3.5 w-3.5" />, onClick: () => onCycleZoneMaterial(t.zoneId) },
        { id: 'steps', label: 'Steps', active: ez.hasSteps, icon: <Layers className="h-3.5 w-3.5" />, onClick: () => onToggleZoneSteps(t.zoneId) },
        { id: 'rail', label: 'Rail', active: ez.hasRailing, icon: <Sparkles className="h-3.5 w-3.5" />, onClick: () => onToggleZoneRail(t.zoneId) },
        { id: 'clone', label: 'Clone', icon: <Copy className="h-3.5 w-3.5" />, onClick: () => onCloneZone(t.zoneId) }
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
  } else if (t.kind === 'STAIR') {
    return buildStairRadialPetals({
      stairId: t.stairId,
      extra,
      onUpdateStair,
      onCloneStair,
      onDeleteStair,
      onClose,
    });
  } else if (t.kind === 'FENCE') {
    return buildFenceRadialPetals({
      fenceId: t.fenceId,
      extra,
      onUpdateFence,
      onCloneFence,
      onDeleteFence,
      onClose,
    });
  } else if (t.kind === 'KITCHEN') {
    title = 'Kitchen';
    actions.push(
      { id: 'flip', label: 'Flip Pass', icon: <FlipHorizontal className="h-3.5 w-3.5" />, onClick: onFlipKitchenPass },
      { id: 'reset', label: 'Reset', icon: <RotateCcw className="h-3.5 w-3.5" />, onClick: () => onResetTarget(t) }
    );
  } else if (t.kind === 'WAITING_LINE') {
    title = 'Waiting Line';
    actions.push(
      { id: 'tight', label: 'Tighter', icon: <Minus className="h-3.5 w-3.5" />, onClick: () => onStepWaitingSpacing(-8) },
      { id: 'wide', label: 'Wider', icon: <Plus className="h-3.5 w-3.5" />, onClick: () => onStepWaitingSpacing(8) },
      { id: 'reset', label: 'Reset', icon: <RotateCcw className="h-3.5 w-3.5" />, onClick: () => onResetTarget(t) }
    );
  } else if (t.kind === 'WALL_OPENING') {
    const panel = extra.wallPanels?.find((w) => w.id === t.wallId);
    const op = panel?.openings?.find((o) => o.id === t.openingId);
    title = op?.kind === 'ARCHWAY' ? 'Archway' : 'Wall Window';
    if (onOpenPaintArc) {
      actions.push({
        id: 'paint',
        label: 'Paint',
        icon: <Paintbrush className="h-3.5 w-3.5" />,
        onClick: () => onOpenPaintArc(t, anchor.screenX, anchor.screenY),
      });
    }
    if (onCloneWallOpening) {
      actions.push({
        id: 'clone',
        label: 'Clone',
        icon: <Copy className="h-3.5 w-3.5" />,
        onClick: () => onCloneWallOpening(t.wallId, t.openingId),
      });
    }
    actions.push({
      id: 'del',
      label: 'Delete',
      danger: true,
      icon: <Trash2 className="h-3.5 w-3.5" />,
      onClick: () => {
        (onRemoveWallOpening ?? getActiveWallPanelBridge()?.removeWallOpening)?.(
          t.wallId,
          t.openingId
        );
        onClose();
      },
    });
  } else if (t.kind === 'WALL_ITEM') {
    const isScenicWin = t.itemId.startsWith('window_3d_');
    title = isScenicWin ? 'Scenic Window' : 'Wall Fixture';
    if (isScenicWin && onOpenPaintArc) {
      actions.push({
        id: 'paint',
        label: 'Paint',
        icon: <Paintbrush className="h-3.5 w-3.5" />,
        onClick: () => onOpenPaintArc(t, anchor.screenX, anchor.screenY),
      });
    }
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
      { id: 'reset', label: 'Reset', icon: <RotateCcw className="h-3.5 w-3.5" />, onClick: () => onResetTarget(t) }
    );
  } else if (t.kind === 'WALL_PANEL') {
    title = 'Wall';
    const bridge = getActiveWallPanelBridge();
    actions.push(
      {
        id: 'rot',
        label: 'Rotate',
        icon: <RotateCw className="h-3.5 w-3.5" />,
        onClick: () => (onRotateWallPanel ?? bridge?.rotateWallPanel)?.(t.wallId),
      },
      {
        id: 'paint',
        label: 'Paint',
        icon: <Paintbrush className="h-3.5 w-3.5" />,
        onClick: () =>
          onOpenPaintArc
            ? onOpenPaintArc(t, anchor.screenX, anchor.screenY)
            : (onCycleWallMaterial ?? bridge?.cycleWallMaterial)?.(t.wallId),
      },
      {
        id: 'clone',
        label: 'Clone',
        icon: <Copy className="h-3.5 w-3.5" />,
        onClick: () => (onCloneWallPanel ?? bridge?.cloneWallPanel)?.(t.wallId),
      },
      {
        id: 'del',
        label: 'Delete',
        danger: true,
        icon: <Trash2 className="h-3.5 w-3.5" />,
        onClick: () => {
          (onDeleteWallPanel ?? bridge?.deleteWallPanel)?.(t.wallId);
          onClose();
        },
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

  return { title, actions };
}
