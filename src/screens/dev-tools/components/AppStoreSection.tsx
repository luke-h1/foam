import { useState } from 'react';

import * as Application from 'expo-application';

import { SettingsLinkRow } from '@app/components/settings-section/SettingsLinkRow';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { getStoreUrlAsync } from '@app/utils/app-update/getStoreUrlAsync';
import { openLinkInBrowser } from '@app/utils/browser/openLinkInBrowser';

export function AppStoreSection() {
  const [canOpenStore, setCanOpenStore] = useState(true);

  if (process.env.EXPO_OS === 'web') {
    return null;
  }

  const handlePress = async () => {
    const appStoreLink = await getStoreUrlAsync();
    setCanOpenStore(Boolean(appStoreLink));

    if (appStoreLink) {
      openLinkInBrowser(appStoreLink);
    }
  };

  return (
    <SettingsSection
      title={process.env.EXPO_OS === 'ios' ? 'App Store' : 'Play Store'}
    >
      <SettingsLinkRow
        title={canOpenStore ? 'Check for app updates' : 'App not available'}
        value={`${Application.nativeApplicationVersion} (${Application.nativeBuildVersion})`}
        onPress={() => void handlePress()}
      />
      <SettingsLinkRow
        title={process.env.EXPO_OS === 'ios' ? 'Bundle ID' : 'App ID'}
        value={Application.applicationId ?? 'Unknown'}
      />
    </SettingsSection>
  );
}
