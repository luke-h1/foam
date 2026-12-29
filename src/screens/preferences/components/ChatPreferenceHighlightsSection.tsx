import { router } from 'expo-router';

import { SettingsLinkRow } from '@app/components/settings-section/SettingsLinkRow';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { SettingsToggleRow } from '@app/components/settings-section/SettingsToggleRow';
import { updatePreferences, usePreference } from '@app/store/preference-store';

import {
  CHAT_PREFERENCE_LABELS as LABELS,
  CHAT_PREFERENCE_SECTION_TITLES,
} from '../constants';

export function ChatPreferenceHighlightsSection() {
  const chatMentionHaptics = usePreference('chatMentionHaptics');

  return (
    <SettingsSection title={CHAT_PREFERENCE_SECTION_TITLES.highlights}>
      <SettingsLinkRow
        title={LABELS.highlightedPhrases}
        onPress={() => router.push('/tabs/settings/chat-highlights')}
      />
      <SettingsToggleRow
        title={LABELS.mentionFeedback}
        value={chatMentionHaptics}
        onValueChange={value =>
          updatePreferences({ chatMentionHaptics: value })
        }
      />
    </SettingsSection>
  );
}
