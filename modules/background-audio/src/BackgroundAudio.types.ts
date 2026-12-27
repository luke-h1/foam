import type { EventSubscription } from 'expo-modules-core';

export interface BackgroundAudioOptions {
  artworkUrl?: string;
  /**
   * The view that holds the WebView. iOS keeps this WebView's process awake
   * during a silence, such as a stall or an ad break.
   */
  containerTag?: number;
  isLive: boolean;
  /**
   * The mute state to keep in the background. The page can mute itself when
   * the app goes to the background.
   */
  isMuted?: boolean;
  subtitle?: string;
  title: string;
}

export interface BackgroundAudioRemoteCommandEvent {
  command: 'pause' | 'play';
}

export interface BackgroundAudioNativeModule {
  /**
   * Resolves false when no WebView is under the container, so the caller can
   * use `injectJavaScript` instead.
   */
  evaluateJavascript(containerTag: number, script: string): Promise<boolean>;
  setKeepMediaPlayingWhenHidden(enabled: boolean): void;
  setPlaying(playing: boolean): Promise<void>;
  start(options: BackgroundAudioOptions): void;
  stop(): void;

  addListener?(
    eventName: 'onRemoteCommand',
    listener: (event: BackgroundAudioRemoteCommandEvent) => void,
  ): EventSubscription;
}

/**
 * The module in Android builds from before the media session. An over-the-air
 * update can run new JS on one of these builds.
 */
export interface LegacyBackgroundAudioNativeModule {
  setKeepMediaPlayingWhenHidden(enabled: boolean): void;
  start(title: string): void;
  stop(): void;
}

export interface BackgroundAudioModule extends BackgroundAudioNativeModule {
  /**
   * False when the native build has no background audio module, such as an
   * iOS build from before the iOS module.
   */
  isAvailable: boolean;

  /**
   * False when the native build has no media session, so the notification
   * has no controls and `evaluateJavascript` does nothing.
   */
  hasMediaSession: boolean;
}
