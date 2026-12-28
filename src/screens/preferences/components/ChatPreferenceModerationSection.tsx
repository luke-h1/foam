import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { SettingsSegmentedRow } from '@app/components/settings-section/SettingsSegmentedRow';
import { SettingsToggleRow } from '@app/components/settings-section/SettingsToggleRow';
import { updatePreferences, usePreference } from '@app/store/preference-store';

import {
  CHAT_PREFERENCE_LABELS as LABELS,
  CHAT_PREFERENCE_SECTION_TITLES,
  DELETED_STYLE_OPTIONS,
} from '../constants';

export function ChatPreferenceModerationSection() {
  const deletedMessageStyle = usePreference('deletedMessageStyle');
  const ignoreClearChat = usePreference('ignoreClearChat');

  return (
    <SettingsSection title={CHAT_PREFERENCE_SECTION_TITLES.moderation}>
      <SettingsSegmentedRow
        title={LABELS.deletedMessages}
        options={DELETED_STYLE_OPTIONS}
        value={deletedMessageStyle}
        onValueChange={value =>
          updatePreferences({ deletedMessageStyle: value })
        }
      />
      <SettingsToggleRow
        title={LABELS.keepHistoryOnClear}
        value={ignoreClearChat}
        onValueChange={value => updatePreferences({ ignoreClearChat: value })}
      />
    </SettingsSection>
  );
}
