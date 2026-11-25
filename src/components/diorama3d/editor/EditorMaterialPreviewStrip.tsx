import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CrossWorldMaterialCategory,
  CrossWorldMaterialSwatch,
  getCrossWorldMaterialById,
} from '../../../utils/editor/crossWorldMaterials';
import {
  getDioramaThemeById,
  getDioramaThemeForWorld,
} from '../../diorama2d/diorama2dThemes';
import { FloorProjectorDelegate } from '../../diorama2d/dioramaPerspective';
import { RoomProjectionProvider } from '../../diorama2d/perspective/RoomProjectionContext';
import { PaintBrushSpec } from '../../diorama2d/viewer/editor/editorToolTypes';
import { renderCenterRugByWorld } from '../../diorama2d/floors/centerRugsByWorld';
import { renderProjectedWaitingCarpetByWorld } from '../../diorama2d/floors/waitingCarpetsByWorld';
import { World1SeamlessFloorTileSvg } from '../World1FloorAssetSvg';

const PREVIEW_FLAT_PROJECTOR: FloorProjectorDelegate = {
  projectFloor: (x, y) => ({ x, y, scale: 1, p: 0.5, t: 0.5 }),
  unprojectFloor: (x, y) => ({ x, y }),
};
const PREVIEW_FLAT_OVERRIDES = { projector: PREVIEW_FLAT_PROJECTOR, customLayout: null };
const PREVIEW_WAITING_SLOTS = [278, 372, 466, 560, 654] as const;

const svgPreviewDataUriCache = new Map<string, string>();

function getCachedSvgDataUri(cacheKey: string, renderElement: () => React.ReactElement): string {
  const existing = svgPreviewDataUriCache.get(cacheKey);
  if (existing) return existing;
  let markup = renderToStaticMarkup(renderElement());
  if (!markup.includes('xmlns=')) {
    markup = markup.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  svgPreviewDataUriCache.set(cacheKey, uri);
  return uri;
}

function resolveThemeForSwatch(sw: CrossWorldMaterialSwatch) {
  if (sw.sourceWorld >= 1 && sw.sourceWorld <= 12) {
    return getDioramaThemeForWorld(sw.sourceWorld);
  }
  if (sw.id.includes('abyss')) return getDioramaThemeById('underwater');
  if (sw.id.includes('neon')) return getDioramaThemeById('neon');
  if (sw.id.includes('rooftop')) return getDioramaThemeById('rooftop');
  if (sw.id.includes('futuristic')) return getDioramaThemeById('futuristic');
  return getDioramaThemeForWorld(1);
}

/** Renders & caches a crisp miniature SVG data URI of any Base or Upgraded world floor pattern. */
export function getCachedFloorSwatchPreviewUri(swatchId: string): string | null {
  const swatch = getCrossWorldMaterialById(swatchId);
  if (!swatch || swatch.category !== 'FLOOR') return null;
  return getCachedSvgDataUri(`floor:${swatch.id}`, () => {
    const theme = resolveThemeForSwatch(swatch);
    return (
      <RoomProjectionProvider env={{ projector: PREVIEW_FLAT_PROJECTOR, customLayout: null }}>
        <World1SeamlessFloorTileSvg
          theme={theme}
          roomSize="STANDARD"
          isFloorUpgraded={Boolean(swatch.isUpgraded)}
          isCarpetUpgraded={false}
        />
      </RoomProjectionProvider>
    );
  });
}

const FloorPatternMiniPreview: React.FC<{ swatch: CrossWorldMaterialSwatch }> = React.memo(
  ({ swatch }) => {
    const src = getCachedFloorSwatchPreviewUri(swatch.id) ?? '';
    return (
      <span className="relative block h-9 w-12 overflow-hidden rounded-lg border border-white/30 shadow-inner">
        <img
          src={src}
          alt=""
          draggable={false}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }
);
FloorPatternMiniPreview.displayName = 'FloorPatternMiniPreview';

const WallSwatchMiniPreview: React.FC<{ swatch: CrossWorldMaterialSwatch }> = React.memo(
  ({ swatch }) => (
    <span className="relative block h-9 w-12 overflow-hidden rounded-lg border border-white/30 shadow-inner">
      <svg viewBox="0 0 48 36" className="h-full w-full">
        {/* Upper wall */}
        <rect x="0" y="0" width="48" height="22" fill={swatch.primaryHex} />
        {/* Crown trim */}
        <rect x="0" y="0" width="48" height="3" fill={swatch.trimHex} fillOpacity="0.85" />
        {/* Chair rail */}
        <rect x="0" y="21" width="48" height="2.5" fill={swatch.trimHex} />
        {/* Wainscoting lower wall */}
        <rect x="0" y="23.5" width="48" height="12.5" fill={swatch.secondaryHex} />
        <line x1="16" y1="24" x2="16" y2="36" stroke={swatch.trimHex} strokeOpacity="0.35" strokeWidth="1" />
        <line x1="32" y1="24" x2="32" y2="36" stroke={swatch.trimHex} strokeOpacity="0.35" strokeWidth="1" />
      </svg>
    </span>
  )
);
WallSwatchMiniPreview.displayName = 'WallSwatchMiniPreview';

const TableChairMiniPreview: React.FC<{ swatch: CrossWorldMaterialSwatch }> = React.memo(
  ({ swatch }) => (
    <span className="relative block h-9 w-12 overflow-hidden rounded-lg border border-white/30 bg-[#1B1410]/70 shadow-inner">
      <svg viewBox="0 0 48 36" className="h-full w-full">
        {/* Paired chairs */}
        <rect x="4" y="12" width="7" height="12" rx="2" fill={swatch.trimHex} />
        <rect x="37" y="12" width="7" height="12" rx="2" fill={swatch.trimHex} />
        {/* Table apron & top */}
        <rect x="13" y="11" width="22" height="16" rx="4" fill={swatch.secondaryHex} />
        <rect x="13" y="9" width="22" height="14" rx="4" fill={swatch.primaryHex} stroke="#FFF8E7" strokeOpacity="0.35" strokeWidth="1" />
      </svg>
    </span>
  )
);
TableChairMiniPreview.displayName = 'TableChairMiniPreview';

const RugMiniPreview: React.FC<{ swatch: CrossWorldMaterialSwatch }> = React.memo(
  ({ swatch }) => {
    const src = getCachedSvgDataUri(`rug:${swatch.id}`, () => {
      const theme = resolveThemeForSwatch(swatch);
      return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="-320 -220 640 440">
          {renderCenterRugByWorld(theme, 'STANDARD', 0, 0, PREVIEW_FLAT_OVERRIDES)}
        </svg>
      );
    });
    return (
      <span className="relative block h-9 w-12 overflow-hidden rounded-lg border border-white/30 bg-[#1B1410]/70 shadow-inner">
        <img src={src} alt="" draggable={false} className="h-full w-full object-contain" />
      </span>
    );
  }
);
RugMiniPreview.displayName = 'RugMiniPreview';

const WaitingLineMiniPreview: React.FC<{ swatch: CrossWorldMaterialSwatch }> = React.memo(
  ({ swatch }) => {
    const src = getCachedSvgDataUri(`waiting:${swatch.id}`, () => {
      const theme = resolveThemeForSwatch(swatch);
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="-8 80 240 640"
          preserveAspectRatio="xMidYMid meet"
        >
          {renderProjectedWaitingCarpetByWorld(
            theme,
            'STANDARD',
            PREVIEW_WAITING_SLOTS,
            true,
            PREVIEW_FLAT_OVERRIDES,
            null
          )}
        </svg>
      );
    });
    return (
      <span className="relative block h-9 w-12 overflow-hidden rounded-lg border border-white/30 bg-[#1B1410]/70 shadow-inner">
        <img src={src} alt="" draggable={false} className="h-full w-full object-contain" />
      </span>
    );
  }
);
WaitingLineMiniPreview.displayName = 'WaitingLineMiniPreview';

