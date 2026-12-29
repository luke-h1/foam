import { ActivityIndicator } from 'react-native';

import * as Updates from 'expo-updates';

import { SettingsRow } from '@app/components/settings-section/SettingsRow';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { OTA_UPDATES_ACTIVE } from '@app/utils/app-update/constants';
import {
  checkAndFetchOtaUpdate,
  reloadIntoOtaUpdate,
} from '@app/utils/app-update/otaUpdateFlow';
import { logger } from '@app/utils/logger';

const OTA_DEV_TOOLS_ACTIONS = {
  pending: {
    action: 'dev_tools_reload',
    message: 'OTA reload triggered from dev tools',
  },
  available: {
    action: 'dev_tools_fetch',
    message: 'OTA check and fetch triggered from dev tools',
  },
  idle: {
    action: 'dev_tools_check',
    message: 'OTA check triggered from dev tools',
  },
} as const;

function logOtaDevToolsAction(updates: {
  isUpdatePending: boolean;
  isUpdateAvailable: boolean;
}): void {
  let state: keyof typeof OTA_DEV_TOOLS_ACTIONS = 'idle';

  if (updates.isUpdatePending) {
    state = 'pending';
  } else if (updates.isUpdateAvailable) {
    state = 'available';
  }

  const { action, message } = OTA_DEV_TOOLS_ACTIONS[state];

  logger.main.info(message, {
    name: 'ota_updates_service_info',
    category: 'OTAUpdatesService',
    action,
    source: state,
    updateState: state,
  });
}

function getActionTitle(updates: ReturnType<typeof Updates.useUpdates>) {
  if (updates.isDownloading) {
    return 'Downloading';
  }

  if (updates.isChecking) {
    return 'Checking';
  }

  if (updates.isUpdatePending) {
    return 'Reload app';
  }

  return updates.isUpdateAvailable ? 'Download and reload' : 'Check for update';
}

export function OTADynamicSection() {
  const updates = Updates.useUpdates();

  if (process.env.EXPO_OS === 'web') {
    return null;
  }

  const { checkError, lastCheckForUpdateTimeSinceRestart } = updates;

  const lastCheckTime = (
    lastCheckForUpdateTimeSinceRestart ?? new Date()
  ).toLocaleString('en-gb', {
    timeZoneName: 'short',
    dateStyle: 'short',
    timeStyle: 'short',
  });

  const handlePress = async () => {
    if (!OTA_UPDATES_ACTIVE) {
      alert('OTA updates are not available in this build.');
      return;
    }

    logOtaDevToolsAction(updates);

    if (updates.isUpdatePending) {
      await reloadIntoOtaUpdate();
      return;
    }

    if (await checkAndFetchOtaUpdate()) {
      await reloadIntoOtaUpdate();
    }
  };

  return (
    <SettingsSection
      title='OTA update'
      footer={
        checkError
          ? `Couldn't check for an update: ${checkError.message}`
          : `Last checked ${lastCheckTime}`
      }
    >
      <SettingsRow
        title={getActionTitle(updates)}
        onPress={() => void handlePress()}
        trailing={
          updates.isChecking || updates.isDownloading ? (
            <ActivityIndicator />
          ) : null
        }
      />
    </SettingsSection>
  );
}
