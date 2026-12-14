import type { EventSubscription } from 'expo-modules-core';

export interface BackgroundAudioOptions {
  artworkUrl?: string;
  subtitle?: string;
  title: string;
}

export interface BackgroundAudioRemoteCommandEvent {
  command: 'pause' | 'play';
}

export interface BackgroundAudioNativeModule {
  evaluateJavascript(containerTag: number, script: string): Promise<void>;
  setKeepMediaPlayingWhenHidden(enabled: boolean): void;
  setPlaying(playing: boolean): void;
  start(options: BackgroundAudioOptions): void;
  stop(): void;

  addListener?(
    eventName: 'onRemoteCommand',
    listener: (event: BackgroundAudioRemoteCommandEvent) => void,
  ): EventSubscription;
}
