import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Columns3,
  Copy,
  Grid2x2,
  Layers,
  Minus,
  Paintbrush,
  Plus,
  RotateCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { RoomEditorTarget } from '../../../utils/customRoomLayout';
import type { EditorRadialAnchor } from '../../diorama2d/viewer/editor/editorToolTypes';
import type { PetalAction, RadialPetalsBuilderInput } from './editorRadialPetalsBuilder';

/**
 * Extracted radial/top-bar petal builders for `PROP` (rotate, +/- scale, lift/lower,
 * Paint arc, clone, delete) and `ELEVATION` floors/slabs (nudge, supports, tile, trim,
 * steps, rail, Paint arc, clone, delete) to keep `editorRadialPetalsBuilder.tsx` < 300L.
 */
export function buildPropRadialPetals(input: {
  propId: string;
  anchor: EditorRadialAnchor;
  onRotateProp: RadialPetalsBuilderInput['onRotateProp'];
  onScaleProp: RadialPetalsBuilderInput['onScaleProp'];
  onNudgePropElev: RadialPetalsBuilderInput['onNudgePropElev'];
  onOpenPaintArc?: RadialPetalsBuilderInput['onOpenPaintArc'];
  onCloneProp: RadialPetalsBuilderInput['onCloneProp'];
  onDeleteProp: RadialPetalsBuilderInput['onDeleteProp'];
  onClose: () => void;
}): { title: string; actions: PetalAction[] } {
  const {
    propId,
    anchor,
    onRotateProp,
    onScaleProp,
    onNudgePropElev,
    onOpenPaintArc,
    onCloneProp,
    onDeleteProp,
    onClose,
  } = input;

  const actions: PetalAction[] = [
    { id: 'rot', label: 'Rotate', icon: <RotateCw className="h-3.5 w-3.5" />, onClick: () => onRotateProp(propId) },
    { id: 'scale-', label: 'Smaller', icon: <Minus className="h-3.5 w-3.5" />, onClick: () => onScaleProp(propId, -0.12) },
    { id: 'scale+', label: 'Larger', icon: <Plus className="h-3.5 w-3.5" />, onClick: () => onScaleProp(propId, 0.12) },
    { id: 'up', label: 'Lift', icon: <ArrowUp className="h-3.5 w-3.5" />, onClick: () => onNudgePropElev(propId, 16) },
    { id: 'dn', label: 'Lower', icon: <ArrowDown className="h-3.5 w-3.5" />, onClick: () => onNudgePropElev(propId, -16) },
    ...(onOpenPaintArc
      ? [
          {
            id: 'paint',
            label: 'Paint',
            icon: <Paintbrush className="h-3.5 w-3.5" />,
            onClick: () => onOpenPaintArc(anchor.target, anchor.screenX, anchor.screenY),
          },
        ]
      : []),
    { id: 'clone', label: 'Clone', icon: <Copy className="h-3.5 w-3.5" />, onClick: () => onCloneProp(propId) },
    {
      id: 'del',
      label: 'Delete',
      danger: true,
      icon: <Trash2 className="h-3.5 w-3.5" />,
      onClick: () => {
        onDeleteProp(propId);
        onClose();
      },
    },
  ];
  return { title: 'Prop', actions };
}

