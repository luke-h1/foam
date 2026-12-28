import { useRef } from 'react';
import {
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  View,
} from 'react-native';

import { useScrollToTop } from '@app/hooks/use-scroll-to-top';
import { theme } from '@app/styles/themes';

import { ChatPreferenceAppearanceSection } from './components/ChatPreferenceAppearanceSection';
import { ChatPreferenceHighlightsSection } from './components/ChatPreferenceHighlightsSection';
import { ChatPreferenceMediaSection } from './components/ChatPreferenceMediaSection';
import { ChatPreferenceMessagesSection } from './components/ChatPreferenceMessagesSection';
import { ChatPreferenceModerationSection } from './components/ChatPreferenceModerationSection';
import { ChatPreview } from './components/ChatPreview';
import { ChatProviderPreferenceSections } from './components/ChatProviderPreferenceSections';

export function ChatPreferenceScreen() {
  const scrollRef = useRef<ScrollViewInstance>(null);

  useScrollToTop(scrollRef);

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.scroll}
      contentInsetAdjustmentBehavior='automatic'
      indicatorStyle='white'
      contentContainerStyle={styles.content}
    >
      <View style={styles.preview}>
        <ChatPreview />
      </View>
      <ChatPreferenceAppearanceSection />
      <ChatPreferenceMessagesSection />
      <ChatPreferenceHighlightsSection />
      <ChatPreferenceModerationSection />
      <ChatProviderPreferenceSections />
      <ChatPreferenceMediaSection />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: theme.space48,
    paddingHorizontal: theme.space16,
    paddingTop: theme.space16,
  },
  preview: {
    backgroundColor: theme.color.surface,
    borderCurve: 'continuous',
    borderRadius: theme.radius.lg,
    marginBottom: theme.space24,
    overflow: 'hidden',
    paddingVertical: theme.space12,
  },
  scroll: {
    flex: 1,
  },
});
