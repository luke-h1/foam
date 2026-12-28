import { Linking } from 'react-native';

import { SettingsLinkRow } from '@app/components/settings-section/SettingsLinkRow';
import { SettingsScreen } from '@app/components/settings-section/SettingsScreen';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';

import { AppStoreSection } from './components/AppStoreSection';
import { ExpoSection } from './components/ExpoSection';
import { OTADynamicSection } from './components/OtaDynamicSection';
import { OTASection } from './components/OtaSection';

export function DiagnosticsScreen() {
  return (
    <SettingsScreen>
      <AppStoreSection />
      <ExpoSection />
      {process.env.EXPO_OS === 'web' ? null : (
        <SettingsSection>
          <SettingsLinkRow
            title='Open system settings'
            onPress={() => void Linking.openSettings()}
          />
        </SettingsSection>
      )}
      <OTADynamicSection />
      <OTASection />
    </SettingsScreen>
  );
}
