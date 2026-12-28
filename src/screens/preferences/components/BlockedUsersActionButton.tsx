import { StyleSheet } from 'react-native';

import { PressableArea } from '@app/components/pressable-area/PressableArea';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

import type { BlockedUsersActionButtonProps } from './BlockedUsersActionButton.types';

export function BlockedUsersActionButton({
  label,
  onPress,
  style,
  variant = 'primary',
}: BlockedUsersActionButtonProps) {
  const isDestructive = variant === 'destructive';

  return (
    <PressableArea
      onPress={onPress}
      hitSlop={8}
      style={[
        styles.button,
        isDestructive ? styles.destructiveButton : styles.primaryButton,
        style,
      ]}
    >
      <Text
        type='subhead'
        weight='bold'
        style={isDestructive ? styles.destructiveLabel : styles.primaryLabel}
      >
        {label}
      </Text>
    </PressableArea>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderCurve: 'continuous',
    borderRadius: theme.radius.lg,
    justifyContent: 'center',
    paddingHorizontal: theme.space12,
    paddingVertical: theme.space8,
  },
  destructiveButton: {
    backgroundColor: theme.color.redSurface,
  },
  destructiveLabel: {
    color: theme.color.red,
  },
  primaryButton: {
    backgroundColor: theme.color.accent,
  },
  primaryLabel: {
    color: theme.color.background,
  },
});
