import { PixelBuffer, SampleId } from '../types';

export interface SamplePreset {
  id: SampleId;
  label: string;
  accent: string;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  { id: 'sunset', label: 'Sunset Peaks', accent: '#FF7B54' },
  { id: 'neon', label: 'Cyber City', accent: '#22D3EE' },
  { id: 'prism', label: 'Cosmic Orb', accent: '#A855F7' },
  { id: 'portrait', label: 'Golden Iris', accent: '#FBBF24' },
];

function clamp(v: number, lo = 0, hi = 255): number {
  return Math.max(lo, Math.min(hi, Math.round(v)));
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function hash2D(x: number, y: number): number {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Generates vibrant high-resolution procedural sample artwork offline
 * so the app immediately looks stunning on both Web and iOS/Android.
 */
export function generateSamplePixels(id: SampleId, width = 160, height = 120): PixelBuffer {
  const data = new Uint8ClampedArray(width * height * 4);

  for (let y = 0; y < height; y++) {
    const ny = y / (height - 1);
    for (let x = 0; x < width; x++) {
      const nx = x / (width - 1);
      const idx = (y * width + x) * 4;
      let r = 0;
      let g = 0;
      let b = 0;

      if (id === 'sunset') {
        // Deep indigo -> magenta -> fiery orange -> gold horizon
        if (ny < 0.45) {
          const t = ny / 0.45;
          r = mix(18, 178, t);
          g = mix(16, 48, t);
          b = mix(58, 118, t);
        } else {
          const t = (ny - 0.45) / 0.55;
          r = mix(178, 255, Math.min(1, t * 1.4));
          g = mix(48, 196, Math.min(1, t * 1.2));
          b = mix(118, 68, Math.min(1, t * 1.5));
        }

        // Glowing sun disc
        const dx = nx - 0.52;
        const dy = (ny - 0.48) * (height / width);
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 0.16) {
          const sunGlow = 1 - dist / 0.16;
          r = mix(r, 255, 0.85 + sunGlow * 0.15);
          g = mix(g, 244, 0.65 + sunGlow * 0.35);
          b = mix(b, 170, sunGlow * 0.8);
        } else if (dist < 0.34) {
          const halo = Math.pow(1 - (dist - 0.16) / 0.18, 2);
          r = Math.min(255, r + halo * 95);
          g = Math.min(255, g + halo * 52);
          b = Math.min(255, b + halo * 16);
        }

        // Twinkling stars
        if (ny < 0.32 && hash2D(x, y) > 0.992) {
          r = 255;
          g = 248;
          b = 255;
        }

        // Distant mountain ridge
        const m1 = 0.58 + Math.sin(nx * 5.2 + 0.4) * 0.08 + Math.cos(nx * 14.0) * 0.03;
        if (ny > m1) {
          const depth = (ny - m1) * 3;
          r = mix(106, 48, depth);
          g = mix(34, 24, depth);
          b = mix(84, 66, depth);
        }

        // Foreground dramatic peak
        const peak = 0.72 - Math.exp(-Math.pow((nx - 0.25) * 5.0, 2)) * 0.25
          - Math.exp(-Math.pow((nx - 0.78) * 4.5, 2)) * 0.28
          + Math.sin(nx * 24) * 0.014;
        if (ny > peak) {
          const shade = Math.min(1, (ny - peak) * 4);
          // Rim light on sun-facing slopes
          const rim = ny - peak < 0.025 ? 1 : 0;
          r = rim ? 255 : mix(28, 14, shade);
          g = rim ? 132 : mix(16, 10, shade);
          b = rim ? 72 : mix(44, 26, shade);
        }

        // Shimmering lake reflection at bottom
        if (ny > 0.79) {
          const reflX = Math.abs(nx - 0.52);
          const wave = Math.sin(ny * 120 + nx * 18) * 0.5 + 0.5;
          const shimmer = Math.exp(-reflX * reflX * 26) * wave;
          r = mix(24, 255, shimmer * 0.9);
          g = mix(18, 185, shimmer * 0.75);
          b = mix(54, 110, shimmer * 0.45);
        }
      } else if (id === 'neon') {
        // Cyberpunk night sky gradient
        r = mix(8, 36, ny);
        g = mix(10, 14, ny);
        b = mix(28, 66, ny);

        // Diagonal neon light beams
        const beam1 = Math.exp(-Math.pow((nx + ny * 0.55 - 0.72) * 14, 2));
        const beam2 = Math.exp(-Math.pow((nx - ny * 0.45 - 0.24) * 16, 2));
        r = clamp(r + beam1 * 240 + beam2 * 20);
        g = clamp(g + beam1 * 48 + beam2 * 220);
        b = clamp(b + beam1 * 180 + beam2 * 255);

        // Glowing synth moon
        const mdx = nx - 0.5;
        const mdy = (ny - 0.34) * (height / width);
        const mdist = Math.sqrt(mdx * mdx + mdy * mdy);
        if (mdist < 0.21) {
          const stripes = (Math.sin(ny * 140) > -0.15) || ny < 0.36;
          if (stripes) {
            const t = (ny - 0.14) / 0.4;
            r = mix(255, 255, t);
            g = mix(230, 42, t);
            b = mix(115, 168, t);
          }
        }

        // City skyline buildings with glowing windows
        const colBucket = Math.floor(nx * 18);
        const bHeight = 0.46 + hash2D(colBucket, 1) * 0.32;
        if (ny > bHeight) {
          r = 14;
          g = 12;
          b = 26;
          // Neon rooftop edge
          if (ny - bHeight < 0.018) {
            const isCyan = colBucket % 2 === 0;
            r = isCyan ? 0 : 255;
            g = isCyan ? 240 : 60;
            b = isCyan ? 255 : 190;
          } else {
            const wx = (x % 6);
            const wy = (y % 7);
            if (wx >= 2 && wx <= 4 && wy >= 2 && wy <= 4) {
              const lit = hash2D(Math.floor(x / 6), Math.floor(y / 7));
              if (lit > 0.52) {
                if (lit > 0.82) {
                  r = 255; g = 90; b = 210;
                } else if (lit > 0.68) {
                  r = 34; g = 240; b = 255;
                } else {
                  r = 255; g = 210; b = 95;
                }
              }
            }
          }
        }

        // Perspective grid street at bottom
        if (ny > 0.84) {
          const persp = (ny - 0.84) / 0.16;
          const gx = Math.abs(Math.sin((nx - 0.5) / (persp + 0.15) * 14));
          const gy = Math.abs(Math.sin(persp * 22));
          if (gx > 0.9 || gy > 0.9) {
            r = 244; g = 63; b = 190;
          } else {
            r = 14; g = 10; b = 32;
          }
        }
      } else if (id === 'prism') {
        // Cosmic vibrant sphere & orbital rings
        const cx = (nx - 0.5) * 2;
        const cy = (ny - 0.5) * 2 * (height / width);
        const rad = Math.sqrt(cx * cx + cy * cy);
        const angle = Math.atan2(cy, cx);

        // Background nebula
        const neb = Math.sin(cx * 3 + cy * 2) * 0.5 + 0.5;
        r = mix(10, 42, neb);
        g = mix(8, 22, neb);
        b = mix(24, 72, neb);

        // Orbital ring tilted
        const rx = cx * Math.cos(0.42) + cy * Math.sin(0.42);
        const ry = (-cx * Math.sin(0.42) + cy * Math.cos(0.42)) * 3.1;
        const ringDist = Math.sqrt(rx * rx + ry * ry);
        const onRing = ringDist > 0.62 && ringDist < 0.88;
        const ringFront = ry > 0;

        if (onRing && !ringFront) {
          const rt = (ringDist - 0.62) / 0.26;
          r = mix(34, 250, rt);
          g = mix(211, 120, rt);
          b = mix(238, 255, rt);
        }

        // Main prism planet
        if (rad < 0.48) {
          const z = Math.sqrt(Math.max(0, 0.48 * 0.48 - rad * rad)) / 0.48;
          const swirl = Math.sin(cx * 8 + cy * 6 + Math.sin(angle * 3) * 1.4) * 0.5 + 0.5;
          const light = Math.max(0.15, (cx * -0.45 + cy * -0.5 + z * 0.78));
          r = clamp(mix(120, 255, swirl) * light + z * 45);
          g = clamp(mix(48, 220, 1 - swirl * 0.7) * light + z * 28);
          b = clamp(mix(255, 165, swirl * 0.6) * light + z * 65);
        } else if (rad < 0.75) {
          const aura = Math.pow(1 - (rad - 0.48) / 0.27, 2.2);
          r = clamp(r + aura * 165);
          g = clamp(g + aura * 90);
          b = clamp(b + aura * 255);
        }

        if (onRing && ringFront) {
          const rt = (ringDist - 0.62) / 0.26;
          const band = 0.72 + Math.sin(rt * 24) * 0.28;
          r = clamp(mix(56, 255, rt) * band);
          g = clamp(mix(238, 165, rt) * band);
          b = clamp(mix(255, 220, rt) * band);
        }

        if (rad > 0.5 && hash2D(x, y) > 0.991) {
          r = 255; g = 255; b = 255;
        }
      } else {
        // Golden Iris — mesmerizing geometric eye/mandala
        const cx = (nx - 0.5) * 2;
        const cy = (ny - 0.5) * 2 * (height / width);
        const rad = Math.sqrt(cx * cx + cy * cy);
        const angle = Math.atan2(cy, cx);

        const fibers = Math.sin(angle * 28 + Math.sin(rad * 14) * 0.8) * 0.5 + 0.5;
        const petals = Math.sin(angle * 12) * 0.06;

        if (rad < 0.19) {
          // Deep obsidian pupil with specular catchlight
          r = 6; g = 6; b = 14;
          const cdx = cx + 0.08;
          const cdy = cy + 0.09;
          if (cdx * cdx + cdy * cdy < 0.0055) {
            r = 255; g = 252; b = 240;
          }
        } else if (rad < 0.56 + petals * 0.3) {
          const t = (rad - 0.19) / 0.37;
          const gold = Math.pow(1 - t, 0.8);
          r = clamp(mix(20, 255, gold * 0.85 + fibers * 0.4));
          g = clamp(mix(120, 200, gold * 0.75 + fibers * 0.32));
          b = clamp(mix(210, 45, gold * 0.9 + (1 - fibers) * 0.25));
        } else if (rad < 0.64) {
          // Luminous outer limbus ring
          const ring = 1 - Math.abs(rad - 0.6) / 0.04;
          r = clamp(18 + ring * 30);
          g = clamp(24 + ring * 210);
          b = clamp(48 + ring * 207);
        } else {
          // Warm dark radial backdrop with golden dust
          const fall = Math.max(0, 1 - (rad - 0.64) * 1.4);
          r = clamp(10 + fall * 52 + fibers * fall * 18);
          g = clamp(10 + fall * 24 + fibers * fall * 10);
          b = clamp(22 + fall * 60);
        }

        // Catchlight reflection
        const glx = cx - 0.16;
        const gly = cy + 0.16;
        if (glx * glx + gly * gly < 0.01) {
          r = 255; g = 255; b = 255;
        }
      }

      data[idx] = clamp(r);
      data[idx + 1] = clamp(g);
      data[idx + 2] = clamp(b);
      data[idx + 3] = 255;
    }
  }

  return { width, height, data };
}

/**
 * Convert a PixelBuffer to a PNG/JPEG data URI (web only helper)
 * so the "Original Reveal" overlay can blend seamlessly with sample images.
 */
export function pixelBufferToDataUrlWeb(pixels: PixelBuffer): string | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = pixels.width;
  canvas.height = pixels.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const imgData = ctx.createImageData(pixels.width, pixels.height);
  imgData.data.set(pixels.data);
  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}
