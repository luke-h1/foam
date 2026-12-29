import { SettingsRow } from '@app/components/settings-section/SettingsRow';
import { SettingsScreen } from '@app/components/settings-section/SettingsScreen';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';

import { confirmClearCache, confirmClearSavedData } from './util/cacheActions';

export function SettingsCacheScreen() {
  return (
    <SettingsScreen>
      <SettingsSection>
        <SettingsRow title='Clear cache' onPress={confirmClearCache} danger />
        <SettingsRow
          title='Clear saved data'
          onPress={confirmClearSavedData}
          danger
        />
      </SettingsSection>
    </SettingsScreen>
  );
}
