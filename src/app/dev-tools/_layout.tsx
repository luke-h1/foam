import { Stack } from 'expo-router';

import { withDevToolsGate } from '@app/components/dev-tools-gate/withDevToolsGate';
import { nativeStackScreenOptions } from '@app/utils/navigation/nativeStackOptions';

function DevToolsLayout() {
  return (
    <Stack
      screenOptions={{
        ...nativeStackScreenOptions,
        headerBackTitle: 'Dev tools',
      }}
    >
      <Stack.Screen name='changelog' options={{ title: 'Changelog demo' }} />
      <Stack.Screen name='sentry-demo' options={{ title: 'Sentry test' }} />
      <Stack.Screen
        name='image-benchmark'
        options={{ title: 'Image benchmark' }}
      />
      <Stack.Screen name='chat-perf' options={{ title: 'Chat perf' }} />
      <Stack.Screen
        name='env-vars'
        options={{ title: 'Environment variables' }}
      />
      <Stack.Screen name='synced-emotes' options={{ title: 'Synced emotes' }} />
    </Stack>
  );
}

export default withDevToolsGate(DevToolsLayout);
