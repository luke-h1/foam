import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Form, Host, RNHostView, Section } from '@expo/ui/swift-ui';

import { theme } from '@app/styles/themes';

import { ChatPreferenceFormAppearanceSection } from './components/ChatPreferenceFormAppearanceSection';
import { ChatPreferenceFormHighlightsSection } from './components/ChatPreferenceFormHighlightsSection';
import { ChatPreferenceFormMediaSection } from './components/ChatPreferenceFormMediaSection';
import { ChatPreferenceFormMessagesSection } from './components/ChatPreferenceFormMessagesSection';
import { ChatPreferenceFormModerationSection } from './components/ChatPreferenceFormModerationSection';
import { ChatPreferenceFormProviderSections } from './components/ChatPreferenceFormProviderSections';
import { ChatPreview } from './components/ChatPreview';

export function ChatPreferenceScreen() {
  const { width: windowWidth } = useWindowDimensions();

  return (
    <Host style={styles.host}>
      <Form>
        <Section>
          <RNHostView matchContents>
            <View style={{ width: windowWidth - theme.space16 * 2 }}>
              <ChatPreview />
            </View>
          </RNHostView>
        </Section>
        <ChatPreferenceFormAppearanceSection />
        <ChatPreferenceFormMessagesSection />
        <ChatPreferenceFormHighlightsSection />
        <ChatPreferenceFormModerationSection />
        <ChatPreferenceFormProviderSections />
        <ChatPreferenceFormMediaSection />
      </Form>
    </Host>
  );
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
  },
});
