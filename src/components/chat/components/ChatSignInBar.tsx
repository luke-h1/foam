import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { router } from 'expo-router';

import { Button } from '@app/components/button/Button';
import { GlassButtonSurface } from '@app/components/glass-button-surface/GlassButtonSurface';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

import {
  COMPOSER_CONTROL_SIZE,
  COMPOSER_PADDING,
  COMPOSER_ROW_GAP,
} from './chat-composer/util/composerSizing';

interface ChatSignInBarProps {
  includeHorizontalSafeArea: boolean;
  onOpenSettingsSheet: () => void;
}

export function ChatSignInBar({
  includeHorizontalSafeArea,
  onOpenSettingsSheet,
}: ChatSignInBarProps) {
  const insets = useSafeAreaInsets();
  const sideInsets = includeHorizontalSafeArea ? insets : { left: 0, right: 0 };

  return (
    <View
      testID='chat-sign-in-bar'
      style={[
        styles.row,
        {
          paddingBottom: insets.bottom + COMPOSER_PADDING.bottom,
          paddingLeft: COMPOSER_PADDING.horizontal + sideInsets.left,
          paddingRight: COMPOSER_PADDING.horizontal + sideInsets.right,
        },
      ]}
    >
      <GlassButtonSurface size={COMPOSER_CONTROL_SIZE}>
        <Button
          label='Chat settings'
          onPress={onOpenSettingsSheet}
          style={styles.settings}
        >
          <SymbolView name='gearshape' size={20} tintColor={theme.color.text} />
        </Button>
      </GlassButtonSurface>

      <Button
        label='Sign in to chat'
        onPress={() => router.push('/auth-sheet')}
        style={styles.signIn}
      >
        <Text type='headline' numberOfLines={1}>
          Sign in to chat
        </Text>
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    backgroundColor: theme.color.background,
    flexDirection: 'row',
    gap: COMPOSER_ROW_GAP,
    paddingTop: theme.space4,
  },
  settings: {
    alignItems: 'center',
    height: COMPOSER_CONTROL_SIZE,
    justifyContent: 'center',
    width: COMPOSER_CONTROL_SIZE,
  },
  signIn: {
    alignItems: 'center',
    backgroundColor: theme.color.accent,
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    flex: 1,
    justifyContent: 'center',
    minHeight: COMPOSER_CONTROL_SIZE,
    paddingHorizontal: theme.space16,
  },
});
