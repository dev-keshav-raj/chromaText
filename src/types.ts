export type AnimationStyle =
  | 'scatter'
  | 'vortex'
  | 'rain'
  | 'wave'
  | 'burst'
  | 'scan';

export type ColorMode =
  | 'original'
  | 'vibrant'
  | 'neon'
  | 'warm'
  | 'mono';

export type CharPreset =
  | 'custom'
  | 'ascii'
  | 'blocks'
  | 'matrix'
  | 'binary'
  | 'geometric';

export type VisualStyle =
  | 'text'
  | 'tile'
  | 'glow';

export interface PixelBuffer {
  width: number;
  height: number;
  /** Flat RGBA byte array of length width * height * 4 */
  data: Uint8ClampedArray;
}

export interface MosaicCell {
  col: number;
  row: number;
  /** Normalized position [0, 1] */
  nx: number;
  ny: number;
  r: number;
  g: number;
  b: number;
  /** Luminance [0, 1] */
  lum: number;
  /** Character selected for this cell */
  char: string;
  /** Precomputed RGB hex/string after color mode transform */
  color: string;
  /** Precomputed darker background tint for tile mode */
  bgColor: string;
  /** Deterministic pseudo-random seeds [0, 1] for animation variety */
  seedX: number;
  seedY: number;
  seedRot: number;
  seedScale: number;
  seedDelay: number;
}

export interface MosaicData {
  cols: number;
  rows: number;
  aspectRatio: number;
  cells: MosaicCell[];
}

export interface StudioSettings {
  animationStyle: AnimationStyle;
  colorMode: ColorMode;
  charPreset: CharPreset;
  customText: string;
  visualStyle: VisualStyle;
  density: number; // number of columns
  speed: number; // duration multiplier: 0.5 (slow) to 2.0 (fast)
  revealOriginal: number; // 0..1 crossfade blend to original image
  interactive: boolean;
  showColorTrail: boolean;
}

export interface ImageSource {
  id: string;
  label: string;
  uri?: string;
  isSample?: boolean;
  sampleId?: SampleId;
  naturalWidth?: number;
  naturalHeight?: number;
}

export type SampleId = 'sunset' | 'neon' | 'portrait' | 'prism';
