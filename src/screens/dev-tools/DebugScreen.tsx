import { StyleSheet, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import { ActionButton } from '@app/components/action-button/ActionButton';
import { SettingsRow } from '@app/components/settings-section/SettingsRow';
import { SettingsScreen } from '@app/components/settings-section/SettingsScreen';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { SettingsToggleRow } from '@app/components/settings-section/SettingsToggleRow';
import { Input } from '@app/components/ui/input/Input';
import { theme } from '@app/styles/themes';

import { PaintRendererSection } from './components/PaintRendererSection';
import { useDebugScreenState } from './hooks/use-debug-screen-state';

export function DebugScreen() {
  const {
    user,
    username,
    setUsername,
    channelName,
    setChannelName,
    reactQueryEnabled,
    accessToken,
    tokenKind,
    handleClearDebugStorage,
    handleToggleReactQueryDebug,
    handleConvertUsername,
    handleCopyToken,
    handleCopyStorageState,
    handleJoinChannel,
  } = useDebugScreenState();

  return (
    <KeyboardAvoidingView behavior='padding' style={styles.screen}>
      <SettingsScreen>
        <SettingsSection title='Storage'>
          <SettingsToggleRow
            title='RQ DevTools'
            value={reactQueryEnabled}
            onValueChange={handleToggleReactQueryDebug}
          />
          <SettingsRow
            title='Copy storage state'
            onPress={() => void handleCopyStorageState()}
          />
          <SettingsRow
            title='Clear storage'
            onPress={handleClearDebugStorage}
            danger
          />
        </SettingsSection>

        <PaintRendererSection />

        <SettingsSection title='Username to ID'>
          <View style={styles.inputRow}>
            <Input
              style={styles.input}
              placeholder='Username'
              value={username}
              onChangeText={setUsername}
              autoCapitalize='none'
              autoCorrect={false}
            />
            <ActionButton
              title='Copy'
              variant='secondary'
              size='small'
              onPress={() => void handleConvertUsername()}
            />
          </View>
        </SettingsSection>

        <SettingsSection
          title='Token'
          footer={
            accessToken
              ? `${tokenKind} · …${accessToken.slice(-16)}`
              : 'No token'
          }
        >
          <SettingsRow
            title='Copy access token'
            onPress={() => void handleCopyToken()}
          />
        </SettingsSection>

        <SettingsSection
          title='Join channel'
          footer={user ? `Signed in as ${user.display_name}` : undefined}
        >
          <View style={styles.inputRow}>
            <Input
              style={styles.input}
              placeholder='Channel'
              value={channelName}
              onChangeText={setChannelName}
              autoCapitalize='none'
              autoCorrect={false}
            />
            <ActionButton
              title='Join'
              variant='secondary'
              size='small'
              onPress={handleJoinChannel}
            />
          </View>
        </SettingsSection>
      </SettingsScreen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  input: {
    flex: 1,
  },
  inputRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space12,
    paddingHorizontal: theme.space16,
    paddingVertical: theme.space12,
  },
  screen: {
    flex: 1,
  },
});
