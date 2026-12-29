import { PermissionsAndroid, Platform } from 'react-native';

import { SettingsScreen } from '@app/components/settings-section/SettingsScreen';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { SettingsToggleRow } from '@app/components/settings-section/SettingsToggleRow';
import { updatePreferences, usePreference } from '@app/store/preference-store';

import { BACKGROUND_AUDIO_FOOTER } from './constants';

const NOTIFICATION_PERMISSION_API_LEVEL = 33;

function handleBackgroundAudioChange(value: boolean) {
  updatePreferences({ backgroundAudio: value });

  const needsNotificationPermission =
    Platform.OS === 'android' &&
    Number(Platform.Version) >= NOTIFICATION_PERMISSION_API_LEVEL;

  if (value && needsNotificationPermission) {
    void PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
  }
}

export function SettingsAudioScreen() {
  const backgroundAudio = usePreference('backgroundAudio');

  return (
    <SettingsScreen>
      <SettingsSection footer={BACKGROUND_AUDIO_FOOTER}>
        <SettingsToggleRow
          title='Background audio'
          value={backgroundAudio}
          onValueChange={handleBackgroundAudioChange}
        />
      </SettingsSection>
    </SettingsScreen>
  );
}
