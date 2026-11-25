import React from 'react';
import type { PlaceablePropKind } from '../../../utils/roomCustomizationTypes';
import type {
  BuildBrushKind,
  TableBrushSpec,
} from '../../diorama2d/viewer/editor/editorToolTypes';

export function TableMiniSvg({ spec }: { spec: TableBrushSpec }) {
  const w = spec.capacity >= 6 ? 30 : spec.capacity === 4 ? 22 : 16;
  const x = (48 - w) / 2;
  return (
    <svg viewBox="0 0 48 32" className="h-7 w-11">
      <rect x={x} y="9" width={w} height="14" rx="3" fill="#F5E8D0" stroke="#D6A44A" strokeWidth="1.2" />
      <circle cx={x - 4} cy="16" r="2.8" fill="#F59E0B" />
      <circle cx={x + w + 4} cy="16" r="2.8" fill="#F59E0B" />
      {spec.capacity >= 4 && (
        <>
          <circle cx="24" cy="4.5" r="2.6" fill="#F59E0B" />
          <circle cx="24" cy="27.5" r="2.6" fill="#F59E0B" />
        </>
      )}
      {spec.capacity >= 6 && (
        <>
          <circle cx="15" cy="4.5" r="2.4" fill="#F59E0B" />
          <circle cx="33" cy="27.5" r="2.4" fill="#F59E0B" />
        </>
      )}
    </svg>
  );
}

