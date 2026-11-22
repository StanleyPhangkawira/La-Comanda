import React from 'react';
import { WorldThemePalette } from '../../../data/worldThemes';
import { ProjectedPoint } from '../dioramaPerspective';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import { ChefCookingSmokeSVG } from '../../FloorVisualEffectsSVG';

interface DioramaKitchenAlcoveAndStoveSVGProps {
  alcovePt: ProjectedPoint;
  stovePt: ProjectedPoint;
  passCenterX: number;
  passCenterY: number;
  worldTheme: WorldThemePalette;
  hide3DProps: boolean;
  hideShadows: boolean;
  tableEditorMode: boolean;
  isChefCooking: boolean;
  chefCookProgress: number;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
}

export const DioramaKitchenAlcoveAndStoveSVG: React.FC<DioramaKitchenAlcoveAndStoveSVGProps> = ({
  alcovePt,
  stovePt,
  passCenterX,
  passCenterY,
  worldTheme,
  hide3DProps,
  hideShadows,
  tableEditorMode,
  isChefCooking,
  chefCookProgress,
  onEditorTargetPointerDown,
}) => (
  <>
    {!hide3DProps && (
      <g
        transform={`translate(${alcovePt.x.toFixed(1)}, ${alcovePt.y.toFixed(1)}) scale(${alcovePt.scale.toFixed(3)})`}
        data-diorama-interactive={tableEditorMode ? 'true' : undefined}
        className={tableEditorMode ? 'cursor-grab active:cursor-grabbing' : undefined}
        onPointerDown={(e) => {
          if (tableEditorMode && onEditorTargetPointerDown) {
            onEditorTargetPointerDown(e, { kind: 'KITCHEN' }, passCenterX, passCenterY);
          }
        }}
        onClick={(e) => {
          if (tableEditorMode) e.stopPropagation();
        }}
      >
        {!hideShadows && (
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
    )}

    <g
      transform={`translate(${stovePt.x.toFixed(1)}, ${stovePt.y.toFixed(1)}) scale(${stovePt.scale.toFixed(3)})`}
      data-diorama-interactive={tableEditorMode ? 'true' : undefined}
      className={tableEditorMode ? 'cursor-grab active:cursor-grabbing' : undefined}
      onPointerDown={(e) => {
        if (tableEditorMode && onEditorTargetPointerDown) {
          onEditorTargetPointerDown(e, { kind: 'KITCHEN' }, passCenterX, passCenterY);
        }
      }}
      onClick={(e) => {
        if (tableEditorMode) e.stopPropagation();
      }}
    >
      {!hide3DProps && (
        <>
          {!hideShadows && (
            <rect x="-32" y="-24" width="64" height="58" rx="12" fill="url(#tealCastShadowGrad)" />
          )}
          <rect x="-32" y="-24" width="62" height="54" rx="12" fill="#1E141C" />
          <rect x="-32" y="-30" width="62" height="46" rx="12" fill="#33202D" />
          <circle cx="0" cy="-8" r="20" fill="#1E141C" />
          <circle
            cx="0"
            cy="-8"
            r="14.5"
            fill="none"
            stroke={isChefCooking ? '#F97316' : '#4B3646'}
            strokeWidth={isChefCooking ? '3.5' : '2'}
          />
          <rect x="-25" y="-10.2" width="13" height="4.4" rx="2" fill="#9E512B" />
          <circle cx="0" cy="-6" r="13" fill="#1E293B" />
          <circle cx="0" cy="-8.5" r="13" fill="#475569" />
          <circle cx="0" cy="-8.5" r="9.6" fill={isChefCooking ? '#F59E0B' : '#334155'} />
        </>
      )}
      {isChefCooking && (
        <g>
          <circle
            cx="0"
            cy="-8.5"
            r="17"
            fill="none"
            stroke="#FDE047"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={2 * Math.PI * 17}
            strokeDashoffset={2 * Math.PI * 17 * (1 - chefCookProgress)}
            transform="rotate(-90 0 -8.5)"
          />
          <ChefCookingSmokeSVG x={0} y={-20} scale={1.15} />
        </g>
      )}
    </g>
  </>
);
