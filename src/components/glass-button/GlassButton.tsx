import { StyleSheet, View } from 'react-native';

import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';

import { Button } from '@app/components/button/Button';
import { SymbolView, type SymbolViewProps } from '@app/components/ui/icon/Icon';
import { theme } from '@app/styles/themes';

interface GlassButtonProps {
  icon: SymbolViewProps['name'];
  iconSize?: number;
  label: string;
  /**
   * Leave out when a parent such as `MenuView` handles the press.
   */
  onPress?: () => void;
  size?: number;
}

export function GlassButton({
  icon,
  iconSize = 18,
  label,
  onPress,
  size = theme.touchTarget,
}: GlassButtonProps) {
  const sizeStyle = { height: size, width: size };

  const symbol = (
    <SymbolView name={icon} size={iconSize} tintColor={theme.color.text} />
  );

  const content = onPress ? (
    <Button label={label} onPress={onPress} style={[styles.center, sizeStyle]}>
      {symbol}
    </Button>
  ) : (
    <View
      accessible
      accessibilityLabel={label}
      accessibilityRole='button'
      style={[styles.center, sizeStyle]}
    >
      {symbol}
    </View>
  );

  if (isLiquidGlassAvailable()) {
    return (
      <GlassView
        colorScheme='dark'
        glassEffectStyle='regular'
        isInteractive
        style={[styles.surface, sizeStyle]}
      >
        {content}
      </GlassView>
    );
  }

  return (
    <View style={[styles.surface, styles.scrim, sizeStyle]}>{content}</View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrim: {
    backgroundColor: theme.color.scrim,
  },
  surface: {
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
  },
});
