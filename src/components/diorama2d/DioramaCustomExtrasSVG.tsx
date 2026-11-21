import React from 'react';
import { DioramaRoomSize, projectFloor } from './dioramaPerspective';
import {
  LIGHTING_MOOD_SPECS,
  RoomCustomizationExtra,
} from '../../utils/roomCustomizationTypes';
import { TableSlot } from '../../types/game';

interface DioramaCustomExtrasSVGProps {
  extra: RoomCustomizationExtra | null;
  slots: readonly TableSlot[];
  roomSize: DioramaRoomSize;
}

const ELEV_FILL: Record<string, { fill: string; stroke: string }> = {
  WOOD_DECK: { fill: '#9B653C', stroke: '#D6A44A' },
  STONE_TERRACE: { fill: '#B7AEA3', stroke: '#64748B' },
  BRASS_MEZZANINE: { fill: '#1F4B66', stroke: '#DFB15B' },
  GLASS_SKY: { fill: '#38BDF8', stroke: '#E0F2FE' },
};

/**
 * Renders Room Editor elevation zones, placeable props, seating style badges,
 * and lighting mood tint inside 2D Diorama mode so 2D & 3D stay visually in sync.
 */
export const DioramaCustomExtrasSVG: React.FC<DioramaCustomExtrasSVGProps> = ({
  extra,
  slots,
  roomSize,
}) => {
  if (!extra) return null;

  const moodSpec = LIGHTING_MOOD_SPECS[extra.lighting.preset];

  return (
    <g pointerEvents="none">
      {/* 1. Elevation Zones (Raised Decks & Sunken Galleries) */}
      {extra.elevationZones.map((z) => {
        const p1 = projectFloor(z.x - z.w * 0.5, z.y - z.d * 0.5, roomSize);
        const p2 = projectFloor(z.x + z.w * 0.5, z.y - z.d * 0.5, roomSize);
        const p3 = projectFloor(z.x + z.w * 0.5, z.y + z.d * 0.5, roomSize);
        const p4 = projectFloor(z.x - z.w * 0.5, z.y + z.d * 0.5, roomSize);
        const pal = ELEV_FILL[z.materialStyle] ?? ELEV_FILL.WOOD_DECK;
        const elevOffset = z.elevation * 0.45;
        const pts = `${p1.x},${p1.y - elevOffset} ${p2.x},${p2.y - elevOffset} ${p3.x},${p3.y - elevOffset} ${p4.x},${p4.y - elevOffset}`;
        const frontSkirt = `${p4.x},${p4.y - elevOffset} ${p3.x},${p3.y - elevOffset} ${p3.x},${p3.y} ${p4.x},${p4.y}`;
        return (
          <g key={z.id}>
            {z.elevation > 0 && (
              <polygon points={frontSkirt} fill="#2A1C16" fillOpacity={0.55} />
            )}
            <polygon
              points={pts}
              fill={pal.fill}
              fillOpacity={z.materialStyle === 'GLASS_SKY' ? 0.34 : 0.48}
              stroke={pal.stroke}
              strokeWidth={2.4}
              strokeDasharray={z.elevation < 0 ? '6 4' : undefined}
            />
          </g>
        );
      })}

      {/* 2. Placeable Decorative Props */}
      {extra.customProps.map((prop) => {
        const p = projectFloor(prop.x, prop.y, roomSize);
        const s = p.scale * prop.scale;
        return (
          <g key={prop.id} transform={`translate(${p.x} ${p.y}) scale(${s})`}>
            {prop.kind === 'RUG' && (
              <g>
                <rect x={-76} y={-40} width={152} height={80} rx={10} fill="#8B3448" fillOpacity={0.82} stroke="#DFB15B" strokeWidth={3} />
                <rect x={-60} y={-28} width={120} height={56} rx={6} fill="#B3475B" fillOpacity={0.76} />
              </g>
            )}
            {prop.kind === 'AQUARIUM_TANK' && (
              <g>
                <rect x={-58} y={-56} width={116} height={64} rx={12} fill="#38BDF8" fillOpacity={0.55} stroke="#D4A34A" strokeWidth={4} />
                <circle cx={-16} cy={-26} r={10} fill="#FB7185" fillOpacity={0.85} />
                <ellipse cx={20} cy={-32} rx={12} ry={6} fill="#16A34A" />
              </g>
            )}
            {prop.kind === 'PLANTER' && (
              <g>
                <ellipse cx={0} cy={4} rx={22} ry={12} fill="#B55A38" stroke="#5C2D1B" strokeWidth={2.5} />
                <circle cx={0} cy={-16} r={22} fill="#2E7D4A" />
                <circle cx={10} cy={-24} r={14} fill="#54A863" />
              </g>
            )}
            {prop.kind === 'PARTITION' && (
              <rect x={-56} y={-34} width={112} height={38} rx={4} fill="#7B4B2A" stroke="#3E2312" strokeWidth={2.5} />
            )}
            {prop.kind === 'LAMP_POST' && (
              <g>
                <line x1={0} y1={0} x2={0} y2={-64} stroke="#272932" strokeWidth={5} />
                <circle cx={0} cy={-70} r={13} fill="#FFE49E" stroke="#F59E0B" strokeWidth={2.5} />
              </g>
            )}
            {prop.kind === 'LOUNGE_SOFA' && (
              <g>
                <rect x={-52} y={-28} width={104} height={34} rx={8} fill="#2F6F7E" stroke="#163E4A" strokeWidth={2.5} />
                <rect x={-40} y={-22} width={34} height={14} rx={4} fill="#5099A8" />
                <rect x={6} y={-22} width={34} height={14} rx={4} fill="#5099A8" />
              </g>
            )}
          </g>
        );
      })}

      {/* 3. Seating Style Accents (Barista Counter / Lounge Booth) */}
      {slots.map((slot, idx) => {
        const style = extra.tableStylesBySlot[idx];
        if (!style || style === 'STANDARD') return null;
        const p = projectFloor(slot.x, slot.y, roomSize);
        return (
          <g key={`style-badge-${idx}`} transform={`translate(${p.x} ${p.y - 38 * p.scale}) scale(${p.scale})`}>
            <rect
              x={-30}
              y={-10}
              width={60}
              height={18}
              rx={9}
              fill={style === 'BARISTA_COUNTER' ? '#5C371E' : '#1E5E6F'}
              stroke="#FDE68A"
              strokeWidth={1.6}
            />
            <text
              x={0}
              y={2}
              textAnchor="middle"
              fontSize={9}
              fontWeight={800}
              fill="#FFFDF7"
              fontFamily="sans-serif"
            >
              {style === 'BARISTA_COUNTER' ? 'BARISTA' : 'BOOTH'}
            </text>
          </g>
        );
      })}

      {/* 4. Lighting Mood Tint Wash */}
      {moodSpec && moodSpec.cssOverlay !== 'transparent' && (
        <rect
          x={-1600}
          y={-1200}
          width={4800}
          height={3200}
          fill={moodSpec.cssOverlay}
        />
      )}
    </g>
  );
};
