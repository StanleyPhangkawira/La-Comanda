import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { TableSlot } from '../../../types/game';
import type { CustomRoomLayout } from '../../../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../../../utils/roomCustomizationTypes';
import {
  PaintArcSwatch,
  PaintArcTarget,
  resolveContextualPaintSwatches,
} from '../../../utils/editor/paintContextSwatches';
import { getCachedFloorSwatchPreviewUri } from './EditorMaterialPreviewStrip';

export interface EditorPaintSwatchArcProps {
  anchor: {
    target: PaintArcTarget;
    screenX: number;
    screenY: number;
  } | null;
  slots: readonly TableSlot[];
  extra: RoomCustomizationExtra;
  customLayout?: CustomRoomLayout | null;
  isOrbiting: boolean;
  onApplySwatch: (swatch: PaintArcSwatch) => void;
  onClose: () => void;
}

function SwatchDotGraphic({ swatch }: { swatch: PaintArcSwatch }) {
  if (swatch.patternHint === 'CANDLE') {
    return (
      <span
        className="flex h-full w-full items-center justify-center rounded-full"
        style={{
          background: `radial-gradient(circle at 35% 30%, ${swatch.primaryHex}, ${swatch.secondaryHex ?? '#D97706'})`,
        }}
      >
        <Sparkles className="h-3.5 w-3.5 text-[#1E130A]" />
      </span>
    );
  }
  if (swatch.patternHint === 'BRICK') {
    return (
      <span
        className="block h-full w-full rounded-full"
        style={{
          backgroundColor: swatch.primaryHex,
          backgroundImage: `linear-gradient(90deg, transparent 48%, ${swatch.secondaryHex ?? 'rgba(0,0,0,0.28)'} 48%, ${swatch.secondaryHex ?? 'rgba(0,0,0,0.28)'} 54%, transparent 54%), linear-gradient(0deg, transparent 46%, ${swatch.secondaryHex ?? 'rgba(0,0,0,0.28)'} 46%, ${swatch.secondaryHex ?? 'rgba(0,0,0,0.28)'} 54%, transparent 54%)`,
          backgroundSize: '12px 10px',
        }}
      />
    );
  }
  if (swatch.patternHint === 'TILE') {
    const floorPreviewUri =
      swatch.payload.kind === 'ROOM_MAT' && swatch.payload.category === 'FLOOR'
        ? getCachedFloorSwatchPreviewUri(swatch.payload.swatchId)
        : swatch.payload.kind === 'ELEV_FLOOR_MAT'
        ? getCachedFloorSwatchPreviewUri(swatch.payload.swatchId)
        : null;
    if (floorPreviewUri) {
      return (
        <span className="block h-full w-full overflow-hidden rounded-full">
          <img
            src={floorPreviewUri}
            alt=""
            draggable={false}
            className="h-full w-full scale-125 object-cover"
          />
        </span>
      );
    }
    return (
      <span
        className="block h-full w-full rounded-full"
        style={{
          backgroundColor: swatch.primaryHex,
          backgroundImage: `linear-gradient(45deg, ${swatch.secondaryHex ?? '#FFF8EB'} 25%, transparent 25%, transparent 75%, ${swatch.secondaryHex ?? '#FFF8EB'} 75%), linear-gradient(45deg, ${swatch.secondaryHex ?? '#FFF8EB'} 25%, transparent 25%, transparent 75%, ${swatch.secondaryHex ?? '#FFF8EB'} 75%)`,
          backgroundSize: '10px 10px',
          backgroundPosition: '0 0, 5px 5px',
        }}
      />
    );
  }
  if (swatch.patternHint === 'SPLIT' && swatch.secondaryHex) {
    return (
      <span
        className="block h-full w-full rounded-full"
        style={{
          background: `linear-gradient(135deg, ${swatch.primaryHex} 52%, ${swatch.secondaryHex} 52%)`,
        }}
      />
    );
  }
  return (
    <span
      className="block h-full w-full rounded-full"
      style={{ backgroundColor: swatch.primaryHex }}
    />
  );
}

/**
 * Tiny Glade-inspired curved floating arc of circular swatch dots that blooms right beside
 * whichever object the player clicks in Paint mode — zero drawers, pure visual swatches!
 */
