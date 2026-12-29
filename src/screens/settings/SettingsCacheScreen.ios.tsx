import { StyleSheet } from 'react-native';

import { Button, Form, Host, Section } from '@expo/ui/swift-ui';

import { confirmClearCache, confirmClearSavedData } from './util/cacheActions';

export function SettingsCacheScreen() {
  return (
    <Host style={styles.host}>
      <Form>
        <Section>
          <Button
            label='Clear cache'
            // oxlint-disable-next-line react-doctor/aria-role -- SwiftUI Button role, not ARIA
            role='destructive'
            onPress={confirmClearCache}
          />
          <Button
            label='Clear saved data'
            // oxlint-disable-next-line react-doctor/aria-role -- SwiftUI Button role, not ARIA
            role='destructive'
            onPress={confirmClearSavedData}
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
