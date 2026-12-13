export interface BackgroundAudioNativeModule {
  setKeepMediaPlayingWhenHidden(enabled: boolean): void;
  start(title: string): void;
  stop(): void;
}
