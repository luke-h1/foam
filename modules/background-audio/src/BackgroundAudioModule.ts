import { requireOptionalNativeModule } from 'expo-modules-core';

import type { BackgroundAudioNativeModule } from './BackgroundAudio.types';

const unavailableModule: BackgroundAudioNativeModule = {
  setKeepMediaPlayingWhenHidden() {},
  start() {
    if (process.env.EXPO_OS === 'android') {
      console.warn(
        'BackgroundAudio native module is missing. Rebuild the Android app to keep audio playing in the background.',
      );
    }
  },
  stop() {},
};

export default requireOptionalNativeModule<BackgroundAudioNativeModule>(
  'BackgroundAudio',
) ?? unavailableModule;