export interface EditorMaterialPreviewStripProps {
  swatches: readonly CrossWorldMaterialSwatch[];
  activeSwatchId?: string;
  onSelectSwatch: (spec: PaintBrushSpec) => void;
  onApplyMaterialImmediate: (
    cat: CrossWorldMaterialCategory,
    swatchId: string,
    label: string,
    hex: string
  ) => void;
}

export const EditorMaterialPreviewStrip: React.FC<EditorMaterialPreviewStripProps> = ({
  swatches,
  activeSwatchId,
  onSelectSwatch,
  onApplyMaterialImmediate,
}) => {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
      {swatches.map((sw) => {
        const active = activeSwatchId === sw.id;
        return (
          <button
            key={sw.id}
            type="button"
            title={sw.worldLabel}
            onClick={() => {
              onSelectSwatch({
                category: sw.category,
                label: sw.worldLabel,
                hex: sw.primaryHex,
                secondaryHex: sw.secondaryHex,
                swatchId: sw.id,
              });
              // FLOOR & WALL swatches act as click-to-paint brushes so you can paint individual decks,
              // the main floor, or individual wall panels independently without overwriting others.
              if (sw.category !== 'FLOOR' && sw.category !== 'WALL') {
                onApplyMaterialImmediate(sw.category, sw.id, sw.worldLabel, sw.primaryHex);
              }
            }}
            className={`flex shrink-0 flex-col items-center gap-1 rounded-xl p-1.5 text-[9.5px] font-bold transition-all active:scale-95 ${
              active
                ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/75'
                : 'bg-white/5 text-[#FFF8E7]/75 hover:bg-white/10'
            }`}
          >
            {sw.category === 'FLOOR' ? (
              <FloorPatternMiniPreview swatch={sw} />
            ) : sw.category === 'WALL' ? (
              <WallSwatchMiniPreview swatch={sw} />
            ) : sw.category === 'TABLE' ? (
              <TableChairMiniPreview swatch={sw} />
            ) : sw.category === 'RUG' ? (
              <RugMiniPreview swatch={sw} />
            ) : sw.category === 'WAITING' ? (
              <WaitingLineMiniPreview swatch={sw} />
            ) : (
              <span
                className="flex h-7 w-10 overflow-hidden rounded-md border border-white/25"
                style={{ backgroundColor: sw.primaryHex }}
              >
                <span className="h-full w-1/3" style={{ backgroundColor: sw.secondaryHex }} />
                <span className="ml-auto h-full w-1/4" style={{ backgroundColor: sw.trimHex }} />
              </span>
            )}
            <span>{sw.worldLabel}</span>
          </button>
        );
      })}
    </div>
  );
};
