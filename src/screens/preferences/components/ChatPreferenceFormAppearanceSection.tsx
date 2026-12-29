import { Section, Toggle } from '@expo/ui/swift-ui';

import { DENSITY_OPTIONS } from '@app/constants/chat-preferences';
import { updatePreferences, usePreference } from '@app/store/preference-store';
import { EMOJI_STYLE_OPTIONS } from '@app/utils/emoji/emojiEmotes';

import {
  CHAT_PREFERENCE_LABELS as LABELS,
  CHAT_PREFERENCE_SECTION_TITLES,
  FONT_SCALE_OPTIONS,
} from '../constants';
import { ChatPreferenceFormPicker } from './ChatPreferenceFormPicker';

export function ChatPreferenceFormAppearanceSection() {
  const chatDensity = usePreference('chatDensity');
  const chatFontScale = usePreference('chatFontScale');
  const emojiStyle = usePreference('emojiStyle');
  const showAlternatingChatRows = usePreference('showAlternatingChatRows');
  const animate = usePreference('animate');

  return (
    <Section title={CHAT_PREFERENCE_SECTION_TITLES.appearance}>
      <ChatPreferenceFormPicker
        label={LABELS.density}
        options={DENSITY_OPTIONS}
        value={chatDensity}
        onValueChange={value => updatePreferences({ chatDensity: value })}
      />
      <ChatPreferenceFormPicker
        label={LABELS.fontScale}
        options={FONT_SCALE_OPTIONS}
        value={chatFontScale}
        onValueChange={value => updatePreferences({ chatFontScale: value })}
      />
      <ChatPreferenceFormPicker
        label={LABELS.emojiSet}
        options={EMOJI_STYLE_OPTIONS}
        value={emojiStyle}
        onValueChange={value => updatePreferences({ emojiStyle: value })}
      />
      <Toggle
        label={LABELS.alternatingRows}
        isOn={showAlternatingChatRows}
        onIsOnChange={value =>
          updatePreferences({ showAlternatingChatRows: value })
        }
      />
      <Toggle
        label={LABELS.animate}
        isOn={animate}
        onIsOnChange={value => updatePreferences({ animate: value })}
      />
    </Section>
  );
}
