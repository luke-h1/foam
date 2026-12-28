import { useState } from 'react';

import * as Clipboard from 'expo-clipboard';

import { PressableArea } from '@app/components/pressable-area/PressableArea';
import { SettingsRow } from '@app/components/settings-section/SettingsRow';
import { SettingsScreen } from '@app/components/settings-section/SettingsScreen';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { impact, selection } from '@app/lib/haptics';

import { ValueRow } from './components/ValueRow';

interface EnvVar {
  key: string;
  value: string | undefined;
  secret?: boolean;
}

/**
 * Only vars statically referenced as `process.env.EXPO_PUBLIC_*` are inlined at build time, and `process.env` is not iterable at runtime, so the list is written out. Non-`EXPO_PUBLIC_` `.env` entries never reach the app.
 */
function getEnvVars(): EnvVar[] {
  return [
    {
      key: 'EXPO_PUBLIC_APP_VARIANT',
      value: process.env.EXPO_PUBLIC_APP_VARIANT,
    },
    {
      key: 'EXPO_PUBLIC_TWITCH_CLIENT_ID',
      value: process.env.EXPO_PUBLIC_TWITCH_CLIENT_ID,
      secret: true,
    },
    {
      key: 'EXPO_PUBLIC_AUTH_PROXY_API_BASE_URL',
      value: process.env.EXPO_PUBLIC_AUTH_PROXY_API_BASE_URL,
    },
    {
      key: 'EXPO_PUBLIC_AUTH_PROXY_API_KEY',
      value: process.env.EXPO_PUBLIC_AUTH_PROXY_API_KEY,
      secret: true,
    },
    {
      key: 'EXPO_PUBLIC_ENABLE_SENTRY',
      value: process.env.EXPO_PUBLIC_ENABLE_SENTRY,
    },
    {
      key: 'EXPO_PUBLIC_SENTRY_DSN',
      value: process.env.EXPO_PUBLIC_SENTRY_DSN,
      secret: true,
    },
    {
      key: 'EXPO_PUBLIC_SENTRY_RELEASE',
      value: process.env.EXPO_PUBLIC_SENTRY_RELEASE,
    },
    {
      key: 'EXPO_PUBLIC_SENTRY_DIST',
      value: process.env.EXPO_PUBLIC_SENTRY_DIST,
    },
    {
      key: 'EXPO_PUBLIC_SENTRY_DEBUG',
      value: process.env.EXPO_PUBLIC_SENTRY_DEBUG,
    },
    {
      key: 'EXPO_PUBLIC_ENABLE_WDYR',
      value: process.env.EXPO_PUBLIC_ENABLE_WDYR,
    },
    {
      key: 'EXPO_PUBLIC_WITH_STORYBOOK',
      value: process.env.EXPO_PUBLIC_WITH_STORYBOOK,
    },
    {
      key: 'EXPO_PUBLIC_WITH_ROZENITE',
      value: process.env.EXPO_PUBLIC_WITH_ROZENITE,
    },
    { key: 'NODE_ENV', value: process.env.NODE_ENV },
    { key: 'EXPO_OS', value: process.env.EXPO_OS },
  ];
}

const ENV_VARS = getEnvVars();

async function copyEnvVar(entry: EnvVar): Promise<void> {
  if (entry.value == null) {
    return;
  }

  await Clipboard.setStringAsync(String(entry.value));
  impact('light');
}

function maskValue(value: string): string {
  if (value.length <= 6) {
    return '•'.repeat(value.length);
  }

  return `${value.slice(0, 4)}${'•'.repeat(value.length - 6)}${value.slice(-2)}`;
}

function getDisplayValue({ value, secret }: EnvVar, revealed: boolean): string {
  if (!value) {
    return 'undefined';
  }

  return secret && !revealed ? maskValue(value) : value;
}

export function EnvVarsScreen() {
  const [revealed, setRevealed] = useState(false);

  const toggleReveal = () => {
    selection();
    setRevealed(prev => !prev);
  };

  return (
    <SettingsScreen>
      <SettingsSection>
        <SettingsRow
          title={revealed ? 'Hide secrets' : 'Reveal secrets'}
          onPress={toggleReveal}
        />
      </SettingsSection>

      <SettingsSection
        title={`${ENV_VARS.filter(entry => entry.value).length} of ${ENV_VARS.length} set`}
        footer='Tap a value to copy it. Only EXPO_PUBLIC_ variables reach the app.'
      >
        {ENV_VARS.map(entry => (
          <PressableArea
            key={entry.key}
            accessibilityRole='button'
            disabled={!entry.value}
            onPress={() => void copyEnvVar(entry)}
          >
            <ValueRow title={entry.key}>
              {getDisplayValue(entry, revealed)}
            </ValueRow>
          </PressableArea>
        ))}
      </SettingsSection>
    </SettingsScreen>
  );
}
