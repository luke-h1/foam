import { Section, Text as NativeText, Toggle } from '@expo/ui/swift-ui';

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
import { ChatPreferenceFormPicker } from './ChatPreferenceFormPicker';

export function ChatPreferenceFormMessagesSection() {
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
    <Section
      title={CHAT_PREFERENCE_SECTION_TITLES.messages}
      footer={<NativeText>{CHAT_PREFERENCE_FOOTERS.messages}</NativeText>}
    >
      <Toggle
        label={LABELS.recentMessages}
        isOn={preferences.showRecentMessages}
        onIsOnChange={value => updatePreferences({ showRecentMessages: value })}
      />
      {MESSAGE_TOGGLES.map(row => (
        <Toggle
          key={row.key}
          label={row.label}
          isOn={preferences[row.key]}
          onIsOnChange={value => updatePreferences({ [row.key]: value })}
        />
      ))}
      <ChatPreferenceFormPicker
        label={LABELS.timestampFormat}
        options={TIMESTAMP_FORMAT_OPTIONS}
        value={preferences.chatTimestampFormat}
        onValueChange={value =>
          updatePreferences({ chatTimestampFormat: value })
        }
      />
      <ChatPreferenceFormPicker
        label={LABELS.chatDelay}
        options={CHAT_DELAY_OPTIONS}
        value={preferences.chatDelay}
        onValueChange={value => updatePreferences({ chatDelay: value })}
      />
      <ChatPreferenceFormPicker
        label={LABELS.scrollback}
        options={SCROLLBACK_OPTIONS}
        value={preferences.chatScrollback}
        onValueChange={value => updatePreferences({ chatScrollback: value })}
      />
    </Section>
  );
}
