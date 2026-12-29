import { Section, Toggle } from '@expo/ui/swift-ui';

import { updatePreferences, usePreference } from '@app/store/preference-store';

import {
  CHAT_PREFERENCE_LABELS as LABELS,
  CHAT_PREFERENCE_SECTION_TITLES,
  DELETED_STYLE_OPTIONS,
} from '../constants';
import { ChatPreferenceFormPicker } from './ChatPreferenceFormPicker';

export function ChatPreferenceFormModerationSection() {
  const deletedMessageStyle = usePreference('deletedMessageStyle');
  const ignoreClearChat = usePreference('ignoreClearChat');

  return (
    <Section title={CHAT_PREFERENCE_SECTION_TITLES.moderation}>
      <ChatPreferenceFormPicker
        label={LABELS.deletedMessages}
        options={DELETED_STYLE_OPTIONS}
        value={deletedMessageStyle}
        onValueChange={value =>
          updatePreferences({ deletedMessageStyle: value })
        }
      />
      <Toggle
        label={LABELS.keepHistoryOnClear}
        isOn={ignoreClearChat}
        onIsOnChange={value => updatePreferences({ ignoreClearChat: value })}
      />
    </Section>
  );
}
