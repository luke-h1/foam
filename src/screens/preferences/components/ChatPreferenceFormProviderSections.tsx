import { Section, Toggle } from '@expo/ui/swift-ui';

import { updatePreferences, usePreference } from '@app/store/preference-store';

import { PROVIDER_PREFERENCE_SECTIONS } from '../constants';

function ProviderFormSection({
  section,
}: {
  section: (typeof PROVIDER_PREFERENCE_SECTIONS)[number];
}) {
  const emotesEnabled = usePreference(section.emotes);
  const badgesEnabled = usePreference(section.badges);

  return (
    <Section title={section.title}>
      <Toggle
        label='Emotes'
        isOn={emotesEnabled}
        onIsOnChange={value => updatePreferences({ [section.emotes]: value })}
      />
      <Toggle
        label='Badges'
        isOn={badgesEnabled}
        onIsOnChange={value => updatePreferences({ [section.badges]: value })}
      />
    </Section>
  );
}

export function ChatPreferenceFormProviderSections() {
  return PROVIDER_PREFERENCE_SECTIONS.map(section => (
    <ProviderFormSection key={section.title} section={section} />
  ));
}
