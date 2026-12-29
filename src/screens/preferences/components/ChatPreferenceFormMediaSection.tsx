import { Section, Text as NativeText, Toggle } from '@expo/ui/swift-ui';

import { updatePreferences, usePreference } from '@app/store/preference-store';

import {
  CHAT_PREFERENCE_FOOTERS,
  CHAT_PREFERENCE_LABELS as LABELS,
  CHAT_PREFERENCE_SECTION_TITLES,
} from '../constants';

export function ChatPreferenceFormMediaSection() {
  const disableEmoteAnimations = usePreference('disableEmoteAnimations');
  const showChatGifs = usePreference('showChatGifs');

  return (
    <Section
      title={CHAT_PREFERENCE_SECTION_TITLES.media}
      footer={<NativeText>{CHAT_PREFERENCE_FOOTERS.media}</NativeText>}
    >
      <Toggle
        label={LABELS.disableEmoteAnimations}
        isOn={disableEmoteAnimations}
        onIsOnChange={value =>
          updatePreferences({ disableEmoteAnimations: value })
        }
      />
      <Toggle
        label={LABELS.showChatGifs}
        isOn={showChatGifs}
        onIsOnChange={value => updatePreferences({ showChatGifs: value })}
      />
    </Section>
  );
}
