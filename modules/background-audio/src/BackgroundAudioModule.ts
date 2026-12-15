import { requireOptionalNativeModule } from 'expo-modules-core';

import type {
  BackgroundAudioModule,
  BackgroundAudioNativeModule,
  LegacyBackgroundAudioNativeModule,
} from './BackgroundAudio.types';

function fromLegacyModule(
  legacyModule: LegacyBackgroundAudioNativeModule,
): BackgroundAudioModule {
  return {
    hasMediaSession: false,
    evaluateJavascript: () => Promise.resolve(false),
    setKeepMediaPlayingWhenHidden: enabled =>
      legacyModule.setKeepMediaPlayingWhenHidden(enabled),
    setPlaying: () => Promise.resolve(),
    start: options => legacyModule.start(options.title),
    stop: () => legacyModule.stop(),
  };
}

const unavailableModule: BackgroundAudioModule = {
  hasMediaSession: false,
  evaluateJavascript() {
    return Promise.resolve(false);
  },
  setKeepMediaPlayingWhenHidden() {},
  setPlaying() {
    return Promise.resolve();
  },
  start() {
    if (process.env.EXPO_OS === 'android') {
      console.warn(
        'BackgroundAudio native module is missing. Rebuild the Android app to keep audio playing in the background.',
      );
    }
  },
  stop() {},
};

function resolveBackgroundAudioModule(): BackgroundAudioModule {
  const nativeModule = requireOptionalNativeModule<
    BackgroundAudioNativeModule | LegacyBackgroundAudioNativeModule
  >('BackgroundAudio');

  if (!nativeModule) {
    return unavailableModule;
  }

  if (!('setPlaying' in nativeModule)) {
    return fromLegacyModule(nativeModule);
  }

  return {
    hasMediaSession: true,
    addListener: nativeModule.addListener?.bind(nativeModule),
    evaluateJavascript: (containerTag, script) =>
      nativeModule.evaluateJavascript(containerTag, script),
    setKeepMediaPlayingWhenHidden: enabled =>
      nativeModule.setKeepMediaPlayingWhenHidden(enabled),
    setPlaying: playing => nativeModule.setPlaying(playing),
    start: options => nativeModule.start(options),
    stop: () => nativeModule.stop(),
  };
}

export default resolveBackgroundAudioModule();