export function buildElevationRadialPetals(input: {
  zoneId: string;
  anchor: EditorRadialAnchor;
  extra: RadialPetalsBuilderInput['extra'];
  onNudgeZoneElev: RadialPetalsBuilderInput['onNudgeZoneElev'];
  onCycleZoneMaterial: RadialPetalsBuilderInput['onCycleZoneMaterial'];
  onCycleZoneSupport?: RadialPetalsBuilderInput['onCycleZoneSupport'];
  onCycleZoneFloorTheme?: RadialPetalsBuilderInput['onCycleZoneFloorTheme'];
  onToggleZoneSteps: RadialPetalsBuilderInput['onToggleZoneSteps'];
  onToggleZoneRail: RadialPetalsBuilderInput['onToggleZoneRail'];
  onOpenPaintArc?: RadialPetalsBuilderInput['onOpenPaintArc'];
  onCloneZone: RadialPetalsBuilderInput['onCloneZone'];
  onDeleteZone: RadialPetalsBuilderInput['onDeleteZone'];
  onClose: () => void;
}): { title: string; actions: PetalAction[] } {
  const {
    zoneId,
    anchor,
    extra,
    onNudgeZoneElev,
    onCycleZoneMaterial,
    onCycleZoneSupport,
    onCycleZoneFloorTheme,
    onToggleZoneSteps,
    onToggleZoneRail,
    onOpenPaintArc,
    onCloneZone,
    onDeleteZone,
    onClose,
  } = input;

  const ez = extra.elevationZones.find((z) => z.id === zoneId);
  const slab = extra.floorSlabs?.find((s) => s.id === zoneId);
  const elev = ez?.elevation ?? slab?.elevationY ?? 0;
  const title =
    ez || slab
      ? elev < 0
        ? `Bay ${elev}`
        : elev > 112
        ? `Loft +${elev}`
        : `Deck +${elev}`
      : 'Wing';

  const actions: PetalAction[] = [
    { id: 'up', label: '+32 Up', icon: <ArrowUp className="h-3.5 w-3.5" />, onClick: () => onNudgeZoneElev(zoneId, 32) },
    { id: 'dn', label: '-32 Dn', icon: <ArrowDown className="h-3.5 w-3.5" />, onClick: () => onNudgeZoneElev(zoneId, -32) },
  ];

  const supMode = slab?.supportStyle ?? ez?.supportStyle;
  if (ez || slab) {
    const supLabel =
      supMode === 'SOLID'
        ? 'Solid'
        : supMode === 'SUPPORTS'
        ? 'Pillars'
        : supMode === 'FLOATING'
        ? 'Floating'
        : 'Auto';
    if (onCycleZoneSupport) {
      actions.push({
        id: 'support',
        label: supLabel,
        active: supMode === 'SUPPORTS' || supMode === 'FLOATING' || (supMode !== 'SOLID' && elev > 112),
        icon: <Columns3 className="h-3.5 w-3.5" />,
        onClick: () => onCycleZoneSupport(zoneId),
      });
    }
    if (onCycleZoneFloorTheme) {
      actions.push({
        id: 'tile',
        label: 'Tile',
        active: Boolean(slab?.floorMaterialId ?? ez?.floorMaterialId),
        icon: <Grid2x2 className="h-3.5 w-3.5" />,
        onClick: () => onCycleZoneFloorTheme(zoneId),
      });
    }
    if (onOpenPaintArc) {
      actions.push({
        id: 'paint',
        label: 'Paint',
        icon: <Paintbrush className="h-3.5 w-3.5" />,
        onClick: () => onOpenPaintArc(anchor.target as RoomEditorTarget, anchor.screenX, anchor.screenY),
      });
    }
    const hasSteps = slab ? Boolean(slab.hasSteps) : Boolean(ez?.hasSteps);
    const hasRail = slab ? slab.railingMode !== 'NONE' : Boolean(ez?.hasRailing);
    actions.push(
      { id: 'mat', label: 'Trim', icon: <Paintbrush className="h-3.5 w-3.5" />, onClick: () => onCycleZoneMaterial(zoneId) },
      { id: 'steps', label: 'Steps', active: hasSteps, icon: <Layers className="h-3.5 w-3.5" />, onClick: () => onToggleZoneSteps(zoneId) },
      { id: 'rail', label: 'Rail', active: hasRail, icon: <Sparkles className="h-3.5 w-3.5" />, onClick: () => onToggleZoneRail(zoneId) },
      { id: 'clone', label: 'Clone', icon: <Copy className="h-3.5 w-3.5" />, onClick: () => onCloneZone(zoneId) }
    );
  }
  actions.push({
    id: 'del',
    label: 'Delete',
    danger: true,
    icon: <Trash2 className="h-3.5 w-3.5" />,
    onClick: () => {
      onDeleteZone(zoneId);
      onClose();
    },
  });

  return { title, actions };
}
