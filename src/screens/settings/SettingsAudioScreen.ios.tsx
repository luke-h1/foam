import { StyleSheet } from 'react-native';

import {
  Form,
  Host,
  Section,
  Text as NativeText,
  Toggle,
} from '@expo/ui/swift-ui';

import { updatePreferences, usePreference } from '@app/store/preference-store';

export function SettingsAudioScreen() {
  const backgroundAudio = usePreference('backgroundAudio');

  return (
    <Host style={styles.host}>
      <Form>
        <Section
          footer={
            <NativeText>
              Keep listening when you leave Foam or lock your device. Pause and
              resume from the lock screen or Control Center.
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
      </Form>
    </Host>
  );
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
  },
});
