// "shape" here is @expo/ui API naming (clipShape, contentShape), not a naming choice.
// oxlint-disable anti-slop/no-shape-in-symbol-names
import { StyleSheet } from 'react-native';

import {
  Button,
  Shape,
  Text as ComposeText,
  TextButton,
} from '@expo/ui/jetpack-compose';
import { size } from '@expo/ui/jetpack-compose/modifiers';

import { FoamComposeHost } from '@app/components/compose-host/FoamComposeHost';
import { theme } from '@app/styles/themes';

import type { BlockedUsersActionButtonProps } from './BlockedUsersActionButton.types';

export function BlockedUsersActionButton({
  label,
  onPress,
  style,
  variant = 'primary',
}: BlockedUsersActionButtonProps) {
  const isDestructive = variant === 'destructive';
  const Component = isDestructive ? TextButton : Button;
  const width = isDestructive ? 104 : 112;

  return (
    <FoamComposeHost style={[styles.host, { width }, style]}>
      <Component
        onClick={onPress}
        colors={{
          containerColor: isDestructive
            ? theme.color.redSurface
            : theme.color.accent,
          contentColor: isDestructive
            ? theme.color.red
            : theme.color.background,
        }}
        contentPadding={{ start: 12, top: 6, end: 12, bottom: 6 }}
        modifiers={[size(width, 36)]}
        shape={Shape.Pill({})}
      >
        <ComposeText
          color={isDestructive ? theme.color.red : theme.color.background}
          style={{ typography: 'labelMedium', fontWeight: '700' }}
        >
          {label}
        </ComposeText>
      </Component>
    </FoamComposeHost>
  );
}

const styles = StyleSheet.create({
  host: {
    flexShrink: 0,
    height: 36,
  },
});
