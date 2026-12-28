import { useEffect, useState } from 'react';

import Constants from 'expo-constants';

import { SettingsLinkRow } from '@app/components/settings-section/SettingsLinkRow';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';

import { getHermesVersion } from '../util/getHermesVersion';
import { getReleaseTypeAsync } from '../util/getReleaseTypeAsync';

export function ExpoSection() {
  const [envName, setEnvName] = useState<string | null>(null);

  const sdkVersion =
    Constants.expoConfig?.sdkVersion?.split('.')[0] ?? 'Unknown';

  useEffect(() => {
    void getReleaseTypeAsync().then(name => {
      setEnvName(name);
    });
  }, []);

  const hermes = getHermesVersion();

  return (
    <SettingsSection title='Expo'>
      <SettingsLinkRow title='SDK' value={sdkVersion} />
      <SettingsLinkRow title='Environment' value={envName || 'Unknown'} />
      {hermes ? <SettingsLinkRow title='Hermes' value={hermes} /> : null}
      <SettingsLinkRow
        title='Mode'
        value={__DEV__ ? 'Development' : 'Production'}
      />
      <SettingsLinkRow
        title='Host'
        value={window.location?.href || 'Unknown'}
      />
    </SettingsSection>
  );
}
