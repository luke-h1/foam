import { useRef } from 'react';
import {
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

import { ANALYTICS_FOOTER, SHAKE_TO_REPORT_ICON } from './constants';

export function SettingsHapticsAndPrivacyScreen() {
  const hapticFeedback = usePreference('hapticFeedback');
  const shakeToReport = usePreference('shakeToReport');
  const analyticsEnabled = usePreference('analyticsEnabled');
  const scrollRef = useRef<ScrollViewInstance>(null);

  useScrollToTop(scrollRef);

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        contentInsetAdjustmentBehavior='automatic'
        indicatorStyle='white'
        contentContainerStyle={styles.content}
      >
        <SettingsSection>
          <SettingsToggleRow
            title='Haptics'
            subtitle='Vibrate on send, refresh and setting changes'
            icon={{ icon: 'hand.tap' }}
            value={hapticFeedback}
            onValueChange={value =>
              updatePreferences({ hapticFeedback: value })
            }
          />
          <SettingsToggleRow
            title='Shake to report a problem'
            subtitle='Shake your phone to open the feedback form'
            icon={{ icon: SHAKE_TO_REPORT_ICON }}
            value={shakeToReport}
            onValueChange={value => updatePreferences({ shakeToReport: value })}
          />
        </SettingsSection>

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
