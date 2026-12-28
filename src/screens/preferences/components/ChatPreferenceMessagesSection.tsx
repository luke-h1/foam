import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { SettingsSegmentedRow } from '@app/components/settings-section/SettingsSegmentedRow';
import { SettingsToggleRow } from '@app/components/settings-section/SettingsToggleRow';
import { Text } from '@app/components/ui/text/Text';
import { MESSAGE_TOGGLES } from '@app/constants/chat-preferences';
import { updatePreferences, usePreferences } from '@app/store/preference-store';

import {
  CHAT_DELAY_OPTIONS,
  CHAT_PREFERENCE_FOOTERS,
  CHAT_PREFERENCE_LABELS as LABELS,
  CHAT_PREFERENCE_SECTION_TITLES,
  SCROLLBACK_OPTIONS,
  TIMESTAMP_FORMAT_OPTIONS,
} from '../constants';

export function ChatPreferenceMessagesSection() {
  const preferences = usePreferences([
    'chatDelay',
    'chatScrollback',
    'chatTimestampFormat',
    'chatTimestamps',
    'highlightOwnMentions',
    'showInlineReplyContext',
    'showRecentMessages',
    'showUnreadJumpPill',
  ]);

  return (
    <SettingsSection
      title={CHAT_PREFERENCE_SECTION_TITLES.messages}
      footer={
        <Text color='textSecondary' type='footnote'>
          {CHAT_PREFERENCE_FOOTERS.messages}
        </Text>
      }
    >
      <SettingsToggleRow
        title={LABELS.recentMessages}
        value={preferences.showRecentMessages}
        onValueChange={value =>
          updatePreferences({ showRecentMessages: value })
        }
      />
      {MESSAGE_TOGGLES.map(row => (
        <SettingsToggleRow
          key={row.key}
          title={row.label}
          value={preferences[row.key]}
          onValueChange={value => updatePreferences({ [row.key]: value })}
        />
      ))}
      <SettingsSegmentedRow
        title={LABELS.timestampFormat}
        options={TIMESTAMP_FORMAT_OPTIONS}
        value={preferences.chatTimestampFormat}
        onValueChange={value =>
          updatePreferences({ chatTimestampFormat: value })
        }
      />
      <SettingsSegmentedRow
        title={LABELS.chatDelay}
        options={CHAT_DELAY_OPTIONS}
        value={preferences.chatDelay}
        onValueChange={value => updatePreferences({ chatDelay: value })}
      />
      <SettingsSegmentedRow
        title={LABELS.scrollback}
        options={SCROLLBACK_OPTIONS}
        value={preferences.chatScrollback}
        onValueChange={value => updatePreferences({ chatScrollback: value })}
      />
    </SettingsSection>
  );
}
