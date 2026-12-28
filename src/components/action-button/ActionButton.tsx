import {
  ActivityIndicator,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';

import { Button, type ButtonProps } from '@app/components/button/Button';
import { type SFSymbol, SymbolView } from '@app/components/ui/icon/Icon';
import { Text } from '@app/components/ui/text/Text';
import type { TextColor } from '@app/components/ui/text/Text.types';
import { theme } from '@app/styles/themes';

type ActionButtonVariant = 'primary' | 'secondary' | 'plain' | 'brand';

type ActionButtonSize = 'regular' | 'small';

export interface ActionButtonProps extends Pick<
  ButtonProps,
  'onPress' | 'haptic' | 'testID'
> {
  title: string;
  variant?: ActionButtonVariant;
  size?: ActionButtonSize;
  icon?: SFSymbol;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const variantColors = {
  primary: { background: theme.color.accent, label: 'onAccent' },
  secondary: { background: theme.color.surfaceElevated, label: 'text' },
  plain: { background: 'transparent', label: 'accent' },
  brand: { background: theme.color.twitch, label: 'onAccent' },
} satisfies Record<
  ActionButtonVariant,
  { background: string; label: TextColor }
>;

/**
 * Pill-shaped action button. Use `primary` for the main action on a screen,
 * `secondary` for the others and `plain` for links. Use `brand` (Twitch
 * purple) only for Twitch sign-in.
 */
export function ActionButton({
  title,
  variant = 'primary',
  size = 'regular',
  icon,
  loading = false,
  disabled = false,
  onPress,
  haptic,
  testID,
  style,
}: ActionButtonProps) {
  const { background, label } = variantColors[variant];
  const labelColor = theme.color[label];
  const isInactive = disabled || loading;

  return (
    <Button
      label={title}
      disabled={isInactive}
      accessibilityState={{ disabled: isInactive, busy: loading }}
      style={[
        styles.base,
        size === 'small' ? styles.small : styles.regular,
        { backgroundColor: background },
        disabled ? styles.disabled : null,
        style,
      ]}
      {...{ haptic, onPress, testID }}
    >
      <View style={[styles.content, loading ? styles.hidden : null]}>
        {icon ? (
          <SymbolView
            name={icon}
            size={size === 'small' ? 15 : 17}
            tintColor={labelColor}
            weight='semibold'
          />
        ) : null}

        <Text
          type={size === 'small' ? 'subhead' : 'headline'}
          weight='semibold'
          numberOfLines={1}
          color={label}
        >
          {title}
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator color={labelColor} style={StyleSheet.absoluteFill} />
      ) : null}
    </Button>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    justifyContent: 'center',
  },
  regular: {
    minHeight: 50,
    paddingHorizontal: theme.space24,
  },
  small: {
    minHeight: 36,
    paddingHorizontal: theme.space16,
  },
  content: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space8,
  },
  hidden: {
    opacity: 0,
  },
  disabled: {
    opacity: 0.4,
  },
});
