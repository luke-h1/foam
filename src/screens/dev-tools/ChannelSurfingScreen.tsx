import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import {
  channel,
  checkForUpdateAsync,
  fetchUpdateAsync,
  reloadAsync,
  runtimeVersion,
  setUpdateRequestHeadersOverride,
  updateId,
} from 'expo-updates';

import { ActionButton } from '@app/components/action-button/ActionButton';
import { SettingsLinkRow } from '@app/components/settings-section/SettingsLinkRow';
import { SettingsScreen } from '@app/components/settings-section/SettingsScreen';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { Input } from '@app/components/ui/input/Input';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

export function ChannelSurfingScreen() {
  const [channelInput, setChannelInput] = useState('');
  const [busy, setBusy] = useState(false);

  const surf = useCallback(async () => {
    const next = channelInput.trim();

    if (!next) {
      Alert.alert('Enter a channel', 'e.g. pr-123, internal, testflight');
      return;
    }

    setBusy(true);

    try {
      setUpdateRequestHeadersOverride({ 'expo-channel-name': next });
      const result = await checkForUpdateAsync();

      if (!result.isAvailable) {
        Alert.alert(
          'No update found',
          `No update available on channel "${next}" for runtime ${runtimeVersion}.`,
        );

        setBusy(false);
        return;
      }

      // oxlint-disable-next-line react-doctor/async-parallel -- the update must finish downloading before the reload
      await fetchUpdateAsync();

      await reloadAsync();
    } catch (error) {
      setBusy(false);
      Alert.alert(
        'Failed to surf',
        error instanceof Error ? error.message : String(error),
      );
    }
  }, [channelInput]);

  const reset = useCallback(() => {
    Alert.alert(
      'Reset channel?',
      'Returns to the original build channel and reloads.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);

            try {
              setUpdateRequestHeadersOverride(null);
              await reloadAsync();
            } catch (error) {
              setBusy(false);
              Alert.alert(
                'Failed to reset',
                error instanceof Error ? error.message : String(error),
              );
            }
          },
        },
      ],
    );
  }, []);

  return (
    <SettingsScreen>
      <SettingsSection>
        <SettingsLinkRow title='Channel' value={channel || 'Unknown'} />
        <SettingsLinkRow
          title='Runtime version'
          value={runtimeVersion ?? 'Unknown'}
        />
        <SettingsLinkRow title='Update ID' value={updateId ?? 'Embedded'} />
      </SettingsSection>

      <View style={styles.actions}>
        <Input
          autoCapitalize='none'
          autoCorrect={false}
          editable={!busy}
          placeholder='Channel, for example pr-579'
          value={channelInput}
          onChangeText={setChannelInput}
        />
        <ActionButton
          title='Load channel'
          loading={busy}
          onPress={() => void surf()}
        />
        <ActionButton
          title='Reset channel'
          variant='plain'
          disabled={busy}
          onPress={reset}
        />
        <Text color='textSecondary' type='footnote'>
          If an update stops the app from starting, force quit and open it
          again. It goes back to the build channel.
        </Text>
      </View>
    </SettingsScreen>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: theme.space12,
  },
});
