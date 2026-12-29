import { View } from 'react-native';

import { SettingsLinkRow } from '@app/components/settings-section/SettingsLinkRow';
import { SettingsScreen } from '@app/components/settings-section/SettingsScreen';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { openLicenseList } from '@app/lib/legal';
import { theme } from '@app/styles/themes';
import { openLinkInBrowser } from '@app/utils/browser/openLinkInBrowser';

import { AboutIdentity } from './components/AboutIdentity';
import { useAboutDetails } from './hooks/use-about-details';

export function AboutScreen() {
  const { websiteUrl, statusPageUrl, version, build, otaLabel } =
    useAboutDetails();

  return (
    <SettingsScreen>
      <SettingsSection>
        <View style={{ padding: theme.space16 }}>
          <AboutIdentity />
        </View>
        <SettingsLinkRow
          title='Website'
          onPress={() => openLinkInBrowser(websiteUrl)}
        />
        <SettingsLinkRow
          title='Status'
          onPress={() => openLinkInBrowser(statusPageUrl)}
        />
        <SettingsLinkRow
          title='Licenses'
          onPress={() => openLicenseList('Licenses')}
        />
      </SettingsSection>

      <SettingsSection>
        <SettingsLinkRow title='Version' value={version} />
        <SettingsLinkRow title='Build' value={build} />
        <SettingsLinkRow title='Update' value={otaLabel} />
      </SettingsSection>
    </SettingsScreen>
  );
}
