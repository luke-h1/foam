import { SettingsRow } from '@app/components/settings-section/SettingsRow';
import { SettingsScreen } from '@app/components/settings-section/SettingsScreen';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { parseRemoteConfigValue } from '@app/hooks/firebase/remote-config-model';
import {
  defaultRemoteConfig,
  type RemoteConfigKey,
  type RemoteConfigSchema,
  useRemoteConfig,
} from '@app/hooks/firebase/use-remote-config';

import { ValueRow } from './components/ValueRow';

function formatConfigValue(
  raw: string,
  value: RemoteConfigSchema[RemoteConfigKey],
): string {
  return (value === raw ? raw : JSON.stringify(value, null, 2)) || '(empty)';
}

export function RemoteConfigScreen() {
  const { config, refetch, isRefetching } = useRemoteConfig();

  // SAFETY: defaultRemoteConfig is satisfies-checked against Record<RemoteConfigKey, string>
  const configKeys = Object.keys(defaultRemoteConfig) as RemoteConfigKey[];

  return (
    <SettingsScreen>
      <SettingsSection
        footer={`App variant: ${process.env.EXPO_PUBLIC_APP_VARIANT}`}
      >
        <SettingsRow
          title={isRefetching ? 'Fetching' : 'Fetch from server'}
          disabled={isRefetching}
          onPress={() => void refetch()}
        />
      </SettingsSection>

      {configKeys.map(key => {
        const entry = config[key];
        const defaultRaw = defaultRemoteConfig[key];

        return (
          <SettingsSection key={key} title={`${key} (${entry.source})`}>
            <ValueRow title='Server'>
              {formatConfigValue(entry.raw, entry.value)}
            </ValueRow>
            <ValueRow title='Default'>
              {formatConfigValue(
                defaultRaw,
                parseRemoteConfigValue(key, defaultRaw),
              )}
            </ValueRow>
          </SettingsSection>
        );
      })}
    </SettingsScreen>
  );
}
