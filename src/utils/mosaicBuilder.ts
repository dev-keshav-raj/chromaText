import { CHAR_SETS } from '../constants';
import { ColorMode, MosaicCell, MosaicData, PixelBuffer, StudioSettings } from '../types';

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = clampByte(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    clampByte(hue2rgb(p, q, h + 1 / 3) * 255),
    clampByte(hue2rgb(p, q, h) * 255),
    clampByte(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

function applyColorMode(
  r: number,
  g: number,
  b: number,
  lum: number,
  mode: ColorMode
): [number, number, number] {
  if (mode === 'original') {
    // Subtle lift on deep darks so text stays readable on dark studio background
    const lift = 1 + (1 - lum) * 0.08;
    return [clampByte(r * lift), clampByte(g * lift), clampByte(b * lift)];
  }
  if (mode === 'vibrant') {
    const [h, s, l] = rgbToHsl(r, g, b);
    const boostedS = Math.min(1, s * 1.42 + 0.08);
    const adjustedL = Math.min(0.86, Math.max(0.14, (l - 0.5) * 1.12 + 0.53));
    return hslToRgb(h, boostedS, adjustedL);
  }
  if (mode === 'neon') {
    // Map luminance across cyan -> violet -> hot magenta
    if (lum < 0.4) {
      const t = lum / 0.4;
      return [
        clampByte(10 + t * 114),
        clampByte(24 + t * 40),
        clampByte(58 + t * 194),
      ];
    } else if (lum < 0.72) {
      const t = (lum - 0.4) / 0.32;
      return [
        clampByte(124 + t * (244 - 124)),
        clampByte(64 + t * (114 - 64)),
        clampByte(252 + t * (182 - 252)),
      ];
    } else {
      const t = (lum - 0.72) / 0.28;
      return [
        clampByte(244 + t * (34 - 244)),
        clampByte(114 + t * (238 - 114)),
        clampByte(182 + t * (248 - 182)),
      ];
    }
  }
  if (mode === 'warm') {
    // Deep plum -> crimson -> orange -> warm gold cream
    if (lum < 0.35) {
      const t = lum / 0.35;
      return [clampByte(48 + t * 162), clampByte(16 + t * 24), clampByte(62 + t * 42)];
    } else if (lum < 0.7) {
      const t = (lum - 0.35) / 0.35;
      return [clampByte(210 + t * 45), clampByte(40 + t * 126), clampByte(104 - t * 68)];
    } else {
      const t = (lum - 0.7) / 0.3;
      return [clampByte(255), clampByte(166 + t * 76), clampByte(36 + t * 140)];
    }
  }
  // Mono matrix green
  const v = Math.pow(lum, 0.85);
  return [
    clampByte(v * 145),
    clampByte(45 + v * 210),
    clampByte(v * 165),
  ];
}

function rgbCss(r: number, g: number, b: number): string {
  return `rgb(${r},${g},${b})`;
}

/**
 * Downsample an RGBA pixel buffer into a crisp grid of MosaicCells.
 * Characters are chosen either from the user's custom phrase (repeating cleanly across rows)
 * or mapped by luminance from the selected character ramp.
 */
export function buildMosaicFromPixels(
  pixels: PixelBuffer,
  settings: Pick<StudioSettings, 'density' | 'colorMode' | 'charPreset' | 'customText'>,
  aspectCompensation = 1.0
): MosaicData {
  const { width, height, data } = pixels;
  const cols = Math.max(12, Math.min(96, Math.round(settings.density)));
  const rawAspect = width / Math.max(1, height);
  // Clamp extreme aspect ratios so canvas stays usable
  const aspectRatio = Math.max(0.55, Math.min(2.1, rawAspect));
  const rows = Math.max(10, Math.min(90, Math.round((cols / aspectRatio) * aspectCompensation)));

  const cells: MosaicCell[] = [];
  const cleanCustom = settings.customText.trim().length > 0
    ? settings.customText
    : 'CHROMATEXT ';

  const isCustom = settings.charPreset === 'custom';
  const isBinary = settings.charPreset === 'binary';
  const ramp = settings.charPreset !== 'custom' ? CHAR_SETS[settings.charPreset] : '';

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      // Sample area average for clean anti-aliased colors
      const x0 = Math.floor((col / cols) * width);
      const x1 = Math.max(x0 + 1, Math.floor(((col + 1) / cols) * width));
      const y0 = Math.floor((row / rows) * height);
      const y1 = Math.max(y0 + 1, Math.floor(((row + 1) / rows) * height));

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let count = 0;

      // Stride if sampling huge areas
      const stepX = Math.max(1, Math.floor((x1 - x0) / 4));
      const stepY = Math.max(1, Math.floor((y1 - y0) / 4));

      for (let y = y0; y < Math.min(height, y1); y += stepY) {
        for (let x = x0; x < Math.min(width, x1); x += stepX) {
          const idx = (y * width + x) * 4;
          const a = data[idx + 3] / 255;
          // Composite transparent pixels over dark studio background
          sumR += data[idx] * a + 8 * (1 - a);
          sumG += data[idx + 1] * a + 8 * (1 - a);
          sumB += data[idx + 2] * a + 12 * (1 - a);
          count++;
        }
      }

      const avgR = count > 0 ? sumR / count : 0;
      const avgG = count > 0 ? sumG / count : 0;
      const avgB = count > 0 ? sumB / count : 0;
      const lum = Math.max(0, Math.min(1, (0.299 * avgR + 0.587 * avgG + 0.114 * avgB) / 255));

      const [tr, tg, tb] = applyColorMode(avgR, avgG, avgB, lum, settings.colorMode);
      const idxLinear = row * cols + col;

      let char: string;
      if (isCustom) {
        char = cleanCustom[idxLinear % cleanCustom.length];
        if (char === ' ') {
          // Keep subtle visual flow even for spaces
          char = '·';
        }
      } else if (isBinary) {
        char = lum > 0.45 ? '1' : '0';
      } else {
        const rampIdx = Math.min(ramp.length - 1, Math.floor(lum * ramp.length));
        char = ramp[rampIdx];
      }

      const bgR = clampByte(tr * 0.28);
      const bgG = clampByte(tg * 0.28);
      const bgB = clampByte(tb * 0.28);

      cells.push({
        col,
        row,
        nx: cols > 1 ? col / (cols - 1) : 0.5,
        ny: rows > 1 ? row / (rows - 1) : 0.5,
        r: tr,
        g: tg,
        b: tb,
        lum,
        char,
        color: rgbCss(tr, tg, tb),
        bgColor: rgbCss(bgR, bgG, bgB),
        seedX: hash(idxLinear * 1.13 + 0.7),
        seedY: hash(idxLinear * 2.41 + 3.1),
        seedRot: hash(idxLinear * 3.77 + 5.9),
        seedScale: hash(idxLinear * 5.03 + 11.3),
        seedDelay: hash(idxLinear * 7.19 + 17.7),
      });
    }
  }

  return { cols, rows, aspectRatio, cells };
}
