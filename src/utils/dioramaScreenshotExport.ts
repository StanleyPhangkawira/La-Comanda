import {
  DioramaRoomSize,
  getDioramaRoomOuterBounds,
} from '../components/diorama2d/dioramaPerspective';

/**
 * Exports the live Diorama SVG as a high-resolution PNG cropped strictly to the room's
 * outerBounds rectangle on a pure #000000 backdrop so AI-generated backgrounds drop back
 * into Upload BG with exact 1:1 perspective alignment.
 */
export async function exportDioramaSvgToPng(
  svgElement: SVGSVGElement,
  roomSize: DioramaRoomSize,
  filename: string,
  targetWidth = 1920
): Promise<void> {
  const outer = getDioramaRoomOuterBounds(roomSize, true);
  const aspect = outer.height / Math.max(1, outer.width);
  const outWidth = targetWidth;
  const outHeight = Math.max(1, Math.round(outWidth * aspect));

  const clone = svgElement.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clone.setAttribute(
    'viewBox',
    `${outer.minX.toFixed(2)} ${outer.minY.toFixed(2)} ${outer.width.toFixed(2)} ${outer.height.toFixed(2)}`
  );
  clone.setAttribute('width', String(outWidth));
  clone.setAttribute('height', String(outHeight));
  clone.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  clone.removeAttribute('class');
  clone.removeAttribute('style');

  // Ensure pure black background and freeze any CSS keyframe animations in serialized SVG
  const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  styleEl.textContent = '* { animation: none !important; transition: none !important; }';
  clone.insertBefore(styleEl, clone.firstChild);

  const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bgRect.setAttribute('x', String(outer.minX - 20));
  bgRect.setAttribute('y', String(outer.minY - 20));
  bgRect.setAttribute('width', String(outer.width + 40));
  bgRect.setAttribute('height', String(outer.height + 40));
  bgRect.setAttribute('fill', '#000000');

  const defsEl = clone.querySelector('defs');
  if (defsEl && defsEl.nextSibling) {
    clone.insertBefore(bgRect, defsEl.nextSibling);
  } else {
    clone.insertBefore(bgRect, clone.firstChild);
  }

  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(clone);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to rasterize SVG screenshot'));
      image.src = svgUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = outWidth;
    canvas.height = outHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, outWidth, outHeight);
    ctx.drawImage(img, 0, 0, outWidth, outHeight);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((blob) => resolve(blob), 'image/png')
    );
    if (!pngBlob) throw new Error('Failed to encode PNG blob');

    const downloadUrl = URL.createObjectURL(pngBlob);
    try {
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);
    }
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
