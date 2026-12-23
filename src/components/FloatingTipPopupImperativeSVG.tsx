import React, { useEffect, useRef } from 'react';
import { BISTRO_COLOR_THEMES } from '../engine/tableProgression';
import { FloatingTipPopup, SmokePuffParticle } from '../engine/floatingPopups';
import type { FloorSimStore } from '../state/floorSimStore';
import { useFloorSimAdaptiveSelector } from '../state/useFloorSimSelector';
import { subscribeMasterFrame } from '../utils/masterFrameLoop';
import type { DioramaRoomSize } from './diorama2d/dioramaPerspective';
import { useRoomProjection } from './diorama2d/perspective/RoomProjectionContext';
import { PUFF_LOBES } from './SmokePuffLayerSVG';
import { FloatingNumberText, hashPopupSeed } from './FloatingTipPopupSVG';

const SPARKLE_BURST_DIRS = [
  { dx: -38, dy: -22, size: 1.05 },
  { dx: 40, dy: -18, size: 0.95 },
  { dx: -24, dy: 16, size: 0.78 },
  { dx: 28, dy: 14, size: 0.82 },
] as const;

const CLEAN_STARS = [
  { dx: -32, dy: -6, s: 1.15, color: '#FEF08A' },
  { dx: 30, dy: -10, s: 1.08, color: '#A7F3D0' },
  { dx: 0, dy: -22, s: 1.32, color: '#FFFBEB' },
  { dx: -18, dy: 12, s: 0.88, color: '#6EE7B7' },
  { dx: 20, dy: 10, s: 0.92, color: '#FDE047' },
] as const;

interface PopupMeta {
  id: string;
  px: number;
  py: number;
  variant: FloatingTipPopup['variant'];
  label: string;
  colorId?: FloatingTipPopup['colorId'];
  tone?: FloatingTipPopup['tone'];
  icon?: FloatingTipPopup['icon'];
  durationSec: number;
}

interface PuffMeta {
  id: string;
  px: number;
  py: number;
  scale: number;
  durationSec: number;
}

function sameIds<T extends { id: string }>(a: T[], b: T[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].id !== b[i].id) return false;
  }
  return true;
}

function computePopupTransformAndOpacity(
  popup: FloatingTipPopup,
  px: number,
  py: number
): { transform: string; opacity: number } {
  const progress = Math.min(1, Math.max(0, popup.elapsedSec / Math.max(0.1, popup.durationSec)));
  if (popup.variant === 'CLEAN_SPARKLE') {
    const easeOut = 1 - Math.pow(1 - progress, 3);
    const spOpacity =
      progress < 0.14 ? progress / 0.14 : Math.max(0, 1 - Math.pow((progress - 0.14) / 0.86, 1.6));
    const scale = 0.78 + easeOut * 0.42;
    return {
      transform: `translate(${px.toFixed(1)}, ${(py - 16 * easeOut).toFixed(1)}) scale(${scale.toFixed(3)})`,
      opacity: spOpacity,
    };
  }

  const seed = hashPopupSeed(popup.id);
  const seedSign = seed % 2 === 0 ? 1 : -1;
  const easeOutQuart = 1 - Math.pow(1 - progress, 4);
  const riseY = -64 * easeOutQuart;
  const driftX =
    popup.variant === 'ALERT'
      ? Math.sin(progress * Math.PI * 12) * Math.max(0, 1 - progress / 0.34) * 7
      : Math.sin(progress * Math.PI * 1.8) * 6.5 * seedSign;

  let scaleX = 1;
  let scaleY = 1;
  if (progress < 0.13) {
    const p = progress / 0.13;
    const ease = 1 - Math.pow(1 - p, 3);
    scaleX = 0.42 + ease * 0.84;
    scaleY = 0.56 + ease * 0.74;
  } else if (progress < 0.28) {
    const p = (progress - 0.13) / 0.15;
    const rebound = Math.sin(p * Math.PI);
    scaleX = 1.26 - p * 0.26 + rebound * 0.04;
    scaleY = 1.3 - p * 0.3 - rebound * 0.06;
  } else if (progress < 0.7) {
    const p = (progress - 0.28) / 0.42;
    const gentle = 1 + p * 0.04;
    scaleX = gentle;
    scaleY = gentle;
  } else {
    const p = (progress - 0.7) / 0.3;
    const lift = 1.04 + p * 0.09;
    scaleX = lift;
    scaleY = lift;
  }

  const rotDeg =
    popup.variant === 'ALERT'
      ? Math.sin(progress * Math.PI * 10) * Math.max(0, 1 - progress / 0.34) * 6
      : seedSign *
        (progress < 0.24
          ? (1 - progress / 0.24) * 7.5
          : Math.sin((progress - 0.24) * Math.PI * 1.35) * 2.2);

  let opacity = 1;
  if (progress < 0.06) opacity = progress / 0.06;
  else if (progress > 0.68) opacity = Math.max(0, 1 - Math.pow((progress - 0.68) / 0.32, 1.55));

  return {
    transform: `translate(${(px + driftX).toFixed(1)}, ${(py + riseY).toFixed(1)}) rotate(${rotDeg.toFixed(2)}) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`,
    opacity,
  };
}

