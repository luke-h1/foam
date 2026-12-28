import { StyleSheet, View } from 'react-native';
import type { ReactNode } from 'react';

import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';

import { theme } from '@app/styles/themes';

interface GlassButtonSurfaceProps {
  children: ReactNode;
  size?: number;
}

export function GlassButtonSurface({
  children,
  size = 44,
}: GlassButtonSurfaceProps) {
  const sizeStyle = { height: size, width: size };

  if (isLiquidGlassAvailable()) {
    return (
      <GlassView
        colorScheme='dark'
        glassEffectStyle='regular'
        isInteractive
        style={[styles.surface, sizeStyle]}
      >
        {children}
      </GlassView>
    );
  }

  return (
    <View style={[styles.surface, styles.scrim, sizeStyle]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: theme.color.scrim.dark,
  },
  surface: {
    alignItems: 'center',
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    justifyContent: 'center',
  },
});
