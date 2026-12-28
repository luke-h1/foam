import { Button, Section, Toggle } from '@expo/ui/swift-ui';
import { router } from 'expo-router';

import { updatePreferences, usePreference } from '@app/store/preference-store';

import {
  CHAT_PREFERENCE_LABELS as LABELS,
  CHAT_PREFERENCE_SECTION_TITLES,
} from '../constants';

export function ChatPreferenceFormHighlightsSection() {
  const chatMentionHaptics = usePreference('chatMentionHaptics');

  return (
    <Section title={CHAT_PREFERENCE_SECTION_TITLES.highlights}>
      <Button
        label={LABELS.highlightedPhrases}
        onPress={() => router.push('/tabs/settings/chat-highlights')}
      />
      <Toggle
        label={LABELS.mentionFeedback}
        isOn={chatMentionHaptics}
        onIsOnChange={value => updatePreferences({ chatMentionHaptics: value })}
      />
    </Section>
  );
}