export function PropMiniSvg({
  kind,
  accent,
  secondary,
}: {
  kind: PlaceablePropKind;
  accent: string;
  secondary: string;
}) {
  if (kind === 'PLANTER') {
    return (
      <svg viewBox="0 0 40 32" className="h-7 w-9">
        <path d="M13 18 L27 18 L24 28 L16 28 Z" fill={accent} />
        <circle cx="20" cy="12" r="7" fill={secondary} />
        <circle cx="14" cy="14" r="4.5" fill={secondary} opacity="0.88" />
        <circle cx="26" cy="14" r="4.5" fill={secondary} opacity="0.88" />
      </svg>
    );
  }
  if (kind === 'AQUARIUM_TANK') {
    return (
      <svg viewBox="0 0 40 32" className="h-7 w-9">
        <rect x="6" y="7" width="28" height="16" rx="2" fill={accent} fillOpacity="0.65" stroke="#BAE6FD" strokeWidth="1.4" />
        <rect x="6" y="23" width="28" height="5" rx="1" fill={secondary} />
        <circle cx="16" cy="15" r="2" fill="#FDE047" />
        <circle cx="25" cy="13" r="1.6" fill="#FB923C" />
      </svg>
    );
  }
  if (kind === 'RUG') {
    return (
      <svg viewBox="0 0 40 32" className="h-7 w-9">
        <rect x="5" y="8" width="30" height="16" rx="3" fill={accent} stroke={secondary} strokeWidth="2" />
        <rect x="11" y="12" width="18" height="8" rx="1.5" fill={secondary} fillOpacity="0.7" />
      </svg>
    );
  }
  if (kind === 'PARTITION') {
    return (
      <svg viewBox="0 0 40 32" className="h-7 w-9">
        <rect x="6" y="6" width="8" height="20" rx="1.5" fill={accent} stroke={secondary} strokeWidth="1" />
        <rect x="16" y="6" width="8" height="20" rx="1.5" fill={accent} stroke={secondary} strokeWidth="1" />
        <rect x="26" y="6" width="8" height="20" rx="1.5" fill={accent} stroke={secondary} strokeWidth="1" />
      </svg>
    );
  }
  if (kind === 'LAMP_POST') {
    return (
      <svg viewBox="0 0 40 32" className="h-7 w-9">
        <rect x="18.5" y="11" width="3" height="17" fill={secondary} />
        <circle cx="20" cy="9" r="5.5" fill={accent} />
        <rect x="14" y="26" width="12" height="3" rx="1.5" fill={secondary} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 32" className="h-7 w-9">
      <rect x="6" y="9" width="28" height="10" rx="3" fill={accent} />
      <rect x="8" y="16" width="24" height="9" rx="2.5" fill={secondary} />
    </svg>
  );
}

export function BuildMiniSvg({ kind }: { kind: BuildBrushKind }) {
  if (kind === 'FREE_FLOOR') {
    return (
      <svg viewBox="0 0 44 28" className="h-6 w-10">
        <polygon points="6,15 22,7 38,15 22,22" fill="#34D399" fillOpacity="0.45" stroke="#A7F3D0" strokeWidth="1.4" />
        <polygon points="6,15 22,22 22,25.5 6,18.5" fill="#059669" />
        <polygon points="38,15 22,22 22,25.5 38,18.5" fill="#047857" />
        <path d="M22 4 V9 M19.5 6.5 L22 4 L24.5 6.5" stroke="#FDE68A" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
    );
  }
  if (kind === 'STAIR') {
    return (
      <svg viewBox="0 0 44 28" className="h-6 w-10">
        <path
          d="M7 23 H15 V18 H23 V13 H31 V8 H37 V23 Z"
          fill="#F59E0B"
          fillOpacity="0.42"
          stroke="#FDE68A"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <line x1="9" y1="16" x2="35" y2="5" stroke="#FBBF24" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'SELECT') {
    return (
      <svg viewBox="0 0 44 28" className="h-6 w-10">
        <path
          d="M15 5 L15 22 L20 17.5 L24 23.5 L27 22 L23 16 L29 15.5 Z"
          fill="#FDE68A"
          stroke="#18111C"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === 'WALL') {
    return (
      <svg viewBox="0 0 44 28" className="h-6 w-10">
        <rect x="7" y="8" width="30" height="12" rx="1.5" fill="#D97706" fillOpacity="0.32" stroke="#FDE68A" strokeWidth="1.5" />
        <rect x="6" y="6" width="32" height="3.5" rx="1" fill="#FBBF24" />
        <line x1="16" y1="9.5" x2="16" y2="20" stroke="#FDE68A" strokeOpacity="0.55" strokeWidth="1.1" />
        <line x1="28" y1="9.5" x2="28" y2="20" stroke="#FDE68A" strokeOpacity="0.55" strokeWidth="1.1" />
      </svg>
    );
  }
  if (kind === 'WINDOW') {
    return (
      <svg viewBox="0 0 44 28" className="h-6 w-10">
        <rect x="11" y="5" width="22" height="17" rx="2" fill="#FEF3C7" fillOpacity="0.32" stroke="#FDE68A" strokeWidth="1.5" />
        <line x1="22" y1="5" x2="22" y2="22" stroke="#FDE68A" strokeWidth="1.3" />
        <line x1="11" y1="13.5" x2="33" y2="13.5" stroke="#FDE68A" strokeWidth="1.3" />
        <rect x="9" y="21.5" width="26" height="2.5" rx="1" fill="#FBBF24" />
      </svg>
    );
  }
  if (kind === 'ARCHWAY') {
    return (
      <svg viewBox="0 0 44 28" className="h-6 w-10">
        <path d="M8 23 V6 H36 V23 H28 V14 A6 6 0 0 0 16 14 V23 Z" fill="#D97706" fillOpacity="0.32" stroke="#FDE68A" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M16 23 V14 A6 6 0 0 1 28 14 V23" fill="none" stroke="#FBBF24" strokeWidth="1.7" />
      </svg>
    );
  }
  if (kind === 'ADD_ROOM') {
    return (
      <svg viewBox="0 0 44 28" className="h-6 w-10">
        <path d="M7 7 H25 V14 H37 V23 H7 Z" fill="#34D399" fillOpacity="0.35" stroke="#6EE7B7" strokeWidth="1.5" />
        <path d="M31 5 V11 M28 8 H34" stroke="#A7F3D0" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'CARVE_ROOM') {
    return (
      <svg viewBox="0 0 44 28" className="h-6 w-10">
        <path d="M7 7 H37 V23 H24 V15 H7 Z" fill="#FB7185" fillOpacity="0.28" stroke="#FDA4AF" strokeWidth="1.5" />
        <rect x="8" y="16" width="13" height="7" rx="1.5" fill="none" stroke="#FB7185" strokeWidth="1.4" strokeDasharray="2.5 2" />
      </svg>
    );
  }
  if (kind === 'RAISED_DECK') {
    return (
      <svg viewBox="0 0 44 28" className="h-6 w-10">
        <polygon points="8,16 22,8 36,16 22,22" fill="#C084FC" fillOpacity="0.65" stroke="#E9D5FF" strokeWidth="1.3" />
        <polygon points="8,16 22,22 22,26 8,20" fill="#7E22CE" />
        <polygon points="36,16 22,22 22,26 36,20" fill="#581C87" />
      </svg>
    );
  }
  if (kind === 'SUNKEN_BAY') {
    return (
      <svg viewBox="0 0 44 28" className="h-6 w-10">
        <polygon points="6,11 22,5 38,11 22,19" fill="#0EA5E9" fillOpacity="0.3" stroke="#7DD3FC" strokeWidth="1.3" />
        <polygon points="12,13 22,9 32,13 22,17" fill="#0369A1" stroke="#38BDF8" strokeWidth="1" />
      </svg>
    );
  }
  if (kind === 'MEZZ_WING') {
    return (
      <svg viewBox="0 0 44 28" className="h-6 w-10">
        <rect x="6" y="13" width="18" height="11" rx="2" fill="#34D399" fillOpacity="0.35" stroke="#6EE7B7" strokeWidth="1.2" />
        <rect x="20" y="5" width="18" height="11" rx="2" fill="#10B981" fillOpacity="0.7" stroke="#A7F3D0" strokeWidth="1.3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 44 28" className="h-6 w-10">
      <rect x="7" y="11" width="14" height="12" rx="2" fill="#34D399" fillOpacity="0.4" stroke="#6EE7B7" strokeWidth="1.2" />
      <rect x="23" y="11" width="14" height="12" rx="2" fill="#34D399" fillOpacity="0.4" stroke="#6EE7B7" strokeWidth="1.2" />
      <path d="M18 22 L18 14 A4 4 0 0 1 26 14 L26 22" fill="none" stroke="#FDE68A" strokeWidth="1.8" />
    </svg>
  );
}
