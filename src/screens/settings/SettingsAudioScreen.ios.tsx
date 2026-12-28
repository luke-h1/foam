import { StyleSheet } from 'react-native';

import {
  Form,
  Host,
  Section,
  Text as NativeText,
  Toggle,
} from '@expo/ui/swift-ui';

import { updatePreferences, usePreference } from '@app/store/preference-store';

import { BACKGROUND_AUDIO_FOOTER } from './constants';

export function SettingsAudioScreen() {
  const backgroundAudio = usePreference('backgroundAudio');

  return (
    <Host style={styles.host}>
      <Form>
        <Section footer={<NativeText>{BACKGROUND_AUDIO_FOOTER}</NativeText>}>
          <Toggle
            label='Background audio'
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