export const EditorPaintSwatchArc: React.FC<EditorPaintSwatchArcProps> = ({
  anchor,
  slots,
  extra,
  customLayout,
  isOrbiting,
  onApplySwatch,
}) => {
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [activeTabIdx, setActiveTabIdx] = useState(0);

  useEffect(() => {
    setHoveredLabel(null);
    setActiveTabIdx(0);
  }, [anchor]);

  if (!anchor || isOrbiting) return null;

  const palette = resolveContextualPaintSwatches(anchor.target, slots, extra, customLayout);
  if (!palette) return null;
  const activeTab = palette.tabs?.[activeTabIdx] ?? null;
  const outerRing = activeTab ? activeTab.outer : palette.outer;
  const innerRing = activeTab ? activeTab.inner : palette.inner;
  if (outerRing.length === 0 && innerRing.length === 0) {
    return null;
  }

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;

  // Keep arc centered cleanly around the clicked object while staying clear of screen edges & bottom dock
  const cx = Math.max(155, Math.min(vw - 155, anchor.screenX));
  const cy = Math.max(150, Math.min(vh - 175, anchor.screenY));
  // Curve smoothly along the right/bottom crescent (or flip left if near right screen edge)
  const flipLeft = cx > vw * 0.66;

  const renderArcRing = (
    items: PaintArcSwatch[],
    radius: number,
    startDeg: number,
    endDeg: number
  ) => {
    const count = items.length;
    if (count === 0) return null;
    return items.map((sw, idx) => {
      const frac = count === 1 ? 0.5 : idx / (count - 1);
      const deg = startDeg + frac * (endDeg - startDeg);
      const rad = (deg * Math.PI) / 180;
      const dx = Math.cos(rad) * radius * (flipLeft ? -1 : 1);
      const dy = Math.sin(rad) * radius;

      return (
        <button
          key={sw.id}
          type="button"
          title={sw.label}
          onMouseEnter={() => setHoveredLabel(sw.label)}
          onMouseLeave={() => setHoveredLabel(null)}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onApplySwatch(sw);
          }}
          style={{
            left: `${cx + dx}px`,
            top: `${cy + dy}px`,
          }}
          className={`pointer-events-auto fixed -translate-x-1/2 -translate-y-1/2 rounded-full p-[2px] shadow-[0_6px_16px_rgba(8,4,14,0.55)] transition-transform duration-150 hover:z-50 hover:scale-125 active:scale-95 ${
            sw.active
              ? 'z-40 h-8 w-8 ring-[2.5px] ring-white'
              : 'z-30 h-7 w-7 ring-1 ring-white/55 hover:ring-white'
          }`}
        >
          <SwatchDotGraphic swatch={sw} />
        </button>
      );
    });
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-40">
      {/* Subtle hovered swatch name pill + contextual floor/trim/support tab bar */}
      <div
        style={{
          left: `${cx}px`,
          top: `${Math.max(58, cy - (palette.tabs ? 136 : 118))}px`,
        }}
        className="fixed flex -translate-x-1/2 flex-col items-center gap-1"
      >
        <div className="rounded-full border border-white/20 bg-[#18111C]/90 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-[#FFF8E7] shadow-md backdrop-blur-sm">
          {hoveredLabel ?? palette.title}
        </div>
        {palette.tabs && palette.tabs.length > 1 && (
          <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/15 bg-[#18111C]/92 p-0.5 shadow-md backdrop-blur-sm">
            {palette.tabs.map((tab, idx) => (
              <button
                key={tab.id}
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setHoveredLabel(null);
                  setActiveTabIdx(idx);
                }}
                className={`rounded-full px-2 py-0.5 text-[9px] font-bold transition-colors ${
                  idx === activeTabIdx
                    ? 'bg-amber-400 text-[#1E130A]'
                    : 'text-[#FFF8E7]/75 hover:bg-white/10'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Outer curved swatch arc (widens cleanly for 12–14 floor designs) */}
      {renderArcRing(
        outerRing,
        outerRing.length > 10 ? 132 : 118,
        outerRing.length > 10 ? -78 : -58,
        outerRing.length > 10 ? 148 : 128
      )}

      {/* Inner concentric curved swatch arc (upgraded floors, tints, trims, wood finishes) */}
      {innerRing.length > 0 &&
        renderArcRing(
          innerRing,
          innerRing.length > 8 ? 90 : 80,
          innerRing.length > 8 ? -68 : -32,
          innerRing.length > 8 ? 138 : 108
        )}
    </div>
  );
};
