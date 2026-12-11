import { requireOptionalNativeModule } from 'expo-modules-core';

import type { BackgroundAudioNativeModule } from './BackgroundAudio.types';

const unavailableModule: BackgroundAudioNativeModule = {
  start() {},
  stop() {},
};

export default requireOptionalNativeModule<BackgroundAudioNativeModule>(
  'BackgroundAudio',
) ?? unavailableModule;
