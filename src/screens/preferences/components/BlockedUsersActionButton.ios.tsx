import { StyleSheet } from 'react-native';

import { Button, Host } from '@expo/ui/swift-ui';
import {
  buttonStyle,
  controlSize,
  frame,
  tint,
} from '@expo/ui/swift-ui/modifiers';

import { theme } from '@app/styles/themes';

import type { BlockedUsersActionButtonProps } from './BlockedUsersActionButton.types';

export function BlockedUsersActionButton({
  label,
  onPress,
  style,
  variant = 'primary',
}: BlockedUsersActionButtonProps) {
  const width = variant === 'destructive' ? 104 : 112;

  return (
    <Host style={[styles.host, { width }, style]}>
      <Button
        label={label}
        onPress={onPress}
        role={variant === 'destructive' ? 'destructive' : 'default'}
        systemImage={
          variant === 'destructive'
            ? 'person.crop.circle.badge.xmark'
            : 'arrow.clockwise'
        }
        modifiers={[
          buttonStyle(
            variant === 'destructive' ? 'bordered' : 'borderedProminent',
          ),
          controlSize('small'),
          tint(
            variant === 'destructive' ? theme.color.red : theme.color.accent,
          ),
          frame({ width, height: 36 }),
        ]}
      />
    </Host>
  );
}

const styles = StyleSheet.create({
  host: {
    flexShrink: 0,
    height: 36,
  },
});
