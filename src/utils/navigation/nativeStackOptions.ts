import { Platform } from 'react-native';

import { theme } from '@app/styles/themes';

const isIOS = Platform.OS === 'ios';

export const nativeStackScreenOptions = {
  headerShown: true,
  headerLargeTitle: false,
  headerTransparent: isIOS,
  headerLargeTitleShadowVisible: false,
  headerShadowVisible: false,
  headerTintColor: theme.color.text,
  headerStyle: isIOS ? undefined : { backgroundColor: theme.color.background },
  contentStyle: { backgroundColor: theme.color.background },
} as const;

export const nativeStackTabRootScreenOptions = {
  headerLargeTitle: isIOS,
  headerTransparent: isIOS,
} as const;
