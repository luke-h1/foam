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

import { ANALYTICS_FOOTER } from './constants';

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

export function SettingsOtherScreen() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const analyticsEnabled = usePreference('analyticsEnabled');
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
            <Text type='subhead' color='gray.textLow'>
              {ANALYTICS_FOOTER}
            </Text>
          }
        >
          <SettingsToggleRow
            title='Share analytics'
            subtitle='Help improve Foam with anonymous usage data'
            icon={{ icon: 'chart.bar' }}
            value={analyticsEnabled}
            onValueChange={value =>
              updatePreferences({ analyticsEnabled: value })
            }
          />
        </SettingsSection>
        {BackgroundAudio.isAvailable ? (
          <SettingsSection>
            <SettingsToggleRow
              title='Background audio'
              subtitle='Keep stream audio playing when you leave the app'
              icon={{ icon: 'headphones' }}
              value={backgroundAudio}
              onValueChange={handleBackgroundAudioChange}
            />
          </SettingsSection>
        ) : null}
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
