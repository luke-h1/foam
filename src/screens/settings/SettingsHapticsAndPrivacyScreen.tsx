import { SettingsScreen } from '@app/components/settings-section/SettingsScreen';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { SettingsToggleRow } from '@app/components/settings-section/SettingsToggleRow';
import { updatePreferences, usePreference } from '@app/store/preference-store';

import { ANALYTICS_FOOTER } from './constants';

export function SettingsHapticsAndPrivacyScreen() {
  const hapticFeedback = usePreference('hapticFeedback');
  const shakeToReport = usePreference('shakeToReport');
  const analyticsEnabled = usePreference('analyticsEnabled');

  return (
    <SettingsScreen>
      <SettingsSection>
        <SettingsToggleRow
          title='Haptics'
          value={hapticFeedback}
          onValueChange={value => updatePreferences({ hapticFeedback: value })}
        />
        <SettingsToggleRow
          title='Shake to report a problem'
          value={shakeToReport}
          onValueChange={value => updatePreferences({ shakeToReport: value })}
        />
      </SettingsSection>

      <SettingsSection footer={ANALYTICS_FOOTER}>
        <SettingsToggleRow
          title='Share analytics'
          value={analyticsEnabled}
          onValueChange={value =>
            updatePreferences({ analyticsEnabled: value })
          }
        />
      </SettingsSection>
    </SettingsScreen>
  );
}
