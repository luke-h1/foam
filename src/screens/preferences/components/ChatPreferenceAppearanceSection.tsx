import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { SettingsSegmentedRow } from '@app/components/settings-section/SettingsSegmentedRow';
import { SettingsToggleRow } from '@app/components/settings-section/SettingsToggleRow';
import { DENSITY_OPTIONS } from '@app/constants/chat-preferences';
import { updatePreferences, usePreference } from '@app/store/preference-store';
import { EMOJI_STYLE_OPTIONS } from '@app/utils/emoji/emojiEmotes';

import {
  CHAT_PREFERENCE_LABELS as LABELS,
  CHAT_PREFERENCE_SECTION_TITLES,
  FONT_SCALE_OPTIONS,
} from '../constants';

export function ChatPreferenceAppearanceSection() {
  const chatDensity = usePreference('chatDensity');
  const chatFontScale = usePreference('chatFontScale');
  const emojiStyle = usePreference('emojiStyle');
  const showAlternatingChatRows = usePreference('showAlternatingChatRows');
  const animate = usePreference('animate');

  return (
    <SettingsSection title={CHAT_PREFERENCE_SECTION_TITLES.appearance}>
      <SettingsSegmentedRow
        title={LABELS.density}
        options={DENSITY_OPTIONS}
        value={chatDensity}
        onValueChange={value => updatePreferences({ chatDensity: value })}
      />
      <SettingsSegmentedRow
        title={LABELS.fontScale}
        options={FONT_SCALE_OPTIONS}
        value={chatFontScale}
        onValueChange={value => updatePreferences({ chatFontScale: value })}
      />
      <SettingsSegmentedRow
        title={LABELS.emojiSet}
        options={EMOJI_STYLE_OPTIONS}
        value={emojiStyle}
        onValueChange={value => updatePreferences({ emojiStyle: value })}
      />
      <SettingsToggleRow
        title={LABELS.alternatingRows}
        value={showAlternatingChatRows}
        onValueChange={value =>
          updatePreferences({ showAlternatingChatRows: value })
        }
      />
      <SettingsToggleRow
        title={LABELS.animate}
        value={animate}
        onValueChange={value => updatePreferences({ animate: value })}
      />
    </SettingsSection>
  );
}
