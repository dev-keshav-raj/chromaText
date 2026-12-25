import { AnimationStyle, CharPreset, ColorMode, StudioSettings, VisualStyle } from './types';

export const THEME = {
  bg: '#08080C',
  surface: '#111118',
  surfaceElevated: '#181823',
  surfaceHover: '#20202E',
  border: '#252536',
  borderStrong: '#34344C',
  text: '#F4F4F9',
  textSecondary: '#A2A3B8',
  textMuted: '#6A6B82',
  accent: '#7C5CFC',
  accentBright: '#9E85FF',
  accentCyan: '#22D3EE',
  accentPink: '#F472B6',
  accentSoft: 'rgba(124, 92, 252, 0.16)',
  danger: '#FB7185',
  success: '#34D399',
};

export const CHAR_SETS: Record<Exclude<CharPreset, 'custom'>, string> = {
  // Ordered dark -> bright for luminance mapping
  ascii: ' .,:;i1tfLCG08@#',
  blocks: ' ·░▒▓█',
  matrix: ' .:-=+*#%@アイウエオカキクケコサシスセソ',
  binary: '01',
  geometric: ' ·∙•◆◈■▲●',
};

export const ANIMATION_STYLES: Array<{
  id: AnimationStyle;
  label: string;
  description: string;
  icon: string;
}> = [
  { id: 'scatter', label: 'Scatter', description: 'Letters fly from chaos', icon: 'sparkles' },
  { id: 'vortex', label: 'Vortex', description: 'Spiral swirl into focus', icon: 'sync' },
  { id: 'rain', label: 'Rain', description: 'Matrix cascade drop', icon: 'arrow-down' },
  { id: 'wave', label: 'Wave', description: 'Diagonal harmonic sweep', icon: 'water' },
  { id: 'burst', label: 'Burst', description: 'Supernova from center', icon: 'radio-button-on' },
  { id: 'scan', label: 'Scan', description: 'Typewriter sweep reveal', icon: 'scan' },
];

export const COLOR_MODES: Array<{
  id: ColorMode;
  label: string;
  swatch: [string, string, string];
}> = [
  { id: 'original', label: 'True', swatch: ['#F97316', '#38BDF8', '#22C55E'] },
  { id: 'vibrant', label: 'Vibrant', swatch: ['#FF3D77', '#FFD60A', '#00E5FF'] },
  { id: 'neon', label: 'Neon', swatch: ['#00F5D4', '#9B5DE5', '#F15BB5'] },
  { id: 'warm', label: 'Sunset', swatch: ['#FFBE0B', '#FB5607', '#FF006E'] },
  { id: 'mono', label: 'Matrix', swatch: ['#064E3B', '#10B981', '#A7F3D0'] },
];

export const CHAR_PRESETS: Array<{
  id: CharPreset;
  label: string;
  preview: string;
}> = [
  { id: 'custom', label: 'Your Text', preview: 'ABC' },
  { id: 'ascii', label: 'ASCII', preview: '@#%' },
  { id: 'blocks', label: 'Shade', preview: '░▒▓█' },
  { id: 'matrix', label: 'Glyphs', preview: 'アイ%' },
  { id: 'binary', label: 'Binary', preview: '0101' },
  { id: 'geometric', label: 'Shapes', preview: '◆●▲' },
];

export const VISUAL_STYLES: Array<{
  id: VisualStyle;
  label: string;
}> = [
  { id: 'text', label: 'Pure Text' },
  { id: 'tile', label: 'Color Tiles' },
  { id: 'glow', label: 'Neon Glow' },
];

export const DEFAULT_SETTINGS: StudioSettings = {
  animationStyle: 'vortex',
  colorMode: 'vibrant',
  charPreset: 'ascii',
  customText: 'CREATE MAGIC · ',
  visualStyle: 'text',
  density: 56,
  speed: 1.0,
  revealOriginal: 0,
  interactive: true,
  showColorTrail: true,
};

export const BASE_ANIMATION_DURATION_MS = 3200;
