import { Redirect } from 'expo-router';

import { SettingsAudioScreen } from '@app/screens/settings/SettingsAudioScreen';
import BackgroundAudio from '@modules/background-audio/src/BackgroundAudioModule';

export default function SettingsAudioRoute() {
  if (!BackgroundAudio.isAvailable) {
    return <Redirect href='/tabs/settings' />;
  }

  return <SettingsAudioScreen />;
}
