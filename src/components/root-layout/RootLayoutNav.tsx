import { SystemBars } from 'react-native-edge-to-edge';

import { DarkTheme, Stack, ThemeProvider } from 'expo-router';

import { ForceUpdateModal } from '@app/components/force-update-modal/ForceUpdateModal';
import { useOTAUpdates } from '@app/hooks/use-ota-updates';
import { useStartupMark } from '@app/hooks/use-startup-mark';
import { isLaunchSplashVisible } from '@app/lib/launchSplash';
import { Providers } from '@app/providers/Providers';
import { theme } from '@app/styles/themes';
import { nativeStackScreenOptions } from '@app/utils/navigation/nativeStackOptions';

import { LaunchEffects } from './LaunchEffects';
import { RouterEffects } from './RouterEffects';

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: theme.color.background.dark,
    border: theme.color.border.dark,
    card: theme.color.background.dark,
    primary: theme.colorPrimary,
    text: theme.color.text.dark,
  },
};

const rootStackScreens = [
  'streams',
  'chat',
  'auth',
  'preferences',
  'dev-tools',
] as const;

export function RootLayoutNav() {
  useStartupMark('root_layout_render');
  useOTAUpdates();

  return (
    <ThemeProvider value={navigationTheme}>
      <Providers>
        <SystemBars style='light' />
        <RouterEffects />
        <LaunchEffects />
        <ForceUpdateModal />
        <Stack
          screenOptions={{
            headerShown: false,
            statusBarStyle: 'light',
            contentStyle: {
              backgroundColor: theme.color.background.dark,
            },
          }}
        >
          <Stack.Screen name='index' options={{ animation: 'none' }} />
          <Stack.Screen name='onboarding' options={{ animation: 'none' }} />
          <Stack.Screen
            name='tabs'
            options={() => ({
              animation: isLaunchSplashVisible() ? 'none' : 'fade',
            })}
          />
          {rootStackScreens.map(screenName => (
            <Stack.Screen key={screenName} name={screenName} />
          ))}
          <Stack.Screen
            name='category/[id]'
            options={{
              ...nativeStackScreenOptions,
              title: '',
              headerBackButtonDisplayMode: 'minimal',
            }}
          />
          <Stack.Screen
            name='auth-sheet'
            options={{
              presentation: 'formSheet',
              sheetGrabberVisible: true,
              sheetAllowedDetents: 'fitToContents',
              sheetCornerRadius: theme.radius.xl,
              contentStyle: {
                backgroundColor: theme.color.surface.dark,
              },
            }}
          />
          <Stack.Screen
            name='feedback'
            options={{
              presentation: 'formSheet',
              sheetGrabberVisible: true,
              sheetAllowedDetents: [0.85],
              sheetCornerRadius: theme.radius.xl,
              contentStyle: {
                backgroundColor: theme.color.surface.dark,
              },
            }}
          />
        </Stack>
      </Providers>
    </ThemeProvider>
  );
}
