import { StyleSheet } from 'react-native';

import {
  Button as NativeButton,
  Form,
  Host,
  Section,
  Text as NativeText,
  TextField,
  Toggle,
} from '@expo/ui/swift-ui';
import {
  autocorrectionDisabled,
  textInputAutocapitalization,
} from '@expo/ui/swift-ui/modifiers';

import { PaintRendererSection } from './components/PaintRendererSection';
import { useDebugScreenState } from './hooks/use-debug-screen-state';

export function DebugScreen() {
  const {
    user,
    setUsername,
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
    <Host style={styles.host}>
      <Form>
        <Section title='Storage'>
          <Toggle
            label='RQ DevTools'
            isOn={reactQueryEnabled}
            onIsOnChange={handleToggleReactQueryDebug}
          />
          <NativeButton
            label='Copy storage state'
            onPress={() => void handleCopyStorageState()}
          />
          <NativeButton
            label='Clear storage'
            // oxlint-disable-next-line jsx-a11y/aria-role, react-doctor/aria-role -- SwiftUI Button role, not ARIA
            role='destructive'
            onPress={handleClearDebugStorage}
          />
        </Section>

        <PaintRendererSection />

        <Section title='Username to ID'>
          <TextField
            placeholder='Username'
            onTextChange={setUsername}
            modifiers={[
              autocorrectionDisabled(true),
              textInputAutocapitalization('never'),
            ]}
          />
          <NativeButton
            label='Copy user ID'
            onPress={() => void handleConvertUsername()}
          />
        </Section>

        <Section
          title='Token'
          footer={
            <NativeText>
              {accessToken
                ? `${tokenKind} · …${accessToken.slice(-16)}`
                : 'No token'}
            </NativeText>
          }
        >
          <NativeButton
            label='Copy access token'
            onPress={() => void handleCopyToken()}
          />
        </Section>

        <Section
          title='Join channel'
          footer={
            user ? (
              <NativeText>{`Signed in as ${user.display_name}`}</NativeText>
            ) : undefined
          }
        >
          <TextField
            placeholder='Channel'
            onTextChange={setChannelName}
            modifiers={[
              autocorrectionDisabled(true),
              textInputAutocapitalization('never'),
            ]}
          />
          <NativeButton label='Join channel' onPress={handleJoinChannel} />
        </Section>
      </Form>
    </Host>
  );
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
  },
});
