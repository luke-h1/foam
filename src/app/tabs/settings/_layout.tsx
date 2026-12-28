import { Stack } from 'expo-router';

import {
  nativeStackScreenOptions,
  nativeStackTabRootScreenOptions,
} from '@app/utils/navigation/nativeStackOptions';

export default function SettingsLayout() {
  return (
    <Stack
      screenOptions={{
        ...nativeStackScreenOptions,
        headerBackTitle: 'Settings',
      }}
    >
      <Stack.Screen
        name='index'
        options={{ title: 'Settings', ...nativeStackTabRootScreenOptions }}
      />
      <Stack.Screen name='about' options={{ title: 'About' }} />
      <Stack.Screen
        name='haptics-and-privacy'
        options={{ title: 'Haptics and privacy' }}
      />
      <Stack.Screen name='audio' options={{ title: 'Audio' }} />
      <Stack.Screen name='cache' options={{ title: 'Storage' }} />
      <Stack.Screen name='cached-images' options={{ title: 'Cached images' }} />
      <Stack.Screen name='blocked-terms' options={{ title: 'Blocked terms' }} />
      <Stack.Screen
        name='channel-surfing'
        options={{ title: 'Channel surfing' }}
      />
      <Stack.Screen
        name='chat-highlights'
        options={{ title: 'Highlighted phrases' }}
      />
      <Stack.Screen name='chat-preferences' options={{ title: 'Chat' }} />
      <Stack.Screen name='my-clips' options={{ title: 'My clips' }} />
      <Stack.Screen name='debug' options={{ title: 'Debug' }} />
      <Stack.Screen name='dev-tools' options={{ title: 'Dev tools' }} />
      <Stack.Screen name='diagnostics' options={{ title: 'Diagnostics' }} />
      <Stack.Screen
        name='emotes-and-badges'
        options={{
          title: 'Emotes and badges',
        }}
      />
      <Stack.Screen name='licenses' options={{ title: 'Licenses' }} />
      <Stack.Screen name='profile' options={{ title: 'Profile' }} />
      <Stack.Screen name='remote-config' options={{ title: 'Remote config' }} />
      <Stack.Screen name='saved-phrases' options={{ title: 'Saved phrases' }} />
      <Stack.Screen name='storybook' options={{ title: 'Storybook' }} />
    </Stack>
  );
}
