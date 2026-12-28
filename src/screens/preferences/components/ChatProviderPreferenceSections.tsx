import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { SettingsToggleRow } from '@app/components/settings-section/SettingsToggleRow';
import { updatePreferences, usePreference } from '@app/store/preference-store';

import { PROVIDER_PREFERENCE_SECTIONS } from '../constants';

function ProviderSection({
  section,
}: {
  section: (typeof PROVIDER_PREFERENCE_SECTIONS)[number];
}) {
  const emotesEnabled = usePreference(section.emotes);
  const badgesEnabled = usePreference(section.badges);

  return (
    <SettingsSection title={section.title}>
      <SettingsToggleRow
        title='Emotes'
        value={emotesEnabled}
        onValueChange={value => updatePreferences({ [section.emotes]: value })}
      />
      <SettingsToggleRow
        title='Badges'
        value={badgesEnabled}
        onValueChange={value => updatePreferences({ [section.badges]: value })}
      />
    </SettingsSection>
  );
}

export function ChatProviderPreferenceSections() {
  return PROVIDER_PREFERENCE_SECTIONS.map(section => (
    <ProviderSection key={section.title} section={section} />
  ));
}
