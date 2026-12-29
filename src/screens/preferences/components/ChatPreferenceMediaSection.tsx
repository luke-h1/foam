import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { SettingsToggleRow } from '@app/components/settings-section/SettingsToggleRow';
import { updatePreferences, usePreference } from '@app/store/preference-store';

import {
  CHAT_PREFERENCE_FOOTERS,
  CHAT_PREFERENCE_LABELS as LABELS,
  CHAT_PREFERENCE_SECTION_TITLES,
} from '../constants';

export function ChatPreferenceMediaSection() {
  const disableEmoteAnimations = usePreference('disableEmoteAnimations');
  const showChatGifs = usePreference('showChatGifs');

  return (
    <SettingsSection
      title={CHAT_PREFERENCE_SECTION_TITLES.media}
      footer={CHAT_PREFERENCE_FOOTERS.media}
    >
      <SettingsToggleRow
        title={LABELS.disableEmoteAnimations}
        value={disableEmoteAnimations}
        onValueChange={value =>
          updatePreferences({ disableEmoteAnimations: value })
        }
      />
      <SettingsToggleRow
        title={LABELS.showChatGifs}
        value={showChatGifs}
        onValueChange={value => updatePreferences({ showChatGifs: value })}
      />
    </SettingsSection>
  );
}
