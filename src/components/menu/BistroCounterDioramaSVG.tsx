import React from 'react';
import { VoxelCustomerSVG } from '../VoxelCustomerSVG';

export const BistroCounterDioramaSVG: React.FC<{ idPrefix?: string; className?: string }> =
  React.memo(({ idPrefix = 'menu', className = 'w-full h-auto block' }) => (
    <svg
      viewBox="0 0 640 230"
      preserveAspectRatio="xMidYMid meet"
      className={className}
      aria-label="Cozy Spanish bistro counter scene"
    >
      <defs>
        <pattern
          id={`${idPrefix}CheckeredFloor`}
          width="48"
          height="48"
          patternUnits="userSpaceOnUse"
        >
          <rect x="0" y="0" width="24" height="24" fill="#F8C262" />
          <rect x="24" y="0" width="24" height="24" fill="#EEAA42" />
          <rect x="0" y="24" width="24" height="24" fill="#EEAA42" />
          <rect x="24" y="24" width="24" height="24" fill="#F8C262" />
        </pattern>
        <pattern
          id={`${idPrefix}TealCounter`}
          width="40"
          height="40"
          patternUnits="userSpaceOnUse"
        >
          <rect x="0" y="0" width="20" height="20" fill="#82D4CA" />
          <rect x="20" y="0" width="20" height="20" fill="#6BBAB0" />
          <rect x="0" y="20" width="20" height="20" fill="#6BBAB0" />
          <rect x="20" y="20" width="20" height="20" fill="#82D4CA" />
        </pattern>
        <linearGradient id={`${idPrefix}WallGrad`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5B3A4B" />
          <stop offset="100%" stopColor="#412735" />
        </linearGradient>
        <linearGradient id={`${idPrefix}WindowGlow`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>
      </defs>

      {/* Back Wall & Recessed 2.5D Baseboard + Floor */}
      <rect x="0" y="0" width="640" height="145" fill={`url(#${idPrefix}WallGrad)`} />
      <rect x="0" y="128" width="640" height="12" fill="#2E1B26" />
      <rect x="0" y="138" width="640" height="92" fill={`url(#${idPrefix}CheckeredFloor)`} />
      {/* Soft wall cast shadow onto floor */}
      <rect x="0" y="138" width="640" height="14" fill="#3B2331" opacity="0.22" />

      {/* Warm Recessed Bistro Window (Lineless 2.5D) */}
      <rect x="34" y="20" width="174" height="96" rx="16" fill="#2A1824" opacity="0.45" />
      <rect x="36" y="22" width="170" height="92" rx="14" fill="#6E495A" />
      <rect
        x="42"
        y="27"
        width="158"
        height="82"
        rx="10"
        fill={`url(#${idPrefix}WindowGlow)`}
      />
      <rect x="46" y="31" width="72" height="74" rx="7" fill="#FFFDF4" opacity="0.72" />
      <rect x="124" y="31" width="72" height="74" rx="7" fill="#FFFDF4" opacity="0.58" />
      {/* Window sill lip */}
      <rect x="30" y="108" width="182" height="11" rx="5.5" fill="#8C5F42" />
      <rect x="30" y="108" width="182" height="4" rx="2" fill="#B4815E" />

      {/* Awning Stripes over Counter (Lineless 2.5D overhang + shadow) */}
      <rect x="236" y="28" width="384" height="10" rx="5" fill="#2A1824" opacity="0.26" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <g key={i}>
          <rect
            x={236 + i * 48}
            y="0"
            width="48"
            height="33"
            rx="7"
            fill={i % 2 === 0 ? '#B83747' : '#D9CCBA'}
          />
          <rect
            x={236 + i * 48}
            y="0"
            width="48"
            height="26"
            rx="7"
            fill={i % 2 === 0 ? '#E45767' : '#FFFDF7'}
          />
        </g>
      ))}

      {/* Hanging Pendant Lamps (Lineless) */}
      {[295, 495].map((lx, idx) => (
        <g key={idx}>
          <rect x={lx - 2} y="28" width="4" height="34" fill="#2A1824" />
          <ellipse cx={lx} cy="79" rx="16" ry="6" fill="#FFF7D6" />
          <path d={`M ${lx - 22} 78 Q ${lx} 54 ${lx + 22} 78 Z`} fill="#F7BA55" />
          <path d={`M ${lx - 15} 72 Q ${lx} 58 ${lx + 15} 72 Z`} fill="#FDE68A" opacity="0.75" />
        </g>
      ))}

      {/* Chalkboard Menu on Back Wall (Lineless Wood Frame) */}
      <rect x="330" y="51" width="128" height="72" rx="12" fill="#2A1824" opacity="0.35" />
      <rect x="330" y="47" width="128" height="72" rx="12" fill="#9A5B32" />
      <rect x="336" y="53" width="116" height="60" rx="8" fill="#1E4438" />
      <text
        x="394"
        y="75"
        textAnchor="middle"
        fill="#FDE68A"
        fontSize="13.5"
        fontWeight="700"
        fontFamily="Fredoka, sans-serif"
      >
        MENÚ DEL DÍA
      </text>
      <rect x="350" y="86" width="88" height="3.5" rx="1.75" fill="#78C8BE" opacity="0.75" />
      <rect x="358" y="98" width="72" height="3.5" rx="1.75" fill="#FFFDF7" opacity="0.55" />

      {/* Kitchen Pass Counter (Lineless 2.5D Extruded Block + Floor Shadow) */}
      <rect x="242" y="130" width="380" height="54" rx="16" fill="#2A1824" opacity="0.24" />
      <rect x="235" y="114" width="380" height="58" rx="16" fill="#3B2331" />
      <rect x="235" y="114" width="380" height="47" rx="16" fill="#523443" />
      <rect x="242" y="118" width="366" height="33" rx="12" fill="#469A90" />
      <rect
        x="242"
        y="118"
        width="366"
        height="29"
        rx="12"
        fill={`url(#${idPrefix}TealCounter)`}
      />

      {/* Sizzling Skillet on Pass */}
      <g transform="translate(310, 129)">
        <ellipse cx="3" cy="6" rx="22" ry="11" fill="#2A1824" opacity="0.32" />
        <ellipse cx="0" cy="4" rx="21" ry="11" fill="#334155" />
        <ellipse cx="0" cy="1.5" rx="18" ry="9" fill="#475569" />
        <rect x="16" y="-1" width="18" height="5" rx="2.5" fill="#A66138" />
        <ellipse cx="-3" cy="1.5" rx="9" ry="5" fill="#F4A340" />
        <circle cx="4" cy="0.5" r="3" fill="#E45767" />
        <g className="animate-steam-rise">
          <path
            d="M -5 -10 Q -8 -18 -3 -24"
            fill="none"
            stroke="#FFFDF7"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M 5 -9 Q 8 -17 3 -23"
            fill="none"
            stroke="#FFFDF7"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      </g>

      {/* Ceramic Plates on Pass */}
      <g transform="translate(415, 130)">
        <ellipse cx="2" cy="6" rx="18" ry="9" fill="#2A1824" opacity="0.25" />
        <ellipse cx="0" cy="4" rx="18" ry="9" fill="#DFD1B8" />
        <ellipse cx="0" cy="2" rx="17" ry="8" fill="#FFFDF7" />
        <ellipse cx="0" cy="1.5" rx="10" ry="5" fill="#F7BA55" />
        <circle cx="-3" cy="0.5" r="2.5" fill="#2E856E" />
      </g>

      {/* Brass Service Bell */}
      <g transform="translate(495, 131)">
        <ellipse cx="2" cy="7" rx="14" ry="6" fill="#2A1824" opacity="0.28" />
        <ellipse cx="0" cy="5" rx="14" ry="6" fill="#9A571A" />
        <path d="M -11 3 C -11 -9 11 -9 11 3 Z" fill="#F7BA55" />
        <path d="M -7 1 C -6 -5 2 -6 4 -1 Z" fill="#FDE68A" opacity="0.7" />
        <circle cx="0" cy="-7" r="2.5" fill="#FFFDF7" />
      </g>

      {/* Café Regulars Seated at Foreground Table */}
      <g transform="translate(120, 178)">
        <ellipse cx="6" cy="15" rx="70" ry="20" fill="#2A1824" opacity="0.22" />
        <VoxelCustomerSVG
          x={-48}
          y={-14}
          variant={3}
          facing="right"
          served={false}
          isCurrentTarget={true}
          seatIndex={0}
        />
        <VoxelCustomerSVG
          x={48}
          y={-14}
          variant={5}
          facing="left"
          served={true}
          isCurrentTarget={false}
          seatIndex={1}
        />
        {/* Lineless 2.5D Extruded Tabletop */}
        <rect x="-36" y="-8" width="72" height="36" rx="14" fill="#9A6842" />
        <rect x="-36" y="-12" width="72" height="35" rx="14" fill="#DFD1B8" />
        <rect x="-33" y="-10" width="66" height="29" rx="12" fill="#FFFDF7" />
        <ellipse cx="-12" cy="5" rx="9" ry="5.5" fill="#EFE4D2" />
        <circle cx="-12" cy="4" r="4" fill="#6F4E37" />
        <ellipse cx="14" cy="6" rx="10" ry="6" fill="#E8DCC8" />
        <ellipse cx="14" cy="4.5" rx="9.5" ry="5.2" fill="#FFFDF7" />
        <ellipse cx="14" cy="4" rx="6" ry="3.2" fill="#F4A340" />
      </g>
    </svg>
  ));
