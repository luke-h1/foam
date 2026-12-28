import { SettingsScreen } from '@app/components/settings-section/SettingsScreen';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { SettingsToggleRow } from '@app/components/settings-section/SettingsToggleRow';
import { updatePreferences } from '@app/store/preference-store';

import { useDevtoolsToggleValues } from './hooks/use-devtools-toggle-values';
import {
  DEVTOOLS_DIAGNOSTICS_ROUTES,
  DEVTOOLS_ROUTES,
  DEVTOOLS_TOGGLE_SECTIONS,
} from './util/settingsMenu';
import { toLinkRow } from './util/toLinkRow';

export function SettingsDevtoolsScreen() {
  const toggleValues = useDevtoolsToggleValues();

  return (
    <SettingsScreen>
      <SettingsSection title='Diagnostics'>
        {DEVTOOLS_DIAGNOSTICS_ROUTES.map(toLinkRow)}
      </SettingsSection>

      {DEVTOOLS_TOGGLE_SECTIONS.map(section => (
        <SettingsSection key={section.title} title={section.title}>
          {section.toggles.map(toggle => (
            <SettingsToggleRow
              key={toggle.key}
              title={toggle.label}
              value={toggleValues[toggle.key]}
              onValueChange={value =>
                updatePreferences({ [toggle.key]: value })
              }
            />
          ))}
        </SettingsSection>
      ))}

      <SettingsSection title='Tools'>
        {DEVTOOLS_ROUTES.map(toLinkRow)}
      </SettingsSection>
    </SettingsScreen>
  );
}
