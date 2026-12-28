import { StyleSheet } from 'react-native';

import {
  Form,
  Host,
  Section,
  Text as NativeText,
  Toggle,
} from '@expo/ui/swift-ui';

import { updatePreferences, usePreference } from '@app/store/preference-store';

import { ANALYTICS_FOOTER } from './constants';

export function SettingsHapticsAndPrivacyScreen() {
  const hapticFeedback = usePreference('hapticFeedback');
  const shakeToReport = usePreference('shakeToReport');
  const analyticsEnabled = usePreference('analyticsEnabled');

  return (
    <Host style={styles.host}>
      <Form>
        <Section>
          <Toggle
            label='Haptics'
            isOn={hapticFeedback}
            onIsOnChange={value => updatePreferences({ hapticFeedback: value })}
          />
          <Toggle
            label='Shake to report a problem'
            isOn={shakeToReport}
            onIsOnChange={value => updatePreferences({ shakeToReport: value })}
          />
        </Section>
        <Section footer={<NativeText>{ANALYTICS_FOOTER}</NativeText>}>
          <Toggle
            label='Share analytics'
            isOn={analyticsEnabled}
            onIsOnChange={value =>
              updatePreferences({ analyticsEnabled: value })
            }
          />
        </Section>
      </Form>
    </Host>
  );
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
  },
});
