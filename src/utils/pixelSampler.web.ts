import { PixelBuffer } from '../types';

/**
 * Web pixel sampler using an offscreen HTML5 Canvas.
 * Supports object URLs, data URIs, and CORS-enabled remote URLs.
 */
export async function sampleImagePixels(uri: string, maxDimension = 220): Promise<PixelBuffer> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          reject(new Error('Image has invalid dimensions'));
          return;
        }
        const scale = Math.min(1, maxDimension / Math.max(w, h));
        const targetW = Math.max(16, Math.round(w * scale));
        const targetH = Math.max(16, Math.round(h * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          reject(new Error('Canvas 2D context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const imageData = ctx.getImageData(0, 0, targetW, targetH);
        resolve({
          width: targetW,
          height: targetH,
          data: new Uint8ClampedArray(imageData.data),
        });
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Failed to read image pixels'));
      }
    };
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = uri;
  });
}
