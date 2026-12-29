import { StyleSheet, View } from 'react-native';

import { SettingsScreen } from '@app/components/settings-section/SettingsScreen';
import { theme } from '@app/styles/themes';

import { ChatPreferenceAppearanceSection } from './components/ChatPreferenceAppearanceSection';
import { ChatPreferenceHighlightsSection } from './components/ChatPreferenceHighlightsSection';
import { ChatPreferenceMediaSection } from './components/ChatPreferenceMediaSection';
import { ChatPreferenceMessagesSection } from './components/ChatPreferenceMessagesSection';
import { ChatPreferenceModerationSection } from './components/ChatPreferenceModerationSection';
import { ChatPreview } from './components/ChatPreview';
import { ChatProviderPreferenceSections } from './components/ChatProviderPreferenceSections';

export function ChatPreferenceScreen() {
  return (
    <SettingsScreen>
      <View style={styles.preview}>
        <ChatPreview />
      </View>
      <ChatPreferenceAppearanceSection />
      <ChatPreferenceMessagesSection />
      <ChatPreferenceHighlightsSection />
      <ChatPreferenceModerationSection />
      <ChatProviderPreferenceSections />
      <ChatPreferenceMediaSection />
    </SettingsScreen>
  );
}

const styles = StyleSheet.create({
  preview: {
    backgroundColor: theme.color.surface,
    borderCurve: 'continuous',
    borderRadius: theme.radius.lg,
    marginBottom: theme.space24,
    overflow: 'hidden',
    paddingVertical: theme.space12,
  },
});
