import { MosaicData, StudioSettings } from '../types';

export interface MosaicStageHandle {
  replay: () => void;
  exportImage: () => boolean;
}

export interface MosaicStageProps {
  mosaic: MosaicData;
  settings: StudioSettings;
  originalUri: string | null;
  isPlaying: boolean;
  /** Controlled scrub value (0..1) when user drags timeline, or null during auto-playback */
  scrubProgress: number | null;
  onProgressChange?: (progress: number) => void;
  onComplete?: () => void;
  /** Incremented by parent whenever a replay should trigger */
  replayToken: number;
}
