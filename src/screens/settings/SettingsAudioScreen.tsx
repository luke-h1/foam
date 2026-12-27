import { useRef } from 'react';
import {
  PermissionsAndroid,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  View,
} from 'react-native';

import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { SettingsToggleRow } from '@app/components/settings-section/SettingsToggleRow';
import { Text } from '@app/components/ui/text/Text';
import { useScrollToTop } from '@app/hooks/use-scroll-to-top';
import { updatePreferences, usePreference } from '@app/store/preference-store';
import { theme } from '@app/styles/themes';
import BackgroundAudio from '@modules/background-audio/src/BackgroundAudioModule';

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
  const scrollRef = useRef<ScrollViewInstance>(null);
  const backgroundAudio = usePreference('backgroundAudio');

  useScrollToTop(scrollRef);

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        contentInsetAdjustmentBehavior='automatic'
        contentContainerStyle={styles.content}
      >
        <SettingsSection
          footer={
            BackgroundAudio.hasMediaSession ? (
              <Text type='subhead' color='gray.textLow'>
                Pause and resume from the notification shade or Quick Settings.
              </Text>
            ) : null
          }
        >
          <SettingsToggleRow
            title='Background audio'
            subtitle='Keep listening when you leave Foam or lock your device'
            icon={{ icon: 'headphones' }}
            value={backgroundAudio}
            onValueChange={handleBackgroundAudioChange}
          />
        </SettingsSection>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.color.background.dark,
    flex: 1,
  },
  content: {
    paddingBottom: theme.space56,
    paddingHorizontal: theme.space16,
    paddingTop: theme.space16,
  },
});
