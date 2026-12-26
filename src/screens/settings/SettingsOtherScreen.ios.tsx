import { StyleSheet } from 'react-native';

import {
  Form,
  Host,
  Section,
  Text as NativeText,
  Toggle,
} from '@expo/ui/swift-ui';

import { updatePreferences, usePreference } from '@app/store/preference-store';
import BackgroundAudio from '@modules/background-audio/src/BackgroundAudioModule';

import { ANALYTICS_FOOTER } from './constants';

export function SettingsOtherScreen() {
  const analyticsEnabled = usePreference('analyticsEnabled');
  const backgroundAudio = usePreference('backgroundAudio');

  return (
    <Host style={styles.host}>
      <Form>
        <Section footer={<NativeText>{ANALYTICS_FOOTER}</NativeText>}>
          <Toggle
            label='Share analytics'
            systemImage='chart.bar'
            isOn={analyticsEnabled}
            onIsOnChange={value =>
              updatePreferences({ analyticsEnabled: value })
            }
          />
        </Section>
        {BackgroundAudio.isAvailable ? (
          <Section
            footer={
              <NativeText>
                Keep stream audio playing when you leave the app or lock the
                screen.
              </NativeText>
            }
          >
            <Toggle
              label='Background audio'
              systemImage='headphones'
              isOn={backgroundAudio}
              onIsOnChange={value =>
                updatePreferences({ backgroundAudio: value })
              }
            />
          </Section>
        ) : null}
      </Form>
    </Host>
  );
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
  },
});
