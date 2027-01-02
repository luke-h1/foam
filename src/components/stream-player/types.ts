import type { ReactNode, Ref } from 'react';

export interface StreamPlayerRef {
  /**
   * The native tag of the view that holds the WebView. It stays the same when
   * the WebView remounts.
   */
  getContainerTag: () => number | undefined;
  /**
   * The mute state the user chose. The page can mute itself to get past the
   * autoplay block, and this does not report that.
   */
  getMuted: () => boolean;
  getPaused: () => boolean;
  hasStartedPlaying: () => boolean;
  pause: () => void;
  play: () => void;
  isPictureInPicture: () => boolean;
  /**
   * Pause and drop the <video> source so the WebView can be torn down without
   * an active AVPlayer wedging the transition.
   */
  releaseMedia: () => void;
  syncToLive: () => void;
}

export interface VodPlayback {
  currentTime: number;
  duration: number;
}

export interface PlayerHttpError {
  statusCode: number;
  url: string;
}

export interface StreamInfo {
  title?: string;
  userName?: string;
  userLogin?: string;
}

export interface StreamPlayerProps {
  /**
   * @default true
   */
  autoplay?: boolean;
  channel?: string;
  /**
   * Twitch clip slug
   */
  clip?: string;

  /**
   * The width of the chat that covers the right side of the video. The controls
   * and the footer stay clear of it.
   */
  coveredRight?: number;
  deferOverlayUntilUserUnmute?: boolean;
  /**
   * Sits on the bottom edge of the video. It shows while the stream loads and
   * with the controls.
   */
  footer?: ReactNode;
  /**
   * The orientation the screen laid out for. The overlay uses it instead of
   * the window size, which can lag a rotation.
   * @default false
   */
  isLandscape?: boolean;
  /**
   * The mute state a channel starts with. A later change applies from the next
   * channel, so it never reloads the video.
   * @default false
   */
  muted?: boolean;
  onBackPress?: () => void;
  onEnded?: () => void;
  /**
   * The web player does not call this. Its mute button is inside the Twitch
   * iframe.
   */
  onMutedChange?: (muted: boolean) => void;
  onPlaybackLatencyChange?: (latencySeconds: number) => void;
  onPlay?: () => void;
  onReady?: () => void;
  onSharePress?: () => void;
  onCreateClipPress?: () => void;
  onSleepTimerPress?: () => void;
  sleepTimerActive?: boolean;
  onVideoAreaPress?: () => void;
  onVideoAreaSwipeDown?: () => void;
  onWebViewLoaded?: () => void;
  posterUrl?: string;
  /**
   * @default false
   */
  showOverlayControls?: boolean;
  streamInfo?: StreamInfo;
  video?: string;
  ref?: Ref<StreamPlayerRef>;
}

export interface PlayerState {
  isPaused: boolean;
  muted: boolean;
}

export interface PlayerStatusState {
  isBuffering: boolean;
  isReady: boolean;
}

interface PlaybackStatsPayload {
  bufferSize?: number;
  displayResolution?: string;
  fps?: number;
  hlsLatencyBroadcaster?: number | null;
  playbackRate?: number;
  skippedFrames?: number;
  videoResolution?: string;
}

export type PlayerMessage =
  | { payload: PlaybackStatsPayload; type: 'playbackStats' }
  | { payload: { hasContentGate: boolean }; type: 'contentGateDetected' }
  | { type: 'ended' }
  | { type: 'pause' }
  | { type: 'pipChanged'; payload: { active: boolean } }
  | { type: 'pipUnavailable' }
  | { type: 'playing' }
  | { type: 'ready' }
  | { type: 'stalled'; payload?: { frozenMs?: number } }
  | { type: 'trace'; payload: { step: string; detail?: string } }
  | { type: 'twitchAuthComplete' }
  | {
      type: 'embedMisconfigured';
      payload: { message: string; parent: string | null };
    }
  | { type: 'muteState'; payload: { muted: boolean; volume: number } }
  | {
      type: 'vodProgress';
      payload: { currentTime: number; duration?: number };
    };
