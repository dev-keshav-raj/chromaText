import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as jpeg from 'jpeg-js';
import { PixelBuffer } from '../types';

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function base64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.replace(/^data:image\/\w+;base64,/, '').replace(/[^A-Za-z0-9+/=]/g, '');
  let bufferLength = clean.length * 0.75;
  if (clean.endsWith('==')) bufferLength -= 2;
  else if (clean.endsWith('=')) bufferLength -= 1;

  const bytes = new Uint8Array(bufferLength);
  let p = 0;

  for (let i = 0; i < clean.length; i += 4) {
    const encoded1 = BASE64_CHARS.indexOf(clean[i]);
    const encoded2 = BASE64_CHARS.indexOf(clean[i + 1]);
    const encoded3 = BASE64_CHARS.indexOf(clean[i + 2]);
    const encoded4 = BASE64_CHARS.indexOf(clean[i + 3]);

    bytes[p++] = (encoded1 << 2) | (encoded2 >> 4);
    if (encoded3 !== -1 && clean[i + 2] !== '=') {
      bytes[p++] = ((encoded2 & 15) << 4) | (encoded3 >> 2);
    }
    if (encoded4 !== -1 && clean[i + 3] !== '=') {
      bytes[p++] = ((encoded3 & 3) << 6) | (encoded4 & 63);
    }
  }
  return bytes;
}

/**
 * Native (iOS/Android) pixel sampler.
 * Resizes any picked image to a small JPEG with expo-image-manipulator and
 * decodes its raw RGBA bytes using pure-JS jpeg-js — works cleanly in Expo Go.
 */
export async function sampleImagePixels(uri: string, maxDimension = 180): Promise<PixelBuffer> {
  const result = await manipulateAsync(
    uri,
    [{ resize: { width: maxDimension } }],
    { format: SaveFormat.JPEG, compress: 0.9, base64: true }
  );

  if (!result.base64) {
    throw new Error('Could not extract base64 data from image');
  }

  const rawBytes = base64ToUint8Array(result.base64);
  const decoded = jpeg.decode(rawBytes, { useTArray: true, formatAsRGBA: true });

  return {
    width: decoded.width,
    height: decoded.height,
    data: new Uint8ClampedArray(decoded.data.buffer, decoded.data.byteOffset, decoded.data.byteLength),
  };
}
