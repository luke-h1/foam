import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { router } from 'expo-router';

import { ActionButton } from '@app/components/action-button/ActionButton';
import { GlassButton } from '@app/components/glass-button/GlassButton';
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
      <GlassButton
        icon='gearshape'
        iconSize={20}
        label='Chat settings'
        onPress={onOpenSettingsSheet}
        size={COMPOSER_CONTROL_SIZE}
      />

      <ActionButton
        title='Sign in to chat'
        onPress={() => router.push('/auth-sheet')}
        style={styles.signIn}
      />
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
  signIn: {
    flex: 1,
    minHeight: COMPOSER_CONTROL_SIZE,
  },
});