/**
 * 60–120fps imperative floating popups & smoke puffs layer:
 * - React ONLY reconciles when popup/puff IDs are added or removed (0Hz during flight!).
 * - Master frame `OVERLAY` phase drives per-frame transform/opacity mutations directly
 *   on SVG `<g>` refs for buttery native-refresh motion with zero React overhead.
 */
export const DioramaImperativePopupsAndPuffsSVG: React.FC<{
  floorSimStore: FloorSimStore;
  roomSize: DioramaRoomSize;
  hidden: boolean;
}> = React.memo(({ floorSimStore, roomSize, hidden }) => {
  const proj = useRoomProjection();
  const projRef = useRef(proj);
  projRef.current = proj;
  const roomSizeRef = useRef(roomSize);
  roomSizeRef.current = roomSize;

  const popupNodesRef = useRef<Map<string, SVGGElement>>(new Map());
  const puffNodesRef = useRef<Map<string, SVGGElement>>(new Map());
  const popupProjCacheRef = useRef<Map<string, { px: number; py: number }>>(new Map());
  const puffProjCacheRef = useRef<Map<string, { px: number; py: number; scale: number }>>(
    new Map()
  );

  // Only re-render React when the set of active popup/puff IDs actually changes!
  const activeBundle = useFloorSimAdaptiveSelector(
    floorSimStore,
    (s): { popups: PopupMeta[]; puffs: PuffMeta[] } => {
      if (hidden || (s.floatingPopups.length === 0 && s.smokePuffs.length === 0)) {
        return EMPTY_BUNDLE;
      }
      const popups: PopupMeta[] = s.floatingPopups.map((pop) => {
        const pp = projRef.current.projectFloor(pop.x, pop.y, roomSizeRef.current);
        return {
          id: pop.id,
          px: pp.x,
          py: pp.y,
          variant: pop.variant,
          label: pop.label,
          colorId: pop.colorId,
          tone: pop.tone,
          icon: pop.icon,
          durationSec: pop.durationSec,
        };
      });
      const puffs: PuffMeta[] = s.smokePuffs.map((puff) => {
        const pp = projRef.current.projectFloor(puff.x, puff.y, roomSizeRef.current);
        return {
          id: puff.id,
          px: pp.x,
          py: pp.y,
          scale: puff.scale * pp.scale,
          durationSec: puff.durationSec,
        };
      });
      return { popups, puffs };
    },
    (prev, next) =>
      prev.floatingPopups.length !== next.floatingPopups.length ||
      prev.smokePuffs.length !== next.smokePuffs.length ||
      !sameIds(prev.floatingPopups, next.floatingPopups) ||
      !sameIds(prev.smokePuffs, next.smokePuffs)
        ? 0
        : Number.POSITIVE_INFINITY,
    (a, b) => sameIds(a.popups, b.popups) && sameIds(a.puffs, b.puffs)
  );

  // Keep projected coords fresh when projectionRev / activeBundle updates
  popupProjCacheRef.current.clear();
  for (const p of activeBundle.popups) {
    popupProjCacheRef.current.set(p.id, { px: p.px, py: p.py });
  }
  puffProjCacheRef.current.clear();
  for (const pf of activeBundle.puffs) {
    puffProjCacheRef.current.set(pf.id, { px: pf.px, py: pf.py, scale: pf.scale });
  }

  const hasActive =
    !hidden && (activeBundle.popups.length > 0 || activeBundle.puffs.length > 0);

  useEffect(() => {
    if (!hasActive) return;

    const syncFrame = () => {
      const live = floorSimStore.getState();
      const popNodes = popupNodesRef.current;
      const popCache = popupProjCacheRef.current;
      for (let i = 0; i < live.floatingPopups.length; i++) {
        const pop = live.floatingPopups[i];
        const el = popNodes.get(pop.id);
        if (!el) continue;
        let coords = popCache.get(pop.id);
        if (!coords) {
          const pp = projRef.current.projectFloor(pop.x, pop.y, roomSizeRef.current);
          coords = { px: pp.x, py: pp.y };
          popCache.set(pop.id, coords);
        }
        const { transform, opacity } = computePopupTransformAndOpacity(pop, coords.px, coords.py);
        el.setAttribute('transform', transform);
        el.setAttribute('opacity', opacity.toFixed(3));
      }

      const puffNodes = puffNodesRef.current;
      const puffCache = puffProjCacheRef.current;
      for (let i = 0; i < live.smokePuffs.length; i++) {
        const puff = live.smokePuffs[i];
        const el = puffNodes.get(puff.id);
        if (!el) continue;
        let coords = puffCache.get(puff.id);
        if (!coords) {
          const pp = projRef.current.projectFloor(puff.x, puff.y, roomSizeRef.current);
          coords = { px: pp.x, py: pp.y, scale: puff.scale * pp.scale };
          puffCache.set(puff.id, coords);
        }
        const t = Math.min(1, Math.max(0, puff.elapsedSec / Math.max(0.1, puff.durationSec)));
        const easeOut = 1 - Math.pow(1 - t, 3);
        const opacity = t < 0.1 ? t / 0.1 : Math.max(0, 1 - Math.pow((t - 0.1) / 0.9, 1.5));
        const sc = coords.scale * (0.62 + easeOut * 0.8);
        const liftY = -24 * easeOut;
        el.setAttribute(
          'transform',
          `translate(${coords.px.toFixed(1)}, ${(coords.py + liftY).toFixed(1)}) scale(${sc.toFixed(3)})`
        );
        el.setAttribute('opacity', opacity.toFixed(3));
      }
    };

    syncFrame();
    return subscribeMasterFrame('OVERLAY', syncFrame);
  }, [hasActive, floorSimStore, activeBundle]);

  if (!hasActive) return null;

  return (
    <g pointerEvents="none">
      {activeBundle.puffs.map((puff) => (
        <g
          key={puff.id}
          ref={(el) => {
            if (el) puffNodesRef.current.set(puff.id, el);
            else puffNodesRef.current.delete(puff.id);
          }}
          transform={`translate(${puff.px.toFixed(1)}, ${puff.py.toFixed(1)}) scale(${(puff.scale * 0.62).toFixed(3)})`}
          opacity="0"
        >
          {PUFF_LOBES.map((lobe, idx) => {
            const lx = Math.cos(lobe.angle) * lobe.dist * 0.86;
            const ly = Math.sin(lobe.angle) * lobe.dist * 0.86;
            return (
              <g key={idx}>
                <circle cx={lx} cy={ly + 2} r={lobe.r} fill="#CBD5E1" fillOpacity="0.9" />
                <circle cx={lx} cy={ly} r={lobe.r * 0.92} fill="#F8FAFC" />
              </g>
            );
          })}
          <circle cx="0" cy="2" r="22" fill="#D6D3D1" />
          <circle cx="0" cy="-1" r="20" fill="#FFFDF7" />
          <path d="M -18 -14 Q -24 -22 -14 -28" fill="none" stroke="#E2E8F0" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M 18 -12 Q 25 -20 15 -27" fill="none" stroke="#E2E8F0" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ))}

      {activeBundle.popups.map((popup) => (
        <g
          key={popup.id}
          ref={(el) => {
            if (el) popupNodesRef.current.set(popup.id, el);
            else popupNodesRef.current.delete(popup.id);
          }}
          transform={`translate(${popup.px.toFixed(1)}, ${popup.py.toFixed(1)})`}
          opacity="0"
        >
          <StaticPopupVisual popup={popup} />
        </g>
      ))}
    </g>
  );
});

const EMPTY_BUNDLE: { popups: PopupMeta[]; puffs: PuffMeta[] } = { popups: [], puffs: [] };

const StaticPopupVisual: React.FC<{ popup: PopupMeta }> = React.memo(({ popup }) => {
  if (popup.variant === 'CLEAN_SPARKLE') {
    return (
      <g>
        <ellipse cx="0" cy="0" rx="44" ry="24" fill="none" stroke="#A7F3D0" strokeWidth="2.8" strokeOpacity="0.6" />
        {CLEAN_STARS.map((st, idx) => (
          <g key={idx} transform={`translate(${st.dx}, ${st.dy}) scale(${st.s})`}>
            <path d="M 0 -10 L 2.4 -2.4 L 10 0 L 2.4 2.4 L 0 10 L -2.4 2.4 L -10 0 L -2.4 -2.4 Z" fill={st.color} stroke="#FFFFFF" strokeWidth="0.9" />
          </g>
        ))}
      </g>
    );
  }

  if (popup.variant === 'SEAT_MATCH') {
    const theme = popup.colorId ? BISTRO_COLOR_THEMES[popup.colorId] : BISTRO_COLOR_THEMES.GOLD;
    return (
      <g>
        {SPARKLE_BURST_DIRS.slice(0, 3).map((sp, idx) => (
          <g key={idx} transform={`translate(${sp.dx}, ${sp.dy}) scale(${sp.size})`} className="animate-seat-hover-sparkle">
            <path d="M 0 -8.5 L 2.2 -2.2 L 8.5 0 L 2.2 2.2 L 0 8.5 L -2.2 2.2 L -8.5 0 L -2.2 -2.2 Z" fill={idx % 2 === 0 ? '#FEF08A' : theme.clothHex} stroke="#FFFFFF" strokeWidth="0.9" />
          </g>
        ))}
        <FloatingNumberText label={popup.label} y={10} fontSize={32} fill={theme.clothHex} outlineColor="#FFFDF7" outerHaloColor={theme.darkHex} shadowColor={theme.darkHex} />
      </g>
    );
  }

  if (popup.variant === 'CHECKOUT') {
    return (
      <g>
        {SPARKLE_BURST_DIRS.map((sp, idx) => (
          <g key={idx} transform={`translate(${sp.dx}, ${sp.dy}) scale(${sp.size})`} className="animate-seat-hover-sparkle">
            <path d="M 0 -8.5 L 2.2 -2.2 L 8.5 0 L 2.2 2.2 L 0 8.5 L -2.2 2.2 L -8.5 0 L -2.2 -2.2 Z" fill={idx % 2 === 0 ? '#FEF08A' : '#6EE7B7'} stroke="#FFFFFF" strokeWidth="0.9" />
          </g>
        ))}
        <FloatingNumberText label={popup.label} y={11} fontSize={36} fill="url(#tip-grad-checkout)" outlineColor="#064E3B" shadowColor="#052E16" letterSpacing={-0.6} />
      </g>
    );
  }

  if (popup.variant === 'ALERT') {
    return (
      <FloatingNumberText label={popup.label} y={10} fontSize={32} fill="url(#tip-grad-alert)" outlineColor="#881337" shadowColor="#4C0519" />
    );
  }

  const tone = popup.tone ?? 'green';
  const fillUrl = tone === 'heart' ? 'url(#tip-grad-heart)' : tone === 'gold' ? 'url(#tip-grad-gold)' : 'url(#tip-grad-checkout)';
  const outlineColor = tone === 'heart' ? '#881337' : tone === 'gold' ? '#78350F' : '#064E3B';
  const shadowColor = tone === 'heart' ? '#4C0519' : tone === 'gold' ? '#451A03' : '#052E16';
  const hasIcon = popup.icon && popup.icon !== 'none';
  const fontSize = popup.icon === 'coin' ? 32 : 30;
  const estTextW = Math.max(24, popup.label.length * (fontSize * 0.56));
  const iconOffsetX = hasIcon ? -(estTextW / 2 + 15) : 0;
  const textOffsetX = hasIcon ? 14 : 0;

  return (
    <g>
      {popup.icon === 'heart' && (
        <g transform={`translate(${iconOffsetX.toFixed(1)}, 0) scale(1.22)`}>
          <path d="M 0 8 C -1.5 6.5 -10 1 -10 -4.5 C -10 -8 -7 -10.5 -3.8 -10.5 C -1.7 -10.5 -0.4 -9.3 0 -8.2 C 0.4 -9.3 1.7 -10.5 3.8 -10.5 C 7 -10.5 10 -8 10 -4.5 C 10 1 1.5 6.5 0 8 Z" fill="#FB7185" stroke="#881337" strokeWidth="2.4" strokeLinejoin="round" />
        </g>
      )}
      {popup.icon === 'coin' && (
        <g transform={`translate(${iconOffsetX.toFixed(1)}, 0) scale(1.22)`}>
          <circle cx="0" cy="0.5" r="10" fill="#B45309" stroke="#78350F" strokeWidth="2.2" />
          <circle cx="0" cy="-1.2" r="9.4" fill="#FDE047" stroke="#92400E" strokeWidth="1.8" />
        </g>
      )}
      {popup.icon === 'star' && (
        <g transform={`translate(${iconOffsetX.toFixed(1)}, -1) scale(1.42)`}>
          <path d="M 0 -7.5 L 2.2 -2.2 L 7.8 -1.8 L 3.4 1.8 L 4.8 7.2 L 0 4.2 L -4.8 7.2 L -3.4 1.8 L -7.8 -1.8 L -2.2 -2.2 Z" fill="#FEF08A" stroke="#92400E" strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      )}
      <FloatingNumberText label={popup.label} x={textOffsetX} y={10} fontSize={fontSize} fill={fillUrl} outlineColor={outlineColor} shadowColor={shadowColor} />
    </g>
  );
});
