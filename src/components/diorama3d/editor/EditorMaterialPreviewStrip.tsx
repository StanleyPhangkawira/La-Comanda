import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { getCrossWorldMaterialById } from '../../../utils/editor/crossWorldMaterials';
import { getDioramaThemeForWorld } from '../../diorama2d/diorama2dThemes';
import { FloorProjectorDelegate } from '../../diorama2d/dioramaPerspective';
import { RoomProjectionProvider } from '../../diorama2d/perspective/RoomProjectionContext';
import { World1SeamlessFloorTileSvg } from '../World1FloorAssetSvg';
import { enforceCacheLimit, resolveDioramaThemeForSwatch } from '../svgTextureRasterizer';

const PREVIEW_FLAT_PROJECTOR: FloorProjectorDelegate = {
  projectFloor: (x, y) => ({ x, y, scale: 1, p: 0.5, t: 0.5 }),
  unprojectFloor: (x, y) => ({ x, y }),
};

const MAX_SVG_PREVIEW_CACHE = 48;
const svgPreviewDataUriCache = new Map<string, string>();

function getCachedSvgDataUri(cacheKey: string, renderElement: () => React.ReactElement): string {
  const existing = svgPreviewDataUriCache.get(cacheKey);
  if (existing) return existing;
  let markup = renderToStaticMarkup(renderElement());
  if (!markup.includes('xmlns=')) {
    markup = markup.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  enforceCacheLimit(svgPreviewDataUriCache, MAX_SVG_PREVIEW_CACHE);
  svgPreviewDataUriCache.set(cacheKey, uri);
  return uri;
}

/** Renders & caches a crisp miniature SVG data URI of any Base or Upgraded world floor pattern. */
export function getCachedFloorSwatchPreviewUri(swatchId: string): string | null {
  const swatch = getCrossWorldMaterialById(swatchId);
  if (!swatch || swatch.category !== 'FLOOR') return null;
  return getCachedSvgDataUri(`floor:${swatch.id}`, () => {
    const theme = resolveDioramaThemeForSwatch(swatch.id, getDioramaThemeForWorld(1)) ?? getDioramaThemeForWorld(1);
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
