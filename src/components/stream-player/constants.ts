export const VOD_SKIP_SECONDS = 10;

export type VodSkipDirection = 'back' | 'forward';

export const VOD_SKIP_SYMBOLS = {
  back: `gobackward.${VOD_SKIP_SECONDS}`,
  forward: `goforward.${VOD_SKIP_SECONDS}`,
} as const satisfies Record<VodSkipDirection, string>;

export const VOD_PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

export type VodPlaybackRate = (typeof VOD_PLAYBACK_RATES)[number];
