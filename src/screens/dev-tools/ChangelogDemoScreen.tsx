import { useState } from 'react';
import { Alert } from 'react-native';

import { SettingsLinkRow } from '@app/components/settings-section/SettingsLinkRow';
import { SettingsRow } from '@app/components/settings-section/SettingsRow';
import { SettingsScreen } from '@app/components/settings-section/SettingsScreen';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { theme } from '@app/styles/themes';
import type { ChangelogPresentOptions } from '@modules/changelog/src/Changelog.types';
import ChangelogModule from '@modules/changelog/src/ChangelogModule';

interface ChangelogState {
  currentVersion: string;
  latestSeenAppVersion: string | null;
  latestSeenOTAVersion: string | null;
}

const demoOptions: ChangelogPresentOptions = {
  configuration: {
    accentColorHex: theme.color.accent,
    doneButtonLabel: 'Done',
    nextButtonLabel: 'Next',
  },
  notes: [
    {
      version: 'demo-native',
      items: [
        {
          type: 'list',
          title: 'Native changelog sheet',
          rows: [
            {
              symbolSystemName: 'sparkles',
              title: 'Typed payload',
              description:
                'The app calls the local module through the exported TypeScript interface.',
            },
            {
              symbolSystemName: 'iphone',
              title: 'SwiftUI presentation',
              description:
                'The native module decodes the payload and presents this sheet from the current view controller.',
            },
          ],
        },
        {
          type: 'media',
          mediaKind: 'image',
          url: 'https://picsum.photos/seed/foam-changelog/900/900',
          title: 'Media page',
          description:
            'Image and video changelog pages use the same discriminated TypeScript item shape.',
        },
      ],
    },
    {
      version: 'demo-ota',
      items: [
        {
          type: 'list',
          title: 'OTA update notes',
          rows: [
            {
              symbolSystemName: 'bolt.fill',
              title: 'OTA marker',
              description:
                'Passing otaVersion marks the OTA seen key instead of the app version key.',
            },
          ],
        },
      ],
    },
  ],
  version: 'demo-native',
};

function readChangelogState(): ChangelogState {
  return {
    currentVersion: ChangelogModule.getCurrentAppVersion(),
    latestSeenAppVersion: ChangelogModule.getLatestSeenAppVersion(),
    latestSeenOTAVersion: ChangelogModule.getLatestSeenOTAVersion(),
  };
}

export function ChangelogDemoScreen() {
  const [state, setState] = useState<ChangelogState>(() =>
    readChangelogState(),
  );

  const refreshState = () => {
    setState(readChangelogState());
  };

  const handlePresentCurrent = async () => {
    try {
      await ChangelogModule.present(demoOptions);
      refreshState();
    } catch (error) {
      Alert.alert('Changelog failed', String(error));
    }
  };

  const handlePresentOTA = async () => {
    try {
      await ChangelogModule.present({
        ...demoOptions,
        otaVersion: 'demo-ota',
      });
      refreshState();
    } catch (error) {
      Alert.alert('Changelog failed', String(error));
    }
  };

  const handleReset = () => {
    ChangelogModule.resetSeenVersions();
    refreshState();
  };

  return (
    <SettingsScreen>
      <SettingsSection>
        <SettingsLinkRow title='App version' value={state.currentVersion} />
        <SettingsLinkRow
          title='Last seen app version'
          value={state.latestSeenAppVersion ?? 'None'}
        />
        <SettingsLinkRow
          title='Last seen OTA version'
          value={state.latestSeenOTAVersion ?? 'None'}
        />
      </SettingsSection>

      <SettingsSection>
        <SettingsRow
          title='Show app changelog'
          onPress={() => void handlePresentCurrent()}
        />
        <SettingsRow
          title='Show OTA changelog'
          onPress={() => void handlePresentOTA()}
        />
        <SettingsRow title='Reset seen versions' onPress={handleReset} />
      </SettingsSection>
    </SettingsScreen>
  );
}
